const crypto = require('crypto');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const razorpay = require('../config/razorpay');
const { populateBooking, expireStaleBookings } = require('./booking.controller');

const loadPayableBooking = async (bookingId, user) => {  if (!bookingId) throw ApiError.badRequest('Booking id is required.');
  const booking = await Booking.findById(bookingId).populate('flight');
  if (!booking) throw ApiError.notFound('Booking not found.');
  if (booking.user.toString() !== user._id.toString()) {
    throw ApiError.forbidden('You can only pay for your own bookings.');
  }
  if (booking.status === 'confirmed') throw ApiError.badRequest('This booking is already paid and confirmed.');
  if (booking.status !== 'pending') throw ApiError.badRequest(`This booking can no longer be paid (status: ${booking.status}).`);
  if (booking.expiresAt <= new Date()) {
    await expireStaleBookings({ _id: booking._id });
    throw ApiError.badRequest('Your seat hold has expired. Please create a new booking.');
  }
  return booking;
};

// @route POST /api/payments/create-order
const createOrder = asyncHandler(async (req, res) => {
  const booking = await loadPayableBooking(req.body.bookingId, req.user);

  // Idempotent: reuse an open payment for the same booking
  let payment = await Payment.findOne({ booking: booking._id, status: 'created' }).sort({ createdAt: -1 });
  if (payment && razorpay.isConfigured && payment.provider === 'razorpay') {
    return res.status(200).json({
      success: true,
      mode: 'razorpay',
      ...payment.toClientPayload()
    });
  }

  if (razorpay.isConfigured) {
    const order = await razorpay.client.orders.create({
      amount: Math.round(booking.fare.total * 100), // paise
      currency: 'INR',
      receipt: booking.pnr,
      notes: { pnr: booking.pnr, bookingId: booking._id.toString() }
    });
    payment = await Payment.create({
      booking: booking._id,
      user: req.user._id,
      amount: booking.fare.total,
      provider: 'razorpay',
      providerOrderId: order.id,
      raw: order
    });
  } else {
    payment = await Payment.create({
      booking: booking._id,
      user: req.user._id,
      amount: booking.fare.total,
      provider: 'demo',
      providerOrderId: `demo_order_${crypto.randomBytes(10).toString('hex')}`,
      isDemo: true,
      raw: { note: 'Demo payment - no real money was charged.' }
    });
  }

  res.status(201).json({
    success: true,
    mode: razorpay.isConfigured ? 'razorpay' : 'demo',
    demoNotice: razorpay.isConfigured ? null : 'Razorpay credentials are not configured. This is a DEMO payment and no money will be charged.',
    keyId: razorpay.publicKey,
    ...payment.toClientPayload()
  });
});

// @route POST /api/payments/verify
const verifyPayment = asyncHandler(async (req, res) => {
  const { orderId, paymentId, signature, method } = req.body;
  if (!orderId) throw ApiError.badRequest('Order id is required.');

  const payment = await Payment.findOne({ providerOrderId: orderId }).populate('booking');
  if (!payment) throw ApiError.notFound('Payment record not found.');
  if (payment.user.toString() !== req.user._id.toString()) {
    throw ApiError.forbidden('You can only verify your own payments.');
  }
  if (payment.status === 'paid') {
    return res.status(200).json({
      success: true,
      message: 'Payment already verified.',
      booking: await populateBooking(Booking.findById(payment.booking))
    });
  }
  if (payment.status !== 'created') throw ApiError.badRequest('This payment can no longer be processed.');

  const booking = await Booking.findById(payment.booking).populate('flight');
  if (!booking || booking.status !== 'pending') {
    throw ApiError.badRequest('This booking is no longer awaiting payment.');
  }

  if (payment.provider === 'razorpay') {
    // Real gateway: validate HMAC signature AND fetch the payment from Razorpay
    if (!razorpay.isConfigured) {
      throw ApiError.badRequest('Razorpay is not configured on the server.');
    }
    if (!razorpay.verifySignature(orderId, paymentId, signature)) {
      payment.status = 'failed';
      await payment.save();
      throw ApiError.unauthorized('Payment signature verification failed.');
    }
    const fetched = await razorpay.client.payments.fetch(paymentId);
    if (fetched.status !== 'captured' || fetched.order_id !== orderId) {
      payment.status = 'failed';
      await payment.save();
      throw ApiError.badRequest(`Payment could not be verified (status: ${fetched.status}).`);
    }
    payment.providerPaymentId = paymentId;
    payment.providerSignature = signature;
    payment.method = fetched.method || 'razorpay';
    payment.raw = fetched;
  } else {
    // Demo gateway: clearly labelled, nothing charged. Backend still owns the
    // state transition - the client can never simply declare a booking paid.
    if (!payment.isDemo || !orderId.startsWith('demo_order_')) {
      throw ApiError.badRequest('Invalid demo payment order.');
    }
    if (paymentId && paymentId !== orderId) {
      throw ApiError.badRequest('Demo payment id mismatch.');
    }
    payment.providerPaymentId = `demo_pay_${crypto.randomBytes(8).toString('hex')}`;
    payment.method = method || 'demo';
  }

  payment.status = 'paid';
  await payment.save();

  booking.status = 'confirmed';
  booking.paymentStatus = 'paid';
  booking.paymentMode = payment.provider;
  await booking.save();

  res.status(200).json({
    success: true,
    mode: payment.provider,
    message:
      payment.provider === 'demo'
        ? 'Demo payment verified. Your booking is confirmed. (No real money was charged.)'
        : 'Payment verified. Your booking is confirmed.',
    booking: await populateBooking(Booking.findById(booking._id))
  });
});

// @route POST /api/payments/webhook  (Razorpay webhooks, when configured)
const razorpayWebhook = asyncHandler(async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) throw ApiError.notFound('Webhooks are not configured.');

  const expected = crypto.createHmac('sha256', secret).update(req.rawBody || '').digest('hex');
  if (expected !== req.headers['x-razorpay-signature']) {
    throw ApiError.unauthorized('Invalid webhook signature.');
  }
  const event = req.body;
  if (event.event === 'payment.captured') {
    const entity = event.payload.payment.entity;
    const payment = await Payment.findOne({ providerOrderId: entity.order_id });
    if (payment && payment.status !== 'paid') {
      payment.status = 'paid';
      payment.providerPaymentId = entity.id;
      payment.raw = event;
      await payment.save();
      await Booking.updateOne(
        { _id: payment.booking, status: 'pending' },
        { status: 'confirmed', paymentStatus: 'paid', paymentMode: 'razorpay' }
      );
    }
  }
  res.status(200).json({ success: true });
});

module.exports = { createOrder, verifyPayment, razorpayWebhook };

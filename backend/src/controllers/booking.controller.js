const Booking = require('../models/Booking');
const Flight = require('../models/Flight');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { validateBooking } = require('../middleware/validate');
const { calculateFare } = require('../utils/fare');
const { uniquePnr } = require('../utils/pnr');
const { buildTicketPdf } = require('../utils/pdf');

const HOLD_MINUTES = 15; // seat hold while payment is pending
const CANCELLATION_CUTOFF_HOURS = 24;

const populateBooking = (query) =>
  query.populate({ path: 'flight', select: '-bookedSeats' }).populate({ path: 'user', select: 'name email' });

/** Releases the seat hold of a booking that will never be paid. */
const releaseSeats = async (flightId, seats) => {
  if (!seats || !seats.length) return;
  await Flight.updateOne({ _id: flightId }, { $pullAll: { bookedSeats: seats } });
};

/** Expires stale pending bookings and frees their seats. */
const expireStaleBookings = async (filter = {}) => {
  const stale = await Booking.find({ status: 'pending', expiresAt: { $lte: new Date() }, ...filter });
  await Promise.all(
    stale.map(async (b) => {
      await releaseSeats(b.flight, b.seats);
      b.status = 'expired';
      b.paymentStatus = b.paymentStatus === 'pending' ? 'failed' : b.paymentStatus;
      await b.save();
    })
  );
  return stale.length;
};

// @route POST /api/bookings
const createBooking = asyncHandler(async (req, res) => {
  const data = validateBooking(req.body);

  const flight = await Flight.findById(data.flightId);
  if (!flight || !flight.isActive) throw ApiError.notFound('Flight not found.');
  if (flight.departureTime <= new Date()) throw ApiError.badRequest('This flight has already departed.');

  const validSeatIds = new Set(flight.seatIdsForClass(data.travelClass));
  data.seats.forEach((seat) => {
    if (!validSeatIds.has(seat)) {
      throw ApiError.badRequest(`Seat ${seat} does not exist in ${data.travelClass} class.`);
    }
  });

  if (flight.seatsAvailable(data.travelClass) < data.seats.length) {
    throw ApiError.conflict('Not enough seats are available in this class.');
  }

  const fare = calculateFare(flight.priceFor(data.travelClass), data.seats.length);
  const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60 * 1000);

  // Atomic seat hold: only succeeds if every requested seat is still free.
  const hold = await Flight.updateOne(
    {
      _id: flight._id,
      isActive: true,
      departureTime: { $gt: new Date() },
      bookedSeats: { $nin: data.seats }
    },
    { $addToSet: { bookedSeats: { $each: data.seats } } }
  );
  if (hold.modifiedCount !== 1) {
    throw ApiError.conflict('One or more selected seats were just taken by another passenger. Please pick different seats.');
  }

  const booking = await Booking.create({
    pnr: await uniquePnr(),
    user: req.user._id,
    flight: flight._id,
    travelClass: data.travelClass,
    passengers: data.passengers.map((p, i) => ({ ...p, seat: data.seats[i] })),
    seats: data.seats,
    contact: data.contact,
    fare,
    expiresAt
  });

  res.status(201).json({
    success: true,
    message: 'Seats held for 15 minutes. Complete the payment to confirm your booking.',
    booking: await populateBooking(Booking.findById(booking._id))
  });
});

// @route GET /api/bookings
const getMyBookings = asyncHandler(async (req, res) => {
  await expireStaleBookings({ user: req.user._id });
  const { status = '' } = req.query;
  const query = { user: req.user._id };
  if (status === 'upcoming') {
    query.status = { $in: ['pending', 'confirmed'] };
    query['flight'] = { $exists: true };
  } else if (status === 'past') {
    query.status = { $in: ['completed', 'cancelled', 'expired'] };
  }

  let bookings = await populateBooking(Booking.find(query)).sort({ createdAt: -1 });
  const now = new Date();

  // Mark flown confirmed bookings as completed
  const toComplete = bookings.filter((b) => b.status === 'confirmed' && new Date(b.flight.departureTime) < now);
  await Promise.all(
    toComplete.map((b) => {
      b.status = 'completed';
      return b.save();
    })
  );

  bookings = bookings.map((b) => b.toObject());
  const split = {
    upcoming: bookings.filter((b) => ['pending', 'confirmed'].includes(b.status) && new Date(b.flight.departureTime) >= now),
    past: bookings.filter((b) => !['pending', 'confirmed'].includes(b.status) || new Date(b.flight.departureTime) < now)
  };

  res.status(200).json({
    success: true,
    results: status === 'upcoming' ? split.upcoming : status === 'past' ? split.past : bookings,
    upcoming: split.upcoming,
    past: split.past
  });
});

// @route GET /api/bookings/:id
const getBooking = asyncHandler(async (req, res) => {
  const booking = await populateBooking(Booking.findById(req.params.id));
  if (!booking) throw ApiError.notFound('Booking not found.');
  if (booking.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only view your own bookings.');
  }
  res.status(200).json({ success: true, booking });
});

// @route POST /api/bookings/:id/cancel
const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('flight');
  if (!booking) throw ApiError.notFound('Booking not found.');
  if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only cancel your own bookings.');
  }
  if (booking.status === 'pending') {
    await releaseSeats(booking.flight, booking.seats);
    booking.status = 'expired';
    booking.paymentStatus = 'failed';
    await booking.save();
    return res.status(200).json({ success: true, message: 'Unpaid booking released.', booking });
  }
  if (booking.status !== 'confirmed') {
    throw ApiError.badRequest(`This booking cannot be cancelled (status: ${booking.status}).`);
  }

  const hoursLeft = (new Date(booking.flight.departureTime) - new Date()) / 3600000;
  if (hoursLeft < CANCELLATION_CUTOFF_HOURS) {
    throw ApiError.badRequest(
      `Cancellations are only allowed up to ${CANCELLATION_CUTOFF_HOURS} hours before departure.`
    );
  }

  await releaseSeats(booking.flight._id, booking.seats);
  booking.status = 'cancelled';
  booking.paymentStatus = 'refunded';
  booking.cancelledAt = new Date();
  await booking.save();
  await Payment.updateMany({ booking: booking._id, status: 'paid' }, { status: 'refunded' });

  res.status(200).json({ success: true, message: 'Booking cancelled. Refund will be processed to your original payment method.', booking });
});

// @route GET /api/bookings/:id/ticket
const downloadTicket = asyncHandler(async (req, res) => {
  const booking = await populateBooking(Booking.findById(req.params.id));
  if (!booking) throw ApiError.notFound('Booking not found.');
  if (booking.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only download your own tickets.');
  }
  if (booking.status !== 'confirmed' && booking.status !== 'completed') {
    throw ApiError.badRequest('A ticket is only available once the booking is confirmed and paid.');
  }
  buildTicketPdf(booking, res);
});

module.exports = {
  createBooking,
  getMyBookings,
  getBooking,
  cancelBooking,
  downloadTicket,
  expireStaleBookings,
  releaseSeats,
  populateBooking,
  CANCELLATION_CUTOFF_HOURS
};

const Flight = require('../models/Flight');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { validateFlight, serializeFlight } = require('./flight.controller');
const { populateBooking, expireStaleBookings } = require('./booking.controller');

// @route GET /api/admin/stats
const getStats = asyncHandler(async (_req, res) => {
  await expireStaleBookings();
  const now = new Date();
  const [totalUsers, totalFlights, totalBookings, confirmedBookings, activeBookings, revenue] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Flight.countDocuments({ isActive: true }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: { $in: ['confirmed', 'completed'] } }),
    Booking.countDocuments({ status: 'confirmed', 'flight': { $exists: true } }),
    Payment.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: null, total: { $sum: '$amount' } } }])
  ]);
  const upcomingBookings = await Booking.countDocuments({ status: 'confirmed', expiresAt: { $exists: true } }).then(async () => {
    const list = await Booking.find({ status: 'confirmed' }).populate('flight', 'departureTime');
    return list.filter((b) => new Date(b.flight.departureTime) > now).length;
  });

  const recentBookings = await populateBooking(Booking.find().sort({ createdAt: -1 }).limit(6));
  const paymentsDemo = await Payment.countDocuments({ isDemo: true, status: 'paid' });

  res.status(200).json({
    success: true,
    stats: {
      totalUsers,
      totalFlights,
      totalBookings,
      confirmedBookings,
      upcomingBookings,
      cancelledBookings: await Booking.countDocuments({ status: 'cancelled' }),
      revenue: revenue[0]?.total || 0,
      demoPayments: paymentsDemo
    },
    recentBookings
  });
});

// ── Flights ────────────────────────────────────────────────
// @route GET /api/admin/flights
const listFlights = asyncHandler(async (req, res) => {
  const { search = '', page = '1', limit = '50' } = req.query;
  const query = {};
  if (search) {
    const rx = new RegExp(String(search).trim(), 'i');
    query.$or = [{ flightNumber: rx }, { 'from.city': rx }, { 'to.city': rx }, { 'airline.name': rx }];
  }
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
  const [flights, total] = await Promise.all([
    Flight.find(query).sort({ departureTime: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum),
    Flight.countDocuments(query)
  ]);
  res.status(200).json({
    success: true,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
    results: flights.map((f) => ({
      ...serializeFlight(f),
      isActive: f.isActive,
      bookedSeats: f.bookedSeats.length
    }))
  });
});

// @route POST /api/admin/flights
const createFlight = asyncHandler(async (req, res) => {
  const data = validateFlight(req.body);
  const exists = await Flight.findOne({
    flightNumber: data.flightNumber,
    departureTime: data.departureTime
  });
  if (exists) throw ApiError.conflict('A flight with this number already departs at that time.');
  const flight = await Flight.create({ ...data, isDemo: req.body.isDemo !== false });
  res.status(201).json({ success: true, message: 'Flight added.', flight: serializeFlight(flight) });
});

// @route PUT /api/admin/flights/:id
const updateFlight = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id);
  if (!flight) throw ApiError.notFound('Flight not found.');
  const data = validateFlight(req.body, { partial: true });
  if (req.body.isActive !== undefined) flight.isActive = Boolean(req.body.isActive);
  flight.set(data);
  await flight.save();
  res.status(200).json({ success: true, message: 'Flight updated.', flight: serializeFlight(flight) });
});

// @route DELETE /api/admin/flights/:id
const deleteFlight = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id);
  if (!flight) throw ApiError.notFound('Flight not found.');
  const activeBookings = await Booking.countDocuments({
    flight: flight._id,
    status: { $in: ['pending', 'confirmed'] }
  });
  if (activeBookings > 0) {
    throw ApiError.conflict(`This flight has ${activeBookings} active booking(s) and cannot be deleted. Deactivate it instead.`);
  }
  await flight.deleteOne();
  res.status(200).json({ success: true, message: 'Flight deleted.' });
});

// ── Bookings ───────────────────────────────────────────────
// @route GET /api/admin/bookings
const listBookings = asyncHandler(async (req, res) => {
  await expireStaleBookings();
  const { status = '', search = '' } = req.query;
  const query = {};
  if (status) query.status = status;
  if (search) {
    const rx = new RegExp(String(search).trim(), 'i');
    query.$or = [{ pnr: rx }, { 'contact.email': rx }, { 'passengers.firstName': rx }];
  }
  const bookings = await populateBooking(Booking.find(query)).sort({ createdAt: -1 }).limit(300);
  res.status(200).json({ success: true, results: bookings });
});

// ── Users ──────────────────────────────────────────────────
// @route GET /api/admin/users
const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).select('-password');
  res.status(200).json({ success: true, results: users });
});

// @route PUT /api/admin/users/:id
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found.');
  if (user._id.toString() === req.user._id.toString() && req.body.role && req.body.role !== 'admin') {
    throw ApiError.badRequest('You cannot remove your own admin role.');
  }
  if (req.body.role) {
    if (!['user', 'admin'].includes(req.body.role)) throw ApiError.badRequest('Invalid role.');
    user.role = req.body.role;
  }
  if (req.body.isActive !== undefined) user.isActive = Boolean(req.body.isActive);
  await user.save();
  res.status(200).json({ success: true, message: 'User updated.', user: user.toSafeJSON() });
});

// @route DELETE /api/admin/users/:id
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found.');
  if (user._id.toString() === req.user._id.toString()) {
    throw ApiError.badRequest('You cannot delete your own account.');
  }
  await user.deleteOne();
  res.status(200).json({ success: true, message: 'User deleted.' });
});

module.exports = { getStats, listFlights, createFlight, updateFlight, deleteFlight, listBookings, listUsers, updateUser, deleteUser };

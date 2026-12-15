const express = require('express');
const { protect } = require('../middleware/auth');
const {
  createBooking,
  getMyBookings,
  getBooking,
  cancelBooking,
  downloadTicket
} = require('../controllers/booking.controller');
const { createOrder, verifyPayment } = require('../controllers/payment.controller');

const router = express.Router();

router.use(protect);

router.route('/').post(createBooking).get(getMyBookings);
router.route('/:id').get(getBooking);
router.post('/:id/cancel', cancelBooking);
router.get('/:id/ticket', downloadTicket);

// Payments (nested under bookings for a clear ownership path)
router.post('/:id/payments', (req, _res, next) => {
  req.body.bookingId = req.params.id;
  next();
}, createOrder);
router.post('/payments/verify', verifyPayment);

module.exports = router;

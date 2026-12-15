const express = require('express');
const { protect, adminOnly } = require('../middleware/auth');
const {
  getStats,
  listFlights,
  createFlight,
  updateFlight,
  deleteFlight,
  listBookings,
  listUsers,
  updateUser,
  deleteUser
} = require('../controllers/admin.controller');

const router = express.Router();

// Every admin route is guarded on the backend by JWT + role check
router.use(protect, adminOnly);

router.get('/stats', getStats);
router.get('/bookings', listBookings);
router.get('/users', listUsers);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.get('/flights', listFlights);
router.post('/flights', createFlight);router.route('/flights/:id').put(updateFlight).delete(deleteFlight);

module.exports = router;

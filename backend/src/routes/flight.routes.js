const express = require('express');
const { searchFlights, searchOptions, getFlight, getSeatMap } = require('../controllers/flight.controller');

const router = express.Router();

router.get('/options', searchOptions);
router.get('/:id/seats', getSeatMap);
router.get('/:id', getFlight);
router.get('/', searchFlights);

module.exports = router;

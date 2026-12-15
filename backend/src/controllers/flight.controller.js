const Flight = require('../models/Flight');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { TRAVEL_CLASSES, validateFlight } = require('../middleware/validate');

const cityRegex = (value) => new RegExp(String(value).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

/**
 * Normalizes a flight for API responses, adding class-specific pricing/availability.
 */
const serializeFlight = (flight, travelClass = 'economy') => ({
  id: flight._id,
  flightNumber: flight.flightNumber,
  airline: flight.airline,
  from: flight.from,
  to: flight.to,
  departureTime: flight.departureTime,
  arrivalTime: flight.arrivalTime,
  durationMinutes: flight.durationMinutes,
  prices: flight.prices,
  price: flight.priceFor(travelClass),
  seatsAvailable: flight.seatsAvailable(travelClass),
  seatCapacity: flight.seatCapacity(travelClass),
  amenities: flight.amenities,
  stops: flight.stops,
  isDemo: flight.isDemo
});

// @route GET /api/flights?from=&to=&date=&passengers=&class=&airline=&maxPrice=&sort=
const searchFlights = asyncHandler(async (req, res) => {
  const {
    from = '',
    to = '',
    date = '',
    passengers = '1',
    class: travelClass = 'economy',
    airline = '',
    maxPrice = '',
    sort = 'departure'
  } = req.query;

  const cls = TRAVEL_CLASSES.includes(travelClass) ? travelClass : 'economy';
  const pax = Math.min(9, Math.max(1, parseInt(passengers, 10) || 1));

  const query = { isActive: true, departureTime: { $gt: new Date() } };
  if (from) query.$or = [{ 'from.city': cityRegex(from) }, { 'from.code': String(from).toUpperCase() }];
  if (to) {
    const dest = { $or: [{ 'to.city': cityRegex(to) }, { 'to.code': String(to).toUpperCase() }] };
    query.$and = [dest];
  }
  if (date && !Number.isNaN(new Date(date).getTime())) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    query.departureTime = { $gte: start, $lt: end };
  }

  let flights = await Flight.find(query).sort({ departureTime: 1 });

  flights = flights.filter((f) => f.seatsAvailable(cls) >= pax);
  if (airline) {
    const wanted = String(airline)
      .split(',')
      .map((a) => a.trim().toLowerCase())
      .filter(Boolean);
    if (wanted.length) flights = flights.filter((f) => wanted.includes(f.airline.name.toLowerCase()));
  }
  let result = flights.map((f) => serializeFlight(f, cls));
  if (maxPrice && !Number.isNaN(Number(maxPrice))) result = result.filter((f) => f.price <= Number(maxPrice));

  const sorters = {
    price: (a, b) => a.price - b.price,
    duration: (a, b) => a.durationMinutes - b.durationMinutes,
    departure: (a, b) => new Date(a.departureTime) - new Date(b.departureTime)
  };
  result.sort(sorters[sort] || sorters.departure);

  const airlines = await Flight.distinct('airline.name', { isActive: true });
  const priceStats = await Flight.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: null, min: { $min: `$prices.${cls}` }, max: { $max: `$prices.${cls}` } } }
  ]);

  res.status(200).json({
    success: true,
    count: result.length,
    results: result,
    filters: {
      airlines,
      priceRange: priceStats[0] ? { min: priceStats[0].min, max: priceStats[0].max } : { min: 0, max: 0 }
    },
    demoInventory: true
  });
});

// @route GET /api/flights/options  (cities served - for search autocomplete)
const searchOptions = asyncHandler(async (req, res) => {
  const [origins, destinations] = await Promise.all([
    Flight.distinct('from.city', { isActive: true }),
    Flight.distinct('to.city', { isActive: true })
  ]);
  res.status(200).json({ success: true, cities: [...new Set([...origins, ...destinations])].sort() });
});

// @route GET /api/flights/:id
const getFlight = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id);
  if (!flight || !flight.isActive) throw ApiError.notFound('Flight not found.');
  const travelClass = TRAVEL_CLASSES.includes(req.query.class) ? req.query.class : 'economy';
  res.status(200).json({ success: true, flight: serializeFlight(flight, travelClass) });
});

// @route GET /api/flights/:id/seats
const getSeatMap = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id);
  if (!flight) throw ApiError.notFound('Flight not found.');
  const travelClass = TRAVEL_CLASSES.includes(req.query.class) ? req.query.class : 'economy';
  const section = flight.seatMap[travelClass];
  res.status(200).json({
    success: true,
    seatMap: {
      rows: section.rows,
      cols: section.cols,
      bookedSeats: flight.bookedSeats.filter((s) => s.startsWith(travelClass[0].toUpperCase())),
      prefix: travelClass[0].toUpperCase()
    },
    seatsAvailable: flight.seatsAvailable(travelClass)
  });
});

module.exports = { searchFlights, searchOptions, getFlight, getSeatMap, serializeFlight, validateFlight };

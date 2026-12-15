const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

const TRAVEL_CLASSES = ['economy', 'business', 'first'];

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ''));
const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

const bad = (message, details) => {
  throw ApiError.badRequest(message, details);
};

// ── Auth ─────────────────────────────────────────────────────
const validateRegister = (body) => {
  if (!body.name || String(body.name).trim().length < 2) bad('Name must be at least 2 characters long.');
  if (!isEmail(body.email)) bad('Please provide a valid email address.');
  if (!body.password || String(body.password).length < 8) {
    bad('Password must be at least 8 characters long.');
  }
  if (body.password !== body.confirmPassword) bad('Passwords do not match.');
  return {
    name: String(body.name).trim(),
    email: String(body.email).toLowerCase().trim(),
    password: body.password
  };
};

const validateLogin = (body) => {
  if (!isEmail(body.email)) bad('Please provide a valid email address.');
  if (!body.password) bad('Password is required.');
  return { email: String(body.email).toLowerCase().trim(), password: body.password };
};

// ── Bookings ────────────────────────────────────────────────
const validatePassengers = (passengers, count) => {
  if (!Array.isArray(passengers) || passengers.length !== count || count < 1 || count > 9) {
    bad(`Passenger details for ${count} passenger(s) are required.`);
  }
  return passengers.map((p, index) => {
    const firstName = String(p.firstName || '').trim();
    const lastName = String(p.lastName || '').trim();
    const age = Number(p.age);
    if (firstName.length < 2) bad(`Passenger ${index + 1}: first name must be at least 2 characters.`);
    if (lastName.length < 1) bad(`Passenger ${index + 1}: last name is required.`);
    if (!Number.isInteger(age) || age < 0 || age > 120) {
      bad(`Passenger ${index + 1}: please provide a valid age.`);
    }
    const type = age < 2 ? 'infant' : age < 12 ? 'child' : 'adult';
    return { firstName, lastName, age, type };
  });
};

const validateBooking = (body) => {
  if (!isObjectId(body.flightId)) bad('A valid flight is required.');
  const travelClass = TRAVEL_CLASSES.includes(body.travelClass) ? body.travelClass : null;
  if (!travelClass) bad('Please choose economy, business or first class.');

  const seats = Array.isArray(body.seats) ? body.seats.map((s) => String(s).trim().toUpperCase()) : [];
  if (seats.length < 1) bad('Please select at least one seat.');
  if (seats.length > 9) bad('A single booking can hold at most 9 seats.');
  if (new Set(seats).size !== seats.length) bad('Duplicate seats were selected.');
  if (seats.some((s) => !/^[EBF]\d{1,2}[A-Z]$/.test(s))) {
    bad('One or more seat codes are invalid.');
  }
  if (!isEmail(body.contactEmail)) bad('Please provide a valid contact email.');
  const phone = String(body.contactPhone || '').trim();
  if (!/^[0-9+\-\s]{7,15}$/.test(phone)) bad('Please provide a valid contact phone number.');

  return {
    flightId: body.flightId,
    travelClass,
    seats,
    passengers: validatePassengers(body.passengers, seats.length),
    contact: { email: String(body.contactEmail).toLowerCase().trim(), phone }
  };
};

// ── Flights (admin) ──────────────────────────────────────────
const validateFlight = (body, { partial = false } = {}) => {
  const errors = [];
  const out = {};

  if (!partial || body.flightNumber !== undefined) {
    const fn = String(body.flightNumber || '').toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9]{2}\d{2,4}$/.test(fn)) errors.push('Flight number must look like AI203 or 6E123.');
    out.flightNumber = fn;
  }
  if (!partial || body.airlineName !== undefined) {
    const name = String(body.airlineName || '').trim();
    if (name.length < 2) errors.push('Airline name is required.');
    out.airline = {
      name,
      code: String(body.airlineCode || name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2)).toUpperCase().padEnd(2, 'X').slice(0, 2),
      logoColor: body.logoColor || '#0b2545'
    };
  }
  const city = (value, label) => {
    const v = String(value || '').trim();
    if (!v) errors.push(`${label} is required.`);
    return v;
  };
  const airportCode = (value, label) => {
    const v = String(value || '').toUpperCase().trim();
    if (!/^[A-Z]{3}$/.test(v)) errors.push(`${label} must be a 3-letter IATA code.`);
    return v;
  };

  if (!partial || body.fromCity !== undefined) {
    out.from = {
      city: city(body.fromCity, 'Departure city'),
      code: airportCode(body.fromCode, 'Departure airport code'),
      airport: city(body.fromAirport, 'Departure airport'),
      terminal: String(body.terminalFrom || '')
    };
  }
  if (!partial || body.toCity !== undefined) {
    out.to = {
      city: city(body.toCity, 'Destination city'),
      code: airportCode(body.toCode, 'Destination airport code'),
      airport: city(body.toAirport, 'Destination airport'),
      terminal: String(body.terminalTo || '')
    };
  }
  if (out.from && out.to && out.from.code === out.to.code) {
    errors.push('Departure and destination airports must differ.');
  }

  const date = (value, label) => {
    if (!value) {
      errors.push(`${label} is required.`);
      return null;
    }
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) {
      errors.push(`${label} is not a valid date.`);
      return null;
    }
    return d;
  };

  if (!partial || body.departureTime !== undefined) {
    out.departureTime = date(body.departureTime, 'Departure time');
  }
  if (!partial || body.arrivalTime !== undefined) {
    out.arrivalTime = date(body.arrivalTime, 'Arrival time');
  }
  if (out.departureTime && out.arrivalTime && out.arrivalTime <= out.departureTime) {
    errors.push('Arrival must be after departure.');
  }
  if (out.departureTime && out.arrivalTime) {
    out.durationMinutes = Math.round((out.arrivalTime - out.departureTime) / 60000);
  }

  if (!partial || body.priceEconomy !== undefined) {
    out.prices = {
      economy: Math.max(0, Math.round(Number(body.priceEconomy))),
      business: Math.max(0, Math.round(Number(body.priceBusiness))),
      first: Math.max(0, Math.round(Number(body.priceFirst)))
    };
    if (out.prices.economy <= 0 || Number.isNaN(out.prices.economy)) errors.push('Economy price is required.');
    if (out.prices.business <= 0) errors.push('Business price is required.');
    if (out.prices.first <= 0) errors.push('First class price is required.');
  }

  if (errors.length) throw ApiError.badRequest('Please correct the highlighted fields.', errors);
  return out;
};

module.exports = {
  TRAVEL_CLASSES,
  validateRegister,
  validateLogin,
  validateBooking,
  validateFlight
};

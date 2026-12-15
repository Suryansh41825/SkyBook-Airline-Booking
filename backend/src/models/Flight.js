const mongoose = require('mongoose');

const citySchema = new mongoose.Schema(
  {
    city: { type: String, required: true, trim: true },
    code: { type: String, required: true, uppercase: true, trim: true, minlength: 3, maxlength: 3 },
    airport: { type: String, required: true, trim: true },
    terminal: { type: String, default: '' }
  },
  { _id: false }
);

const flightSchema = new mongoose.Schema(
  {
    flightNumber: {
      type: String,
      required: [true, 'Flight number is required'],
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9]{2}\s?\d{2,4}$/, 'Flight number must look like AI-203 or 6E-123']
    },
    airline: {
      name: { type: String, required: true, trim: true },
      code: { type: String, required: true, uppercase: true, trim: true },
      logoColor: { type: String, default: '#0b2545' }
    },
    from: { type: citySchema, required: true },
    to: { type: citySchema, required: true },
    departureTime: { type: Date, required: true },
    arrivalTime: { type: Date, required: true },
    durationMinutes: { type: Number, required: true, min: 20 },
    prices: {
      economy: { type: Number, required: true, min: 0 },
      business: { type: Number, required: true, min: 0 },
      first: { type: Number, required: true, min: 0 }
    },
    seatMap: {
      first: { rows: { type: Number, default: 2 }, cols: { type: [String], default: ['A', 'F'] } },
      business: { rows: { type: Number, default: 4 }, cols: { type: [String], default: ['A', 'C', 'D', 'F'] } },
      economy: { rows: { type: Number, default: 24 }, cols: { type: [String], default: ['A', 'B', 'C', 'D', 'E', 'F'] } }
    },
    bookedSeats: { type: [String], default: [] },
    amenities: { type: [String], default: ['Meal', 'Cabin baggage 15kg', 'In-flight entertainment'] },
    stops: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
    isDemo: { type: Boolean, default: true }
  },
  { timestamps: true }
);

flightSchema.index({ 'from.city': 1, 'to.city': 1, departureTime: 1 });
flightSchema.index({ 'from.code': 1, 'to.code': 1, departureTime: 1 });

/** Full list of seat ids for a cabin class */
flightSchema.methods.seatIdsForClass = function (travelClass) {
  const section = this.seatMap[travelClass];
  if (!section) return [];
  const ids = [];
  for (let r = 1; r <= section.rows; r += 1) {
    for (const col of section.cols) ids.push(`${travelClass[0].toUpperCase()}${r}${col}`);
  }
  return ids;
};

flightSchema.methods.seatCapacity = function (travelClass) {
  const section = this.seatMap[travelClass];
  return section ? section.rows * section.cols.length : 0;
};

/** Number of free seats in a cabin class (atomic-safe read) */
flightSchema.methods.seatsAvailable = function (travelClass) {
  const booked = this.bookedSeats.filter((s) => s.startsWith(travelClass[0].toUpperCase())).length;
  return Math.max(0, this.seatCapacity(travelClass) - booked);
};

flightSchema.methods.priceFor = function (travelClass) {
  return this.prices[travelClass] ?? this.prices.economy;
};

module.exports = mongoose.model('Flight', flightSchema);

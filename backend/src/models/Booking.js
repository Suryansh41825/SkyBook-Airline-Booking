const mongoose = require('mongoose');

const passengerSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
    lastName: { type: String, required: true, trim: true, minlength: 1, maxlength: 40 },
    age: { type: Number, required: true, min: 0, max: 120 },
    type: { type: String, enum: ['adult', 'child', 'infant'], default: 'adult' },
    seat: { type: String, required: true }
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    pnr: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      match: /^[A-Z0-9]{6}$/
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    flight: { type: mongoose.Schema.Types.ObjectId, ref: 'Flight', required: true },
    travelClass: { type: String, enum: ['economy', 'business', 'first'], required: true },
    passengers: {
      type: [passengerSchema],
      required: [true, 'At least one passenger is required'],
      validate: [(arr) => arr.length >= 1 && arr.length <= 9, 'A booking may contain 1 to 9 passengers']
    },
    seats: { type: [String], required: true },
    contact: {
      email: { type: String, required: true, lowercase: true, trim: true },
      phone: { type: String, required: true, trim: true }
    },
    fare: {
      baseFare: { type: Number, required: true },
      taxesAndFees: { type: Number, required: true },
      convenienceFee: { type: Number, required: true },
      total: { type: Number, required: true }
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'expired', 'completed'],
      default: 'pending'
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded', 'failed'],
      default: 'pending'
    },
    paymentMode: { type: String, enum: ['demo', 'razorpay'], default: null },
    expiresAt: { type: Date, required: true },
    cancelledAt: { type: Date }
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ flight: 1, status: 1 });

module.exports = mongoose.model('Booking', bookingSchema);

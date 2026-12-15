const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', uppercase: true },
    provider: { type: String, enum: ['demo', 'razorpay'], required: true },
    providerOrderId: { type: String, default: '' },
    providerPaymentId: { type: String, default: '' },
    providerSignature: { type: String, default: '' },
    status: {
      type: String,
      enum: ['created', 'paid', 'failed', 'refunded'],
      default: 'created'
    },
    // Marks the simulated flow so it can never be mistaken for a real gateway charge
    isDemo: { type: Boolean, default: false },
    method: { type: String, default: '' },
    raw: { type: mongoose.Schema.Types.Mixed }
  },
  { timestamps: true }
);

paymentSchema.methods.toClientPayload = function () {
  return {
    paymentId: this._id,
    orderId: this.providerOrderId,
    amount: this.amount,
    currency: this.currency,
    provider: this.provider,
    isDemo: this.isDemo
  };
};

module.exports = mongoose.model('Payment', paymentSchema);

const CONVENIENCE_FEE = 349;
const TAX_RATE = 0.12; // taxes & surcharges applied on top of the base fare

/**
 * Builds a deterministic fare breakdown for a booking.
 * Always computed server-side - never trusted from the client.
 */
const calculateFare = (pricePerSeat, passengerCount) => {
  const baseFare = Math.round(pricePerSeat * passengerCount);
  const taxesAndFees = Math.round(baseFare * TAX_RATE);
  const convenienceFee = CONVENIENCE_FEE;
  const total = baseFare + taxesAndFees + convenienceFee;
  return { baseFare, taxesAndFees, convenienceFee, total };
};

module.exports = { calculateFare, CONVENIENCE_FEE, TAX_RATE };

const crypto = require('crypto');

/**
 * Razorpay integration.
 * - If RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are configured, a real Razorpay
 *   client is initialised and orders are created with the gateway.
 * - If credentials are missing we run in DEMO mode. Nothing is charged and the
 *   UI labels it clearly as a demo payment.
 */
const isConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

let client = null;
if (isConfigured) {
  // Lazy require keeps the app bootable without the package in demo-only setups
  // eslint-disable-next-line global-require
  const Razorpay = require('razorpay');
  client = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
}

/**
 * Server-side signature verification (never trust a client-side "paid" flag).
 * expectedSignature = HMAC_SHA256(order_id + "|" + payment_id, key_secret)
 */
const verifySignature = (orderId, paymentId, signature) => {
  if (!isConfigured) return false;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature)));
  } catch {
    return false;
  }
};

module.exports = {
  isConfigured,
  client,
  verifySignature,
  publicKey: process.env.RAZORPAY_KEY_ID || null
};

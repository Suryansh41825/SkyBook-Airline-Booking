const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./routes/auth.routes');
const flightRoutes = require('./routes/flight.routes');
const bookingRoutes = require('./routes/booking.routes');
const adminRoutes = require('./routes/admin.routes');
const { razorpayWebhook } = require('./controllers/payment.controller');
const errorHandler = require('./middleware/errorHandler');
const ApiError = require('./utils/ApiError');

const app = express();

// Razorpay webhooks need the raw body for signature verification
app.post('/api/payments/webhook', express.json({ verify: (req, _res, buf) => { req.rawBody = buf.toString(); } }), razorpayWebhook);

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.CLIENT_URL ? [process.env.CLIENT_URL, 'http://127.0.0.1:5173', 'http://localhost:5173'] : true,
    credentials: true
  })
);

// Brute-force protection for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many sign-in attempts. Please try again in a few minutes.' }
});
app.use('/api/auth', authLimiter);

app.get('/api/health', (_req, res) => res.status(200).json({ success: true, message: 'SkyBook API is running' }));

app.use('/api/auth', authRoutes);
app.use('/api/flights', flightRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (_req, _res, next) => next(ApiError.notFound('API route not found.')));

app.use(errorHandler);

module.exports = app;

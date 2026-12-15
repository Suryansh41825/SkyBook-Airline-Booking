const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Verifies a JWT from the Authorization header (Bearer) or the httpOnly cookie.
 * Attaches the authenticated user document to `req.user`.
 */
const protect = asyncHandler(async (req, _res, next) => {
  let token = null;
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) token = header.slice(7);
  if (!token && req.cookies) token = req.cookies.skybook_token;

  if (!token) throw ApiError.unauthorized('Please sign in to continue.');

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw ApiError.unauthorized('Your session has expired. Please sign in again.');
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) throw ApiError.unauthorized('This account is no longer active.');

  req.user = user;
  next();
});

/** Backend role guard - admin-only routes stay protected even if the UI is bypassed. */
const adminOnly = (req, _res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return next(ApiError.forbidden('Admin access required.'));
  }
  return next();
};

module.exports = { protect, adminOnly };

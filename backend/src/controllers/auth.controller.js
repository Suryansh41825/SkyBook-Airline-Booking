const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { generateToken, setTokenCookie } = require('../utils/generateToken');
const { validateRegister, validateLogin } = require('../middleware/validate');

const authResponse = (res, statusCode, user, message) => {
  const token = generateToken(user);
  setTokenCookie(res, token);
  return res.status(statusCode).json({
    success: true,
    message,
    token,
    user: user.toSafeJSON()
  });
};

// @route POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = validateRegister(req.body);

  const exists = await User.findOne({ email });
  if (exists) throw ApiError.conflict('An account with this email already exists.');

  const user = await User.create({ name, email, password });
  authResponse(res, 201, user, 'Account created successfully. Welcome to SkyBook!');
});

// @route POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = validateLogin(req.body);

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw ApiError.unauthorized('Invalid email or password.');
  }
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated. Contact support.');

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });
  authResponse(res, 200, user, 'Signed in successfully.');
});

// @route POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  res.cookie('skybook_token', '', { httpOnly: true, expires: new Date(0) });
  res.status(200).json({ success: true, message: 'Signed out successfully.' });
});

// @route GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, user: req.user.toSafeJSON() });
});

// @route PUT /api/auth/profile
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  if (name !== undefined) {
    if (String(name).trim().length < 2) throw ApiError.badRequest('Name must be at least 2 characters.');
    req.user.name = String(name).trim();
  }
  if (phone !== undefined) req.user.phone = String(phone).trim();
  await req.user.save();
  res.status(200).json({ success: true, message: 'Profile updated.', user: req.user.toSafeJSON() });
});

// @route PUT /api/auth/password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) throw ApiError.badRequest('Both password fields are required.');
  if (String(newPassword).length < 8) throw ApiError.badRequest('New password must be at least 8 characters.');

  const user = await User.findById(req.user._id).select('+password');
  const ok = await user.matchPassword(currentPassword);
  if (!ok) throw ApiError.unauthorized('Your current password is incorrect.');

  user.password = newPassword;
  await user.save();
  res.status(200).json({ success: true, message: 'Password changed successfully.' });
});

module.exports = { register, login, logout, getMe, updateProfile, changePassword };

const Booking = require('../models/Booking');

const PNR_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const generatePnr = () => {
  let pnr = '';
  for (let i = 0; i < 6; i += 1) {
    pnr += PNR_CHARS[Math.floor(Math.random() * PNR_CHARS.length)];
  }
  return pnr;
};

/** Generates a unique 6-character PNR, retrying on rare collisions. */
const uniquePnr = async () => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const pnr = generatePnr();
    // eslint-disable-next-line no-await-in-loop
    const exists = await Booking.exists({ pnr });
    if (!exists) return pnr;
  }
  throw new Error('Unable to generate a unique PNR. Please try again.');
};

module.exports = { uniquePnr };

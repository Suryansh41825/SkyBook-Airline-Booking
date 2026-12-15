require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.API_PORT || 5000;

const start = async () => {
  try {
    await connectDB();
    // eslint-disable-next-line no-console
    app.listen(PORT, process.env.HOST || '127.0.0.1', () =>
      console.log(`SkyBook API listening on http://127.0.0.1:${PORT}`)
    );
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

start();

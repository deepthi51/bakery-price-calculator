// Entry point: load settings, connect to MongoDB, then start listening.
// We keep this separate from app.js so tests can import the app
// without opening a real port or a real database connection.
require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

connectDB(process.env.MONGODB_URI)
  .then(() => {
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1); // stop instead of running a server that can't save anything
  });

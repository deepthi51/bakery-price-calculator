const mongoose = require('mongoose');

// Connects Mongoose to MongoDB. Returns a promise so server.js can wait for it.
async function connectDB(uri) {
  if (!uri) throw new Error('MONGODB_URI is missing. Copy .env.example to .env and set it.');
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}

module.exports = connectDB;

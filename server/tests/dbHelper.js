// Starts a throwaway in-memory MongoDB for tests, so tests never touch your real data.
// The first run downloads a MongoDB binary (one time, ~100 MB).
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongo;

async function connect() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  // Build the unique index on Ingredient.name before tests run,
  // otherwise the duplicate-name test could pass or fail by timing.
  await mongoose.model('Ingredient').syncIndexes();
}

// Empty every collection between tests so each test starts clean.
async function clear() {
  const collections = await mongoose.connection.db.collections();
  for (const c of collections) await c.deleteMany({});
}

async function close() {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
}

module.exports = { connect, clear, close };

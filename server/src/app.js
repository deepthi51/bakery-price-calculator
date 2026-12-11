// Builds the Express app: middleware -> routes -> error handlers (order matters).
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const ingredientRoutes = require('./routes/ingredientRoutes');
const recipeRoutes = require('./routes/recipeRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json()); // parses JSON request bodies into req.body

// Simple check that the server is up and whether the database is connected.
app.get('/api/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.json({ status: 'ok', db: dbConnected ? 'connected' : 'disconnected' });
});

app.use('/api/ingredients', ingredientRoutes);
app.use('/api/recipes', recipeRoutes);

// These two must come LAST: anything not matched above is a 404,
// and any error passed to next(err) ends up in errorHandler.
app.use(notFound);
app.use(errorHandler);

module.exports = app;

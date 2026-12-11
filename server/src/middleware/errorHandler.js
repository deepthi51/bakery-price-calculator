const ApiError = require('../utils/ApiError');

// Runs when no route matched the request.
function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Express knows this is an error handler because it has 4 arguments.
// Every error in the app ends up here, so the JSON shape is always the same:
// { error: { message, details? } }
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let details = err.details;

  if (err.name === 'ValidationError') {
    // Mongoose schema validation failed, e.g. packSize was 0
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    // e.g. GET /api/ingredients/abc where "abc" is not a valid ObjectId
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    // MongoDB duplicate key (unique index), e.g. two ingredients named "Butter"
    status = 409;
    const field = Object.keys(err.keyValue || {}).join(', ');
    message = `Something with this ${field || 'value'} already exists`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON';
  }

  if (status === 500) {
    console.error(err); // log real bugs, but don't leak internals to the client
    message = 'Internal server error';
  }

  res.status(status).json({ error: { message, ...(details && { details }) } });
}

module.exports = { notFound, errorHandler };

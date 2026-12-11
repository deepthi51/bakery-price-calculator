// Wraps an async controller so a rejected promise goes to next(err)
// instead of crashing the server. Saves writing try/catch in every controller.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;

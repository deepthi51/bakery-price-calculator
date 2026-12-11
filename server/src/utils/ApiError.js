// An Error that also carries an HTTP status code.
// Throw it from a controller: throw new ApiError(404, 'Ingredient not found')
class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details; // optional extra info, e.g. which recipes use an ingredient
  }
}

module.exports = ApiError;

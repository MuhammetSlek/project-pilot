const notFound = (req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Express recognises an error handler by its four arguments.
// eslint-disable-next-line no-unused-vars
const errorHandler = (error, req, res, next) => {
  const status = error.status || 500;

  console.error(`${status} ${error.message}`);
  if (error.details) {
    console.error(error.details);
  }

  res.status(status).json({
    error: status === 500 ? 'Internal server error' : error.message,
  });
};

module.exports = { notFound, errorHandler };

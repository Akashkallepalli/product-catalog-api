const { validatePagination } = require('../utils/validators');
const logger = require('../utils/logger');

const validatePaginationMiddleware = (req, res, next) => {
  const { error, value } = validatePagination(req.query);

  if (error) {
    logger.warn('Pagination validation failed:', error.details);
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      message: error.details.map((d) => d.message),
    });
  }

  req.query = value;
  next();
};

module.exports = {
  validatePaginationMiddleware,
};

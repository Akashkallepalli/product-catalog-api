const rateLimitService = require('../services/rateLimitService');
const logger = require('../utils/logger');

const rateLimiterMiddleware = async (req, res, next) => {
  try {
    const identifier = req.ip || req.connection.remoteAddress;
    const result = await rateLimitService.checkLimit(identifier);

    // Add rate limit info to response headers
    res.set({
      'RateLimit-Limit': result.limit,
      'RateLimit-Remaining': result.remaining,
      'RateLimit-Reset': result.resetIn > 0 ? result.resetIn : 0,
    });

    if (result.limited) {
      const retryAfterSeconds = result.resetIn > 0 ? result.resetIn : 0;

      // Spec: Retry-After header on 429
      res.set('Retry-After', retryAfterSeconds.toString());

      logger.warn(`Rate limit exceeded for ${identifier}`);
      return res.status(429).json({
        success: false,
        error: 'Too Many Requests',
        message: 'Rate limit exceeded. Please try again later.',
        retryAfter: retryAfterSeconds,
      });
    }

    next();
  } catch (error) {
    logger.error('Rate limiter middleware error:', error);
    // Fail open - allow request on error
    next();
  }
};

module.exports = rateLimiterMiddleware;

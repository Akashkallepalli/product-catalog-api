const { getRedisClient } = require('../config/redis');
const logger = require('../utils/logger');
const config = require('../config/environment');

class RateLimitService {
  async checkLimit(identifier) {
    try {
      const client = getRedisClient();
      const key = `rate_limit:${identifier}`;

      const windowMs = Number(config.RATE_LIMIT_WINDOW);
      const maxRequests = Number(config.RATE_LIMIT_MAX_REQUESTS);
      const windowSeconds = Math.ceil(windowMs / 1000);

      const current = await client.incr(key);

      if (current === 1) {
        // First request in window, set expiration
        await client.expire(key, windowSeconds);
      }

      const remaining = Math.max(0, maxRequests - current);
      const isLimited = current > maxRequests;

      const ttl = await client.ttl(key);

      logger.debug(`Rate limit check for ${identifier}:`, {
        current,
        limit: maxRequests,
        remaining,
        limited: isLimited,
        ttl,
      });

      return {
        limited: isLimited,
        current,
        limit: maxRequests,
        remaining,
        resetIn: ttl,
      };
    } catch (error) {
      logger.error('Rate limit check error:', error);
      // Fail open - allow request if Redis fails
      return {
        limited: false,
        current: 1,
        limit: Number(config.RATE_LIMIT_MAX_REQUESTS),
        remaining: Number(config.RATE_LIMIT_MAX_REQUESTS) - 1,
        resetIn: -1,
      };
    }
  }

  async reset(identifier) {
    try {
      const client = getRedisClient();
      const key = `rate_limit:${identifier}`;
      await client.del(key);
      logger.info(`Rate limit reset for ${identifier}`);
      return true;
    } catch (error) {
      logger.error('Rate limit reset error:', error);
      return false;
    }
  }
}

module.exports = new RateLimitService();

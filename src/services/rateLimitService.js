const { getRedisClient } = require('../config/redis');
const logger = require('../utils/logger');
const config = require('../config/environment');

class RateLimitService {
  async checkLimit(identifier) {
    try {
      const client = getRedisClient();
      const key = `rate_limit:${identifier}`;
      const current = await client.incr(key);

      if (current === 1) {
        // First request in window, set expiration
        await client.expire(key, Math.ceil(config.RATE_LIMIT_WINDOW / 1000));
      }

      const remaining = Math.max(0, config.RATE_LIMIT_MAX_REQUESTS - current);
      const isLimited = current > config.RATE_LIMIT_MAX_REQUESTS;

      logger.debug(`Rate limit check for ${identifier}:`, {
        current,
        limit: config.RATE_LIMIT_MAX_REQUESTS,
        remaining,
        limited: isLimited,
      });

      return {
        limited: isLimited,
        current,
        limit: config.RATE_LIMIT_MAX_REQUESTS,
        remaining,
        resetIn: await client.ttl(key),
      };
    } catch (error) {
      logger.error('Rate limit check error:', error);
      // Fail open - allow request if Redis fails
      return {
        limited: false,
        current: 1,
        limit: config.RATE_LIMIT_MAX_REQUESTS,
        remaining: config.RATE_LIMIT_MAX_REQUESTS - 1,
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

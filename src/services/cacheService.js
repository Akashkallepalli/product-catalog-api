const { getRedisClient } = require('../config/redis');
const logger = require('../utils/logger');
const config = require('../config/environment');

class CacheService {
  async get(key) {
    try {
      const client = getRedisClient();
      const data = await client.get(key);
      if (data) {
        logger.debug(`Cache HIT: ${key}`);
        return JSON.parse(data);
      }
      logger.debug(`Cache MISS: ${key}`);
      return null;
    } catch (error) {
      logger.error('Cache get error:', error);
      return null;
    }
  }

  async set(key, value, ttl = config.CACHE_TTL) {
    try {
      const client = getRedisClient();
      const serialized = JSON.stringify(value);
      await client.setex(key, ttl, serialized);
      logger.debug(`Cache SET: ${key} (TTL: ${ttl}s)`);
      return true;
    } catch (error) {
      logger.error('Cache set error:', error);
      return false;
    }
  }

  async delete(key) {
    try {
      const client = getRedisClient();
      const result = await client.del(key);
      logger.debug(`Cache DELETE: ${key}`);
      return result > 0;
    } catch (error) {
      logger.error('Cache delete error:', error);
      return false;
    }
  }

  async deletePattern(pattern) {
    try {
      const client = getRedisClient();
      const keys = await client.keys(pattern);
      if (keys.length > 0) {
        await client.del(...keys);
        logger.debug(`Cache DELETE PATTERN: ${pattern} (${keys.length} keys)`);
        return keys.length;
      }
      return 0;
    } catch (error) {
      logger.error('Cache delete pattern error:', error);
      return 0;
    }
  }

  async clear() {
    try {
      const client = getRedisClient();
      await client.flushdb();
      logger.info('Cache cleared');
      return true;
    } catch (error) {
      logger.error('Cache clear error:', error);
      return false;
    }
  }

  generateKey(prefix, params = {}) {
    const paramStr = Object.entries(params)
      .map(([k, v]) => `${k}:${v}`)
      .join(':');
    return paramStr ? `${prefix}:${paramStr}` : prefix;
  }
}

module.exports = new CacheService();

const cacheService = require('../services/cacheService');

const cacheMiddleware = (keyGenerator) => {
  return async (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    const cacheKey = keyGenerator(req);

    try {
      const cached = await cacheService.get(cacheKey);
      if (cached) {
        res.set('X-Cache', 'HIT');
        return res.json(cached);
      }
    } catch (error) {
      // Continue if cache error
    }

    res.set('X-Cache', 'MISS');

    // Intercept res.json
    const originalJson = res.json.bind(res);
    res.json = function (data) {
      // Cache successful responses
      if (res.statusCode === 200) {
        cacheService.set(cacheKey, data);
      }
      return originalJson(data);
    };

    next();
  };
};

module.exports = { cacheMiddleware };

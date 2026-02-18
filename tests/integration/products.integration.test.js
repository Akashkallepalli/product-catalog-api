const request = require('supertest');
const app = require('../../src/app');
const { connectDatabase, disconnectDatabase } = require('../../src/config/database');
const { initializeRedis, closeRedis } = require('../../src/config/redis');
const cacheService = require('../../src/services/cacheService');
const Product = require('../../src/models/Product');
const config = require('../../src/config/environment');

describe('Products API integration (caching & rate limiting)', () => {
  beforeAll(async () => {
    await connectDatabase();
    initializeRedis();
    await Product.deleteMany({});
    await cacheService.clear();
  });

  afterAll(async () => {
    await Product.deleteMany({});
    await disconnectDatabase();
    await closeRedis();
  });

  it('should cache GET /api/products responses', async () => {
    // Seed one product
    await Product.create({
      name: 'Integration Test Product',
      description: 'Test',
      price: 10,
      category: 'Test',
      sku: 'INT-001',
      stock: 5,
    });

    await cacheService.clear();

    const first = await request(app).get('/api/products?page=1&limit=10');
    expect(first.status).toBe(200);
    expect(first.headers['x-cache']).toBe('MISS');

    const second = await request(app).get('/api/products?page=1&limit=10');
    expect(second.status).toBe(200);
    expect(second.headers['x-cache']).toBe('HIT');
  });

  it('should enforce global rate limit and return 429 with Retry-After', async () => {
    const maxRequests = Number(config.RATE_LIMIT_MAX_REQUESTS);

    // Use a different endpoint (/health) to avoid polluting cache test
    for (let i = 0; i < maxRequests; i++) {
      await request(app).get('/health');
    }

    const res = await request(app).get('/health');
    expect(res.status).toBe(429);
    expect(res.headers['retry-after']).toBeDefined();
  });
});

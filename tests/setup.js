jest.setTimeout(10000);

// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://mongo:27017/product_catalog_test';
process.env.REDIS_HOST = 'redis';
process.env.REDIS_PORT = 6379;

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');

const { connectDatabase, disconnectDatabase } = require('./config/database');
const { initializeRedis, closeRedis, getRedisClient } = require('./config/redis');
const config = require('./config/environment');
const logger = require('./utils/logger');
const { errorHandler, asyncHandler } = require('./middlewares/errorHandler');
const rateLimiterMiddleware = require('./middlewares/rateLimiter');
const productRoutes = require('./routes/products');
const seedDatabase = require('./seeds/seedDatabase');

const app = express();

// Core middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Global rate limiter (applies to all endpoints, including /health if you want)
app.use(rateLimiterMiddleware);

// Health check endpoint: actually checks MongoDB and Redis
app.get(
  '/health',
  asyncHandler(async (req, res) => {
    const status = {
      status: 'UP',
      timestamp: new Date().toISOString(),
      services: {
        api: 'UP',
        mongodb: 'UNKNOWN',
        redis: 'UNKNOWN',
      },
    };

    // Mongo health
    try {
      const state = mongoose.connection.readyState;
      // 1 = connected
      status.services.mongodb = state === 1 ? 'UP' : 'DOWN';
    } catch (err) {
      status.services.mongodb = 'DOWN';
    }

    // Redis health
    try {
      const client = getRedisClient();
      const pong = await client.ping();
      status.services.redis = pong === 'PONG' ? 'UP' : 'DOWN';
    } catch (err) {
      status.services.redis = 'DOWN';
    }

    const allHealthy =
      status.services.api === 'UP' &&
      status.services.mongodb === 'UP' &&
      status.services.redis === 'UP';

    status.status = allHealthy ? 'UP' : 'DEGRADED';

    res.status(allHealthy ? 200 : 500).json(status);
  })
);

// API Routes
app.use('/api/products', productRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
  });
});

// Global error handler
app.use(errorHandler);

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  logger.info(`Received ${signal}, shutting down gracefully...`);

  server.close(async () => {
    try {
      await closeRedis();
      await disconnectDatabase();
      logger.info('All connections closed');
      process.exit(0);
    } catch (error) {
      logger.error('Shutdown error:', error);
      process.exit(1);
    }
  });
};

let server;

const startServer = async () => {
  try {
    // Connect to database
    await connectDatabase();

    // Initialize Redis
    initializeRedis();

    // Seed database if empty (uses existing connection)
    await seedDatabase();

    // Start server
    server = app.listen(config.PORT, () => {
      logger.info(`API Server running on port ${config.PORT}`);
      logger.info(`Environment: ${config.NODE_ENV}`);
    });

    // Handle graceful shutdown
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Start if run directly
if (require.main === module) {
  startServer();
}

module.exports = app;

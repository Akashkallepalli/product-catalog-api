const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const bodyParser = require('body-parser');

const { connectDatabase } = require('./config/database');
const { initializeRedis, closeRedis } = require('./config/redis');
const config = require('./config/environment');
const logger = require('./utils/logger');
const { errorHandler, asyncHandler } = require('./middlewares/errorHandler');
const rateLimiterMiddleware = require('./middlewares/rateLimiter');
const productRoutes = require('./routes/products');
const seedDatabase = require('./seeds/seedDatabase');

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Health check endpoint
app.get(
  '/health',
  asyncHandler(async (req, res) => {
    const healthStatus = {
      status: 'UP',
      timestamp: new Date().toISOString(),
      services: {
        api: 'UP',
        mongodb: 'UP',
        redis: 'UP',
      },
    };

    res.json(healthStatus);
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
      await require('./config/database').disconnectDatabase();
      logger.info('All connections closed');
      process.exit(0);
    } catch (error) {
      logger.error('Shutdown error:', error);
      process.exit(1);
    }
  });
};

// Initialize and start server
let server;

const startServer = async () => {
  try {
    // Connect to database
    await connectDatabase();

    // Initialize Redis
    initializeRedis();

    // Seed database if empty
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

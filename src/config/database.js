const mongoose = require('mongoose');
const config = require('./environment');
const logger = require('../utils/logger');

const connectDatabase = async () => {
  try {
    const mongoUri = config.MONGO_URI;
    
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      authSource: 'admin',
    });

    logger.info('MongoDB connected successfully');
    return mongoose;
  } catch (error) {
    logger.error('MongoDB connection failed:', error);
    throw error;
  }
};

const disconnectDatabase = async () => {
  try {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected');
  } catch (error) {
    logger.error('MongoDB disconnection failed:', error);
  }
};

module.exports = {
  connectDatabase,
  disconnectDatabase,
};

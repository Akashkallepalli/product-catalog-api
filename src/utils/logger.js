const config = require('../config/environment');

const LOG_LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const getCurrentLogLevel = () => {
  return LOG_LEVELS[config.LOG_LEVEL] || LOG_LEVELS.info;
};

const formatLog = (level, message, data = {}) => {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    level,
    message,
    ...data,
  };
  return JSON.stringify(logEntry);
};

const logger = {
  error: (message, error) => {
    if (getCurrentLogLevel() >= LOG_LEVELS.error) {
      console.error(formatLog('ERROR', message, { error: error?.message || error }));
    }
  },

  warn: (message, data) => {
    if (getCurrentLogLevel() >= LOG_LEVELS.warn) {
      console.warn(formatLog('WARN', message, data));
    }
  },

  info: (message, data) => {
    if (getCurrentLogLevel() >= LOG_LEVELS.info) {
      console.log(formatLog('INFO', message, data));
    }
  },

  debug: (message, data) => {
    if (getCurrentLogLevel() >= LOG_LEVELS.debug) {
      console.debug(formatLog('DEBUG', message, data));
    }
  },

  http: (req, res) => {
    const startTime = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - startTime;
      logger.info(`${req.method} ${req.originalUrl}`, {
        status: res.statusCode,
        duration: `${duration}ms`,
        ip: req.ip,
      });
    });
  },
};

module.exports = logger;

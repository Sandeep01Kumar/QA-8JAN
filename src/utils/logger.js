/**
 * @fileoverview Winston Logger Configuration
 * 
 * Provides a singleton Winston logger instance with multiple transports for
 * structured logging across the application. Supports development-friendly
 * colorized console output and production-grade file logging with daily rotation.
 * 
 * @module src/utils/logger
 * @requires winston
 * @requires winston-daily-rotate-file
 * @requires path
 */

'use strict';

const winston = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');
const path = require('path');

/**
 * Custom log levels following npm conventions with an additional 'http' level
 * for HTTP request logging via Morgan integration.
 * 
 * Level hierarchy (lower number = higher severity):
 * - error: 0 - Error conditions that require immediate attention
 * - warn: 1 - Warning conditions that should be reviewed
 * - info: 2 - Informational messages about normal operations
 * - http: 3 - HTTP request/response logging
 * - debug: 4 - Detailed debugging information
 */
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

/**
 * Color scheme for console output in development mode.
 * Each log level is assigned a distinct color for visual differentiation.
 */
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'cyan',
};

// Register custom colors with Winston
winston.addColors(colors);

/**
 * Determine the current environment.
 * Defaults to 'development' if NODE_ENV is not set.
 * @type {string}
 */
const environment = process.env.NODE_ENV || 'development';

/**
 * Determine if running in development mode.
 * @type {boolean}
 */
const isDevelopment = environment === 'development';

/**
 * Determine the log level based on environment and configuration.
 * In development, defaults to 'debug' for maximum visibility.
 * In production, defaults to 'info' for balanced logging.
 * Can be overridden via LOG_LEVEL environment variable.
 * @type {string}
 */
const level = process.env.LOG_LEVEL || (isDevelopment ? 'debug' : 'info');

/**
 * Timestamp format for log entries.
 * Uses ISO-like format: YYYY-MM-DD HH:mm:ss
 */
const timestampFormat = winston.format.timestamp({
  format: 'YYYY-MM-DD HH:mm:ss',
});

/**
 * Custom printf format for development console output.
 * Provides human-readable, colorized log messages.
 * 
 * @param {Object} info - Log info object
 * @param {string} info.level - Log level
 * @param {string} info.message - Log message
 * @param {string} info.timestamp - Formatted timestamp
 * @param {Object} [info.metadata] - Additional metadata
 * @returns {string} Formatted log string
 */
const devPrintFormat = winston.format.printf(({ level, message, timestamp, ...metadata }) => {
  // Build base log message
  let logMessage = `${timestamp} [${level}]: ${message}`;
  
  // Append metadata if present and not empty
  if (metadata && Object.keys(metadata).length > 0) {
    // Filter out Symbol properties that Winston adds internally
    const cleanMetadata = {};
    for (const key of Object.keys(metadata)) {
      if (typeof key === 'string' && metadata[key] !== undefined) {
        cleanMetadata[key] = metadata[key];
      }
    }
    
    if (Object.keys(cleanMetadata).length > 0) {
      logMessage += ` ${JSON.stringify(cleanMetadata)}`;
    }
  }
  
  return logMessage;
});

/**
 * Development format configuration.
 * Combines timestamp, colorization, and custom printf format
 * for human-readable console output during development.
 */
const developmentFormat = winston.format.combine(
  timestampFormat,
  winston.format.colorize({ all: true }),
  devPrintFormat
);

/**
 * Production format configuration.
 * Uses JSON format with timestamps for structured log parsing
 * by log aggregation tools (e.g., ELK stack, CloudWatch, Datadog).
 */
const productionFormat = winston.format.combine(
  timestampFormat,
  winston.format.json()
);

/**
 * Select the appropriate format based on environment.
 * @type {winston.Logform.Format}
 */
const logFormat = isDevelopment ? developmentFormat : productionFormat;

/**
 * Logs directory path.
 * Located at project root in 'logs' folder.
 * @type {string}
 */
const logsDirectory = path.join(process.cwd(), 'logs');

/**
 * Console transport configuration.
 * Always enabled for both development and production.
 * Uses colorized output in development, plain JSON in production.
 */
const consoleTransport = new winston.transports.Console({
  level: level,
  format: isDevelopment ? developmentFormat : productionFormat,
  handleExceptions: true,
  handleRejections: true,
});

/**
 * Combined file transport configuration.
 * Logs all levels up to the configured level.
 * Uses daily rotation to manage file sizes and retention.
 * 
 * Configuration:
 * - Filename pattern: combined-YYYY-MM-DD.log
 * - Max file size: 20MB per file
 * - Max retention: 14 days
 */
const combinedFileTransport = new DailyRotateFile({
  level: level,
  filename: path.join(logsDirectory, 'combined-%DATE%.log'),
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '14d',
  format: productionFormat,
  handleExceptions: true,
  handleRejections: true,
});

/**
 * Error file transport configuration.
 * Logs only error level messages for quick identification of issues.
 * Uses longer retention period for error investigation.
 * 
 * Configuration:
 * - Filename pattern: error-YYYY-MM-DD.log
 * - Max file size: 20MB per file
 * - Max retention: 30 days
 */
const errorFileTransport = new DailyRotateFile({
  level: 'error',
  filename: path.join(logsDirectory, 'error-%DATE%.log'),
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '30d',
  format: productionFormat,
  handleExceptions: true,
  handleRejections: true,
});

/**
 * Build the array of transports based on environment.
 * Console transport is always included.
 * File transports are included in production or when explicitly running file logging.
 * 
 * @type {Array<winston.transport>}
 */
const transports = [consoleTransport];

// Add file transports for production or when running with file logging enabled
if (!isDevelopment || process.env.LOG_TO_FILE === 'true') {
  transports.push(combinedFileTransport);
  transports.push(errorFileTransport);
}

/**
 * Winston logger singleton instance.
 * 
 * Provides structured logging with the following methods:
 * - error(message, [metadata]) - Log error conditions
 * - warn(message, [metadata]) - Log warning conditions
 * - info(message, [metadata]) - Log informational messages
 * - http(message, [metadata]) - Log HTTP request/response data
 * - debug(message, [metadata]) - Log debug information
 * 
 * @example
 * // Basic usage
 * const logger = require('./utils/logger');
 * logger.info('Server started successfully');
 * logger.error('Database connection failed', { host: 'localhost', port: 5432 });
 * 
 * @example
 * // HTTP request logging (used by Morgan middleware)
 * logger.http('GET /api/health 200 - 15ms');
 * 
 * @example
 * // Debug logging (only in development by default)
 * logger.debug('Processing request', { requestId: '123', userId: '456' });
 * 
 * @type {winston.Logger}
 */
const logger = winston.createLogger({
  level: level,
  levels: levels,
  format: logFormat,
  transports: transports,
  exitOnError: false, // Do not exit on handled exceptions
});

/**
 * Log rotation event handlers for monitoring file transport behavior.
 * These help identify issues with log rotation in production.
 */
if (!isDevelopment || process.env.LOG_TO_FILE === 'true') {
  combinedFileTransport.on('rotate', (oldFilename, newFilename) => {
    logger.info('Log file rotated', { 
      oldFile: oldFilename, 
      newFile: newFilename,
      type: 'combined'
    });
  });

  errorFileTransport.on('rotate', (oldFilename, newFilename) => {
    logger.info('Error log file rotated', { 
      oldFile: oldFilename, 
      newFile: newFilename,
      type: 'error'
    });
  });

  // Handle transport errors
  combinedFileTransport.on('error', (error) => {
    console.error('Combined log transport error:', error);
  });

  errorFileTransport.on('error', (error) => {
    console.error('Error log transport error:', error);
  });
}

/**
 * Stream object for Morgan HTTP request logger integration.
 * Allows Morgan to write logs through Winston for consistent logging format.
 * 
 * @example
 * // Usage with Morgan middleware
 * const morgan = require('morgan');
 * const logger = require('./utils/logger');
 * app.use(morgan('combined', { stream: logger.stream }));
 * 
 * @type {{write: Function}}
 */
logger.stream = {
  /**
   * Write method for Morgan stream interface.
   * @param {string} message - Log message from Morgan
   */
  write: (message) => {
    // Remove trailing newline added by Morgan
    logger.http(message.trim());
  },
};

// Export the logger singleton instance
module.exports = logger;

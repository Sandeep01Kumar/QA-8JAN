/**
 * Request Logger Middleware
 * 
 * HTTP request logging middleware that integrates Morgan with Winston logger.
 * Pipes Morgan output to Winston's http log level for structured, unified
 * logging infrastructure.
 * 
 * Features:
 * - Apache combined log format in production
 * - Short dev format in development
 * - Integrated with Winston logger transport system
 * - Includes method, URL, status code, and response time
 * 
 * @module middleware/requestLogger
 */

'use strict';

const morgan = require('morgan');
const logger = require('../utils/logger');

/**
 * Custom stream for piping Morgan output to Winston logger
 * Uses Winston's http log level for HTTP request logging
 * 
 * @type {Object}
 * @property {Function} write - Stream write function that logs to Winston
 */
const stream = {
  /**
   * Write method called by Morgan with each log message
   * @param {string} message - Log message from Morgan
   */
  write: (message) => {
    // Trim trailing newline added by Morgan before passing to Winston
    logger.http(message.trim());
  }
};

/**
 * Factory function that creates and returns configured Morgan middleware
 * 
 * Log formats:
 * - 'combined' (production): Standard Apache combined log format
 *   Example: ::1 - - [01/Jan/2025:12:00:00 +0000] "GET / HTTP/1.1" 200 13 "-" "Mozilla/5.0"
 * - 'dev' (development): Concise colored output for terminal
 *   Example: GET / 200 5.432 ms - 13
 * 
 * @param {Object} [options={}] - Configuration options
 * @param {boolean} [options.skipHealthChecks=false] - Skip logging for health check endpoints
 * @returns {Function} Configured Morgan middleware
 * 
 * @example
 * // Basic usage in app.js
 * app.use(requestLogger());
 * 
 * // With options to skip health checks
 * app.use(requestLogger({ skipHealthChecks: true }));
 */
const requestLogger = (options = {}) => {
  // Determine environment
  const isProduction = process.env.NODE_ENV === 'production';
  
  // Select format based on environment
  const format = isProduction ? 'combined' : 'dev';
  
  // Build Morgan options
  const morganOptions = {
    stream
  };
  
  // Optionally skip logging for health check endpoints
  if (options.skipHealthChecks) {
    morganOptions.skip = (req) => {
      return req.originalUrl.startsWith('/health');
    };
  }
  
  // Return configured Morgan middleware
  return morgan(format, morganOptions);
};

/**
 * Export the request logger middleware factory function
 */
module.exports = requestLogger;

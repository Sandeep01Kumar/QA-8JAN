/**
 * Middleware Aggregation Module
 * 
 * Single entry point for all middleware modules. Exports all middleware
 * functions for clean, consolidated imports in the Express application.
 * 
 * Available middleware:
 * - errorHandler: Centralized error handling middleware
 * - requestLogger: HTTP request logging middleware factory
 * 
 * @module middleware
 * 
 * @example
 * // Import all middleware from single entry point
 * const { errorHandler, requestLogger } = require('./middleware');
 */

'use strict';

const errorHandler = require('./errorHandler');
const requestLogger = require('./requestLogger');

/**
 * Export all middleware functions
 */
module.exports = {
  /**
   * Centralized error handling middleware
   * @see module:middleware/errorHandler
   */
  errorHandler,
  
  /**
   * HTTP request logging middleware factory
   * @see module:middleware/requestLogger
   */
  requestLogger
};

/**
 * Middleware Aggregation Module
 *
 * Single entry point for all middleware modules. Exports all middleware
 * functions for clean, consolidated imports in the Express application.
 *
 * Available middleware (AAP §0.6.1):
 * - createSecurityHeaders: OWASP-hardened Helmet factory (AAP §0.5.1.1)
 * - createCors: Allow-list CORS factory (AAP §0.5.1.7)
 * - createRateLimiter: express-rate-limit factory; /health* exempt (AAP §0.5.1.3)
 * - handleValidationErrors: express-validator result handler (AAP §0.5.1.2)
 * - commonParamId: Reusable validator chain for integer `:id` params (AAP §0.5.1.2)
 * - commonQueryLimit: Reusable validator chain for `?limit` query (AAP §0.5.1.2)
 * - errorHandler: Centralized error handling middleware (existing)
 * - requestLogger: HTTP request logging middleware factory (existing)
 *
 * @module middleware
 *
 * @example
 * // Import security middleware factories and existing middleware
 * const {
 *   createSecurityHeaders,
 *   createCors,
 *   createRateLimiter,
 *   handleValidationErrors,
 *   errorHandler,
 *   requestLogger
 * } = require('./middleware');
 */

'use strict';

const errorHandler = require('./errorHandler');
const requestLogger = require('./requestLogger');
const createSecurityHeaders = require('./securityHeaders');
const createCors = require('./corsConfig');
const createRateLimiter = require('./rateLimiter');
const {
  handleValidationErrors,
  commonParamId,
  commonQueryLimit
} = require('./validators');

/**
 * Export all middleware functions
 */
module.exports = {
  /**
   * OWASP-hardened Helmet middleware factory
   * @see module:middleware/securityHeaders
   */
  createSecurityHeaders,

  /**
   * Allow-list CORS middleware factory
   * @see module:middleware/corsConfig
   */
  createCors,

  /**
   * express-rate-limit middleware factory; /health* exempt
   * @see module:middleware/rateLimiter
   */
  createRateLimiter,

  /**
   * express-validator result handler middleware
   * @see module:middleware/validators
   */
  handleValidationErrors,

  /**
   * Reusable validator chain for integer `:id` path parameters
   * @see module:middleware/validators
   */
  commonParamId,

  /**
   * Reusable validator chain for optional `?limit` query parameter
   * @see module:middleware/validators
   */
  commonQueryLimit,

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

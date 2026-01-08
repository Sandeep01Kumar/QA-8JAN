/**
 * Centralized Error Handler Middleware
 * 
 * Express error handling middleware that catches all unhandled errors from
 * routes and other middleware. Provides structured error logging and
 * client-safe error responses based on the environment.
 * 
 * Features:
 * - Logs all errors using Winston logger with full context
 * - Returns client-safe JSON error responses
 * - Shows full stack traces in development mode
 * - Hides sensitive error details in production mode
 * 
 * @module middleware/errorHandler
 */

'use strict';

const logger = require('../utils/logger');

/**
 * Centralized error handler middleware for Express
 * 
 * Must be registered LAST in the middleware chain to catch all errors.
 * Uses the 4-parameter signature (err, req, res, next) required by Express
 * to identify this as an error handling middleware.
 * 
 * @param {Error} err - The error object thrown or passed via next(err)
 * @param {express.Request} req - Express request object
 * @param {express.Response} res - Express response object
 * @param {express.NextFunction} next - Express next function (not used but required)
 * 
 * @example
 * // In app.js - register as last middleware
 * app.use(errorHandler);
 * 
 * // In routes - pass errors to handler
 * router.get('/example', (req, res, next) => {
 *   try {
 *     // ... route logic
 *   } catch (error) {
 *     next(error); // Forwards to errorHandler
 *   }
 * });
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Determine HTTP status code
  const statusCode = err.statusCode || err.status || 500;
  
  // Determine environment
  const isProduction = process.env.NODE_ENV === 'production';
  
  // Log error with full context for debugging
  logger.error('Error occurred', {
    message: err.message,
    stack: err.stack,
    statusCode,
    method: req.method,
    url: req.originalUrl,
    timestamp: new Date().toISOString(),
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });
  
  // Build error response based on environment
  let errorResponse;
  
  if (isProduction) {
    // Production: Hide sensitive details
    errorResponse = {
      status: 'error',
      message: statusCode >= 500 ? 'Internal server error' : err.message
    };
  } else {
    // Development: Include full error details for debugging
    errorResponse = {
      status: 'error',
      message: err.message,
      stack: err.stack,
      statusCode
    };
    
    // Include any additional error properties
    if (err.code) {
      errorResponse.code = err.code;
    }
    if (err.details) {
      errorResponse.details = err.details;
    }
  }
  
  // Send JSON error response
  res.status(statusCode).json(errorResponse);
};

/**
 * Export the error handler middleware function
 */
module.exports = errorHandler;

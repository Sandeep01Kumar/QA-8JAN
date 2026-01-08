/**
 * Express Application Factory
 * 
 * Creates and configures the Express application with a complete middleware
 * pipeline. This module separates application configuration from server
 * bootstrapping for better testability and reusability.
 * 
 * Middleware Pipeline (in order):
 * 1. Security headers (helmet)
 * 2. CORS configuration
 * 3. Response compression
 * 4. Body parsing (JSON, URL-encoded)
 * 5. Request logging (Morgan with Winston integration)
 * 6. Application routes
 * 7. 404 handler
 * 8. Error handler (must be last)
 * 
 * @module app
 */

'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');

const routes = require('./routes');
const { errorHandler } = require('./middleware');
const logger = require('./utils/logger');

/**
 * Create Express application instance
 * @type {express.Application}
 */
const app = express();

// ============================================================================
// MIDDLEWARE PIPELINE
// Order is critical - follow the sequence defined in Agent Action Plan
// ============================================================================

/**
 * 1. Security Headers (helmet)
 * Sets various HTTP headers to protect against common vulnerabilities
 * including XSS, clickjacking, and MIME sniffing attacks
 */
app.use(helmet());

/**
 * 2. CORS Configuration
 * Enables Cross-Origin Resource Sharing for API access from different domains
 * In production, configure specific origins as needed
 */
app.use(cors());

/**
 * 3. Response Compression
 * Compresses response bodies using gzip/deflate for improved transfer performance
 */
app.use(compression());

/**
 * 4. Body Parsing - JSON
 * Parses incoming JSON request bodies
 * Accessible via req.body
 */
app.use(express.json());

/**
 * 4. Body Parsing - URL-encoded
 * Parses incoming URL-encoded request bodies
 * Extended: true allows rich objects and arrays
 */
app.use(express.urlencoded({ extended: true }));

/**
 * 5. Request Logging (Morgan with Winston stream)
 * Logs HTTP requests in Apache combined format (production) or dev format (development)
 * Pipes log output to Winston logger at http level
 */
const morganFormat = process.env.NODE_ENV === 'production' ? 'combined' : 'dev';
app.use(morgan(morganFormat, {
  stream: {
    write: (message) => logger.http(message.trim())
  }
}));

// ============================================================================
// ROUTES
// ============================================================================

/**
 * 6. Application Routes
 * Mount main router that aggregates all route modules
 * - /health - Health check endpoints
 * - / - API endpoints (Hello World)
 */
app.use('/', routes);

// ============================================================================
// ERROR HANDLING
// ============================================================================

/**
 * 7. 404 Handler
 * Catches requests to undefined routes
 * Must come after all valid routes
 */
app.use((req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
});

/**
 * 8. Centralized Error Handler
 * Catches all errors from routes and middleware
 * Must be registered LAST in the middleware chain
 */
app.use(errorHandler);

/**
 * Export configured Express application
 */
module.exports = app;

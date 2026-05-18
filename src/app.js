/**
 * Express Application Factory
 * 
 * Creates and configures the Express application with a complete middleware
 * pipeline. This module separates application configuration from server
 * bootstrapping for better testability and reusability.
 * 
 * Middleware Pipeline (in order):
 * 1. Hardened Security headers (helmet via createSecurityHeaders factory)
 * 2. Allow-list CORS (via createCors factory)
 * 3. Rate Limiter (via createRateLimiter factory; /health* exempt) — NEW
 * 4. Response compression
 * 5. JSON body parser (limit: 10kb, strict: true)
 * 6. URL-encoded body parser (limit: 10kb, extended: false, parameterLimit: 10)
 * 7. Request logging (Morgan with Winston integration)
 * 8. Application routes
 * 9. 404 handler + Error handler (must be last)
 * 
 * @module app
 */

'use strict';

const express = require('express');
const compression = require('compression');
const morgan = require('morgan');

const config = require('./config');
const {
  createSecurityHeaders,
  createCors,
  createRateLimiter,
  // handleValidationErrors is imported for future endpoint adoption;
  // it is NOT registered at the app-level — it is consumed by individual
  // routes that perform express-validator validation chains.
  handleValidationErrors,
  errorHandler
} = require('./middleware');
const routes = require('./routes');
const logger = require('./utils/logger');

/**
 * Create Express application instance
 * @type {express.Application}
 */
const app = express();

// ============================================================================
// MIDDLEWARE PIPELINE
// Order is critical — follow the sequence defined in Agent Action Plan §0.5.3
// ============================================================================

/**
 * 1. Hardened Security Headers (Helmet via factory)
 *
 * Replaces the previous unconfigured helmet() call. The factory in
 * src/middleware/securityHeaders.js configures explicit OWASP-aligned
 * directives: Content-Security-Policy, HSTS with preload (2 year max-age,
 * includeSubDomains, preload), Cross-Origin-Opener-Policy: same-origin,
 * Cross-Origin-Resource-Policy: same-origin, Referrer-Policy:
 * strict-origin-when-cross-origin, X-Frame-Options: DENY,
 * permittedCrossDomainPolicies: none.
 *
 * @see src/middleware/securityHeaders.js
 * @see AAP §0.5.1.1
 */
app.use(createSecurityHeaders(config));

/**
 * 2. Allow-list CORS (function-based origin check via factory)
 *
 * Replaces the previous wildcard cors() call. The factory in
 * src/middleware/corsConfig.js performs a function-based origin check
 * against config.cors.allowedOrigins (parsed from CORS_ALLOWED_ORIGINS env
 * var). Methods restricted to GET/HEAD/OPTIONS; credentials: false;
 * maxAge: 600. Origin rejections emit Winston warn logs.
 *
 * @see src/middleware/corsConfig.js
 * @see AAP §0.5.1.7
 */
app.use(createCors(config));

/**
 * 3. Rate Limiter — NEW STAGE
 *
 * Inserted between CORS (Stage 2) and Compression (Stage 4) per
 * Tech Spec §6.4.10.1's architecturally-prescribed insertion point.
 * Configured via RATE_LIMIT_WINDOW_MS and RATE_LIMIT_MAX_REQUESTS env vars
 * (defaults: 15-minute window, 100 requests per IP). The /health and
 * /health/ready paths are EXEMPT to prevent operational outages on
 * load-balancer / orchestrator probes.
 *
 * @see src/middleware/rateLimiter.js
 * @see AAP §0.5.1.3, Tech Spec §6.4.10.1
 */
app.use(createRateLimiter(config));

/**
 * 4. Response Compression
 *
 * Compresses response bodies using gzip/deflate for improved transfer
 * performance. Positioned after rate limiting so 429 responses (which are
 * tiny JSON payloads) skip compression overhead.
 */
app.use(compression());

/**
 * 5. Body Parsing — JSON (hardened)
 *
 * Tightened from default ~100 KB to explicit 10 KB cap; strict mode
 * rejects non-object/non-array JSON roots. Mitigates DoS via oversized
 * payloads and rejects ambiguous JSON.
 *
 * @see AAP §0.5.1.2
 */
app.use(express.json({ limit: '10kb', strict: true }));

/**
 * 6. Body Parsing — URL-encoded (hardened)
 *
 * Tightened from extended:true (rich object syntax via `qs`) to
 * extended:false (classic `querystring`), 10 KB cap, and parameter
 * count cap of 10 to prevent parameter pollution attacks.
 *
 * @see AAP §0.5.1.2
 */
app.use(express.urlencoded({ limit: '10kb', extended: false, parameterLimit: 10 }));

/**
 * 7. Request Logging (Morgan with Winston stream)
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
 * 8. Application Routes
 * Mount main router that aggregates all route modules
 * - /health - Health check endpoints
 * - / - API endpoints (Hello World)
 */
app.use('/', routes);

// ============================================================================
// ERROR HANDLING
// ============================================================================

/**
 * 9a. 404 Handler
 * Catches requests to undefined routes
 * Must come after all valid routes
 */
app.use((req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
});

/**
 * 9b. Centralized Error Handler
 * Catches all errors from routes and middleware
 * Must be registered LAST in the middleware chain
 */
app.use(errorHandler);

/**
 * Export configured Express application
 */
module.exports = app;

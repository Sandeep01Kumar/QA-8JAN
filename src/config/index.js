/**
 * @fileoverview Main configuration module for the Express.js application.
 *
 * Provides centralized access to all environment-based settings loaded via dotenv.
 * Loads and validates environment variables at application startup, providing
 * sensible defaults for:
 *   - PORT, NODE_ENV, LOG_LEVEL (existing)
 *   - CORS_ALLOWED_ORIGINS (security hardening — AAP §0.5.1.7)
 *   - RATE_LIMIT_WINDOW_MS, RATE_LIMIT_MAX_REQUESTS (AAP §0.5.1.3)
 *   - HTTPS_ENABLED, HTTPS_KEY_PATH, HTTPS_CERT_PATH (AAP §0.5.1.4)
 *   - CSP_REPORT_URI (AAP §0.5.1.1)
 *
 * This module acts as the single source of truth for application configuration
 * values and should be imported before any other application modules that
 * require environment-aware settings.
 *
 * @module src/config
 * @requires path
 * @requires dotenv
 */

'use strict';

// Import Node.js built-in path module for resolving absolute paths
const path = require('path');

// Load environment variables from .env file at the very start
// Using path.resolve with process.cwd() ensures reliable loading
// regardless of where the application is started from
require('dotenv').config({ 
  path: path.resolve(process.cwd(), '.env') 
});

/**
 * Parses a comma-separated environment variable into a trimmed string array.
 *
 * Trims whitespace around each element and filters out empty entries, making
 * this robust against operator typos like `'a, b, ,c'` which yields ['a','b','c'].
 *
 * Used to parse the CORS_ALLOWED_ORIGINS environment variable (AAP §0.5.1.7)
 * into the `config.cors.allowedOrigins` array consumed by
 * `src/middleware/corsConfig.js`.
 *
 * @param {string|undefined} envValue - Raw env var value (typeof string or undefined)
 * @returns {string[]} Array of non-empty, trimmed strings; empty array if env is undefined/empty/non-string
 */
function parseCsv(envValue) {
  if (!envValue || typeof envValue !== 'string') {
    return [];
  }
  return envValue
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Validates the configuration object and logs warnings or throws errors
 * for invalid or missing configuration values.
 * 
 * @param {Object} configObj - The configuration object to validate
 * @throws {Error} If port is not a valid number or is out of range
 * @throws {Error} If NODE_ENV contains invalid characters
 * @throws {Error} If HTTPS_ENABLED=true but key/cert paths are not provided
 * @throws {Error} If rate-limit window or max values are not positive finite numbers
 */
function validateConfig(configObj) {
  // Validate port number
  if (isNaN(configObj.port) || configObj.port < 0 || configObj.port > 65535) {
    throw new Error(
      `Invalid PORT configuration: "${process.env.PORT}". ` +
      'PORT must be a valid integer between 0 and 65535.'
    );
  }

  // Validate NODE_ENV contains only valid characters (alphanumeric and common separators)
  const validEnvPattern = /^[a-zA-Z0-9_-]+$/;
  if (configObj.nodeEnv && !validEnvPattern.test(configObj.nodeEnv)) {
    throw new Error(
      `Invalid NODE_ENV configuration: "${configObj.nodeEnv}". ` +
      'NODE_ENV should only contain alphanumeric characters, underscores, or hyphens.'
    );
  }

  // Validate LOG_LEVEL is one of the accepted values
  const validLogLevels = ['error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly'];
  if (!validLogLevels.includes(configObj.logLevel)) {
    // Log warning but don't throw - fall back to default will be handled
    console.warn(
      `Warning: Invalid LOG_LEVEL "${configObj.logLevel}" specified. ` +
      `Valid levels are: ${validLogLevels.join(', ')}. Defaulting to "info".`
    );
    // Correct the log level to default
    configObj.logLevel = 'info';
  }

  // Log warnings for missing optional but recommended variables in production
  if (configObj.isProduction) {
    if (!process.env.PORT) {
      console.warn(
        'Warning: PORT environment variable not set in production. ' +
        'Using default port 3000.'
      );
    }
    if (!process.env.LOG_LEVEL) {
      console.warn(
        'Warning: LOG_LEVEL environment variable not set in production. ' +
        'Using default level "info".'
      );
    }
  }

  // ===== NEW (AAP §0.5.1.4): Validate HTTPS configuration consistency =====
  // When HTTPS_ENABLED is true, both HTTPS_KEY_PATH and HTTPS_CERT_PATH must
  // be non-empty. Missing values throw at startup (fail-fast, consistent with
  // existing EACCES/EADDRINUSE handling in server.js).
  if (configObj.https && configObj.https.enabled === true) {
    if (!configObj.https.keyPath || configObj.https.keyPath.length === 0) {
      throw new Error(
        'Invalid HTTPS configuration: HTTPS_ENABLED=true but HTTPS_KEY_PATH is not set. ' +
        'Provide a path to a PEM-encoded private key file.'
      );
    }
    if (!configObj.https.certPath || configObj.https.certPath.length === 0) {
      throw new Error(
        'Invalid HTTPS configuration: HTTPS_ENABLED=true but HTTPS_CERT_PATH is not set. ' +
        'Provide a path to a PEM-encoded certificate file.'
      );
    }
  }

  // ===== NEW (AAP §0.5.1.3): Validate rate-limit thresholds are sensible =====
  // The defaults applied by the `|| <fallback>` short-circuit in the config
  // literal already guarantee positive integers for unset / zero-valued envs.
  // These guards additionally catch negative integers, NaN (from non-numeric
  // strings like RATE_LIMIT_WINDOW_MS="abc"), and Infinity, producing a clear
  // startup error rather than silently misbehaving rate-limit windows.
  if (configObj.rateLimit) {
    if (!Number.isFinite(configObj.rateLimit.windowMs) || configObj.rateLimit.windowMs <= 0) {
      throw new Error(
        `Invalid RATE_LIMIT_WINDOW_MS: "${process.env.RATE_LIMIT_WINDOW_MS}". ` +
        'Must be a positive integer (milliseconds).'
      );
    }
    if (!Number.isFinite(configObj.rateLimit.maxRequests) || configObj.rateLimit.maxRequests <= 0) {
      throw new Error(
        `Invalid RATE_LIMIT_MAX_REQUESTS: "${process.env.RATE_LIMIT_MAX_REQUESTS}". ` +
        'Must be a positive integer.'
      );
    }
  }
}

/**
 * Application configuration object containing all environment-based settings.
 *
 * @typedef {Object} Config
 * @property {number} port - The port number the server will listen on (default: 3000)
 * @property {string} nodeEnv - The current environment mode (default: 'development')
 * @property {string} logLevel - The Winston logger level (default: 'info')
 * @property {boolean} isProduction - True if running in production mode
 * @property {boolean} isDevelopment - True if running in development mode
 * @property {Object} cors - CORS configuration (AAP §0.5.1.7)
 * @property {string[]} cors.allowedOrigins - Permitted Origin header values
 * @property {Object} rateLimit - Rate-limit configuration (AAP §0.5.1.3)
 * @property {number} rateLimit.windowMs - Sliding window duration (ms)
 * @property {number} rateLimit.maxRequests - Max requests per IP per window
 * @property {Object} https - Optional HTTPS configuration (AAP §0.5.1.4)
 * @property {boolean} https.enabled - When true, server.js constructs an https.Server
 * @property {string} https.keyPath - Path to PEM-encoded private key file
 * @property {string} https.certPath - Path to PEM-encoded certificate file
 * @property {Object} security - Security middleware configuration (AAP §0.5.1.1)
 * @property {string} security.cspReportUri - Optional CSP report-uri endpoint
 */

/**
 * Configuration object with all application settings.
 * Values are derived from environment variables with sensible defaults.
 * 
 * @type {Config}
 */
const config = {
  /**
   * Server port number.
   * Parsed from PORT environment variable, defaults to 3000.
   * Replaces hardcoded value from original server.js line 4.
   */
  port: parseInt(process.env.PORT, 10) || 3000,

  /**
   * Current Node.js environment.
   * Defaults to 'development' if NODE_ENV is not set.
   */
  nodeEnv: process.env.NODE_ENV || 'development',

  /**
   * Winston logger level for controlling log output verbosity.
   * Valid values: error, warn, info, http, verbose, debug, silly
   * Defaults to 'info' if LOG_LEVEL is not set.
   */
  logLevel: process.env.LOG_LEVEL || 'info',

  /**
   * Boolean flag indicating production environment.
   * True when NODE_ENV is explicitly set to 'production'.
   */
  isProduction: process.env.NODE_ENV === 'production',

  /**
   * Boolean flag indicating development environment.
   * True when NODE_ENV is not set to 'production'.
   * This includes 'development', 'test', 'staging', or any other value.
   */
  isDevelopment: process.env.NODE_ENV !== 'production',

  /**
   * CORS configuration (AAP §0.5.1.7).
   * Consumed by src/middleware/corsConfig.js to drive the function-based
   * origin allow-list that replaces the previous wildcard CORS posture.
   */
  cors: {
    /**
     * Array of permitted Origin header values (parsed from CORS_ALLOWED_ORIGINS CSV).
     *
     * Development default: ['http://localhost:3000'] (developer-friendly).
     * Production default: [] (same-origin only; explicit configuration required
     * for cross-origin requests — principle of least privilege per AAP §0.10.4).
     */
    allowedOrigins: (() => {
      const parsed = parseCsv(process.env.CORS_ALLOWED_ORIGINS);
      if (parsed.length > 0) {
        return parsed;
      }
      // Development-friendly default when env not set or empty.
      // In production, default to empty (same-origin only).
      return process.env.NODE_ENV === 'production'
        ? []
        : ['http://localhost:3000'];
    })()
  },

  /**
   * Rate-limit configuration (AAP §0.5.1.3).
   * Consumed by src/middleware/rateLimiter.js. Per OWASP API Security Top 10
   * guidance, the defaults are a 15-minute sliding window with 100 req/IP.
   */
  rateLimit: {
    /**
     * Sliding-window duration in milliseconds.
     * Default: 900000 ms (15 minutes).
     */
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000,

    /**
     * Maximum requests permitted per IP per window.
     * Default: 100.
     */
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100
  },

  /**
   * Optional HTTPS configuration (AAP §0.5.1.4).
   * Consumed by server.js. When enabled=true, server.js constructs an
   * https.Server (TLS at the application layer). When false (default),
   * server.js constructs an http.Server and TLS termination is delegated
   * upstream per Tech Spec §6.4.4.3.
   */
  https: {
    /**
     * When true, server.js constructs an https.Server.
     * Parsed case-insensitively from HTTPS_ENABLED: 'true'/'True'/'TRUE' → true,
     * everything else → false. Default: false.
     */
    enabled: String(process.env.HTTPS_ENABLED || '').toLowerCase() === 'true',

    /**
     * Absolute path to TLS private key file (PEM). Required when enabled=true.
     */
    keyPath: process.env.HTTPS_KEY_PATH || '',

    /**
     * Absolute path to TLS certificate file (PEM). Required when enabled=true.
     */
    certPath: process.env.HTTPS_CERT_PATH || ''
  },

  /**
   * Security middleware configuration (AAP §0.5.1.1).
   * Consumed by src/middleware/securityHeaders.js.
   */
  security: {
    /**
     * Optional Content-Security-Policy report-uri endpoint.
     * When non-empty, src/middleware/securityHeaders.js adds a report-uri
     * directive to the CSP header for browser-side CSP-violation telemetry.
     */
    cspReportUri: process.env.CSP_REPORT_URI || ''
  }
};

// Validate the configuration at module load time
// This ensures any configuration errors are caught early at application startup
validateConfig(config);

// Deep-freeze the configuration object to prevent runtime modifications.
// Object.freeze() is shallow by default; the new nested sub-objects (cors,
// rateLimit, https, security) must each be frozen individually to preserve
// the configuration-immutability invariant (AAP §0.1.2). The cors.allowedOrigins
// array is also frozen to prevent runtime mutation of the allow-list.
// Ordering note: freeze innermost objects FIRST so the cascade is bottom-up.
Object.freeze(config.cors.allowedOrigins);
Object.freeze(config.cors);
Object.freeze(config.rateLimit);
Object.freeze(config.https);
Object.freeze(config.security);
Object.freeze(config);

/**
 * Exports the frozen configuration object for use across the application.
 * 
 * Usage examples:
 * 
 * @example
 * // In server.js
 * const config = require('./src/config');
 * app.listen(config.port, () => {
 *   console.log(`Server running on port ${config.port}`);
 * });
 * 
 * @example
 * // In logger.js
 * const config = require('../config');
 * const logger = createLogger({
 *   level: config.logLevel,
 *   // ...
 * });
 * 
 * @example
 * // Conditional logic based on environment
 * const config = require('./src/config');
 * if (config.isProduction) {
 *   // Production-specific configuration
 * }
 */
module.exports = config;

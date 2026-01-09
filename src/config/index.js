/**
 * @fileoverview Main configuration module for the Express.js application.
 * 
 * Provides centralized access to all environment-based settings loaded via dotenv.
 * Loads and validates environment variables at application startup, providing
 * sensible defaults for PORT, NODE_ENV, and LOG_LEVEL.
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
 * Validates the configuration object and logs warnings or throws errors
 * for invalid or missing configuration values.
 * 
 * @param {Object} configObj - The configuration object to validate
 * @throws {Error} If port is not a valid number or is out of range
 * @throws {Error} If NODE_ENV contains invalid characters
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
  isDevelopment: process.env.NODE_ENV !== 'production'
};

// Validate the configuration at module load time
// This ensures any configuration errors are caught early at application startup
validateConfig(config);

// Freeze the configuration object to prevent runtime modifications
// This ensures configuration immutability throughout the application lifecycle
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

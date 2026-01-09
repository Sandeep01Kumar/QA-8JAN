/**
 * @fileoverview Express Server Bootstrap
 * 
 * Main entry point for the Express.js application. Handles server initialization,
 * startup, and graceful shutdown. This file separates server bootstrapping from
 * application configuration (src/app.js) for better testability and flexibility.
 * 
 * Features:
 * - Environment variable loading via dotenv
 * - Configurable port via environment variables
 * - Graceful shutdown handling for SIGTERM and SIGINT signals
 * - Structured logging via Winston logger
 * - Exports server instance for testing purposes
 * 
 * @module server
 * @requires dotenv
 * @requires ./src/app
 * @requires ./src/config
 * @requires ./src/utils/logger
 */

'use strict';

// ============================================================================
// ENVIRONMENT CONFIGURATION
// Load environment variables from .env file BEFORE any other imports
// This ensures all modules have access to environment variables at load time
// ============================================================================
require('dotenv').config();

// ============================================================================
// MODULE IMPORTS
// ============================================================================

/**
 * Express application instance with configured middleware pipeline
 * @see module:src/app
 */
const app = require('./src/app');

/**
 * Centralized configuration object with environment-based settings
 * @see module:src/config
 */
const config = require('./src/config');

/**
 * Winston logger singleton for structured logging
 * @see module:src/utils/logger
 */
const logger = require('./src/utils/logger');

// ============================================================================
// SERVER CONFIGURATION
// ============================================================================

/**
 * Server port number from configuration.
 * Defaults to 3000 if PORT environment variable is not set.
 * @type {number}
 */
const PORT = config.port;

/**
 * Flag to track if shutdown is in progress.
 * Prevents multiple shutdown attempts.
 * @type {boolean}
 */
let isShuttingDown = false;

// ============================================================================
// SERVER INITIALIZATION
// ============================================================================

/**
 * HTTP server instance created by Express app.listen().
 * The server object provides access to:
 * - close() - Stops the server from accepting new connections
 * - address() - Returns the bound address and port
 * - listening - Boolean indicating if server is listening
 * 
 * @type {http.Server}
 */
const server = app.listen(PORT, () => {
  logger.info(`Server started successfully`, {
    port: PORT,
    environment: config.nodeEnv,
    production: config.isProduction,
    pid: process.pid
  });
  
  // Log helpful development message
  if (!config.isProduction) {
    logger.info(`Server running at http://localhost:${PORT}/`);
    logger.info(`Health check available at http://localhost:${PORT}/health`);
  }
});

/**
 * Handle server error events.
 * Logs critical errors and exits process on fatal conditions.
 */
server.on('error', (error) => {
  if (error.syscall !== 'listen') {
    logger.error('Server error occurred', { error: error.message, stack: error.stack });
    throw error;
  }

  const bind = typeof PORT === 'string' ? `Pipe ${PORT}` : `Port ${PORT}`;

  // Handle specific listen errors with friendly messages
  switch (error.code) {
    case 'EACCES':
      logger.error(`${bind} requires elevated privileges`, { port: PORT });
      process.exit(1);
      break;
    case 'EADDRINUSE':
      logger.error(`${bind} is already in use`, { port: PORT });
      process.exit(1);
      break;
    default:
      logger.error('Server listen error', { error: error.message, code: error.code });
      throw error;
  }
});

// ============================================================================
// GRACEFUL SHUTDOWN HANDLING
// ============================================================================

/**
 * Performs graceful server shutdown.
 * Closes the server and waits for existing connections to complete.
 * 
 * @param {string} signal - The signal that triggered shutdown (e.g., 'SIGTERM', 'SIGINT')
 * @returns {void}
 */
function gracefulShutdown(signal) {
  // Prevent multiple shutdown attempts
  if (isShuttingDown) {
    logger.warn('Shutdown already in progress, ignoring signal', { signal });
    return;
  }
  
  isShuttingDown = true;
  
  logger.info(`Received ${signal}. Starting graceful shutdown...`, {
    signal,
    pid: process.pid
  });

  // Stop accepting new connections
  server.close((err) => {
    if (err) {
      logger.error('Error during server shutdown', { 
        error: err.message, 
        stack: err.stack 
      });
      process.exit(1);
    }

    logger.info('Server closed successfully. All connections terminated.', {
      signal,
      pid: process.pid
    });
    
    process.exit(0);
  });

  // Force shutdown after timeout if connections don't close
  const SHUTDOWN_TIMEOUT = 30000; // 30 seconds
  setTimeout(() => {
    logger.error('Forced shutdown due to timeout. Some connections may not have closed gracefully.', {
      timeoutMs: SHUTDOWN_TIMEOUT,
      signal
    });
    process.exit(1);
  }, SHUTDOWN_TIMEOUT);
}

/**
 * SIGTERM Handler
 * Triggered by PM2, Docker, Kubernetes for graceful shutdown
 * during deployments or scaling operations.
 */
process.on('SIGTERM', () => {
  gracefulShutdown('SIGTERM');
});

/**
 * SIGINT Handler
 * Triggered by Ctrl+C in terminal during development.
 */
process.on('SIGINT', () => {
  gracefulShutdown('SIGINT');
});

/**
 * Uncaught Exception Handler
 * Logs uncaught exceptions and initiates shutdown.
 * This is a last resort - exceptions should be caught in code.
 */
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception detected', {
    error: error.message,
    stack: error.stack,
    pid: process.pid
  });
  
  // Attempt graceful shutdown
  gracefulShutdown('uncaughtException');
});

/**
 * Unhandled Promise Rejection Handler
 * Logs unhandled promise rejections.
 * In Node.js 15+, unhandled rejections cause process exit.
 */
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled promise rejection detected', {
    reason: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : undefined,
    pid: process.pid
  });
  
  // Attempt graceful shutdown
  gracefulShutdown('unhandledRejection');
});

// ============================================================================
// MODULE EXPORTS
// ============================================================================

/**
 * Export the server instance for testing and external access.
 * 
 * Exposed members:
 * - close() - Stops the server from accepting new connections
 * - address() - Returns the bound address, family, and port
 * - listening - Boolean indicating if server is listening for connections
 * 
 * @example
 * // In tests
 * const server = require('./server');
 * afterAll((done) => {
 *   server.close(done);
 * });
 * 
 * @example
 * // Check if server is running
 * const server = require('./server');
 * if (server.listening) {
 *   const addr = server.address();
 *   console.log(`Server bound to ${addr.address}:${addr.port}`);
 * }
 * 
 * @type {http.Server}
 */
module.exports = server;

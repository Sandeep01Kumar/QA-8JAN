/**
 * Server Entry Point
 * 
 * Bootstraps the Express application and starts the HTTP server.
 * Handles graceful shutdown for production deployments with PM2.
 * 
 * Features:
 * - Environment variable loading via dotenv
 * - Express application initialization
 * - Graceful shutdown handling (SIGTERM, SIGINT)
 * - Structured logging via Winston
 * 
 * @module server
 */

'use strict';

// Load environment variables FIRST, before any other imports
require('dotenv').config();

const app = require('./src/app');
const config = require('./src/config');
const logger = require('./src/utils/logger');

/**
 * Get server port from configuration
 * Defaults to 3000 if not specified in environment
 */
const PORT = config.port;

/**
 * Start the Express HTTP server
 * @type {http.Server}
 */
const server = app.listen(PORT, () => {
  logger.info(`Server started successfully`, {
    port: PORT,
    environment: config.nodeEnv,
    timestamp: new Date().toISOString()
  });
  logger.info(`Server running at http://localhost:${PORT}/`);
});

/**
 * Graceful Shutdown Handler
 * 
 * Properly closes the server when receiving termination signals.
 * Essential for zero-downtime deployments with PM2 and Kubernetes.
 * 
 * @param {string} signal - The signal that triggered shutdown (SIGTERM, SIGINT)
 */
const gracefulShutdown = (signal) => {
  logger.info(`${signal} received. Starting graceful shutdown...`);
  
  server.close((err) => {
    if (err) {
      logger.error('Error during graceful shutdown', { error: err.message });
      process.exit(1);
    }
    
    logger.info('Server closed successfully. Graceful shutdown complete.');
    process.exit(0);
  });
  
  // Force shutdown after 30 seconds if graceful shutdown fails
  setTimeout(() => {
    logger.error('Forced shutdown: Could not close connections in time');
    process.exit(1);
  }, 30000);
};

/**
 * Register shutdown handlers for common termination signals
 * - SIGTERM: Sent by PM2, Kubernetes, and most process managers
 * - SIGINT: Sent when pressing Ctrl+C in terminal
 */
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

/**
 * Handle uncaught exceptions
 * Log the error and exit to prevent undefined state
 */
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', { 
    error: error.message, 
    stack: error.stack 
  });
  process.exit(1);
});

/**
 * Handle unhandled promise rejections
 * Log the error - in Node.js 15+ this will also terminate the process
 */
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Promise Rejection', { 
    reason: reason instanceof Error ? reason.message : reason,
    stack: reason instanceof Error ? reason.stack : undefined
  });
});

/**
 * Export server instance for testing and external access
 */
module.exports = server;

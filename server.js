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
 * - Optional HTTPS (TLS) termination at the application layer when
 *   HTTPS_ENABLED=true (defaults to HTTP to preserve the upstream-TLS
 *   delegation deployment model per Tech Spec §6.4.4.3 / AAP §0.5.1.4)
 *
 * @module server
 * @requires dotenv
 * @requires http
 * @requires https
 * @requires fs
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
// NODE.JS BUILT-IN MODULES (for optional HTTPS support)
// ----------------------------------------------------------------------------
// These built-in requires are imported here (rather than via app.listen) so
// that the server bootstrap can conditionally construct either an http.Server
// or an https.Server instance based on configuration. Per AAP §0.5.1.4 the
// default path remains HTTP; HTTPS is opt-in via HTTPS_ENABLED=true.
// ============================================================================

/**
 * Node.js built-in HTTP module for default HTTP server construction.
 * Used to create an http.Server instance via http.createServer(app) when
 * HTTPS_ENABLED is false (the default), preserving the upstream-TLS
 * delegation deployment model.
 *
 * @see https://nodejs.org/api/http.html
 */
const http = require('http');

/**
 * Node.js built-in HTTPS module for optional TLS termination at the
 * application layer when HTTPS_ENABLED=true. Defaults to off to preserve
 * the upstream-TLS delegation model (Tech Spec §6.4.4.3). Used to create
 * an https.Server instance via https.createServer({ key, cert }, app)
 * when direct edge TLS is required (e.g., local development with
 * self-signed certs, deployments behind passthrough load balancers).
 *
 * @see https://nodejs.org/api/https.html
 */
const https = require('https');

/**
 * Node.js built-in file system module for synchronous loading of TLS
 * key/certificate files at boot time when HTTPS is enabled. On read
 * failure, the process emits a structured Winston error and exits
 * with code 1 (fail-fast, consistent with the existing EACCES /
 * EADDRINUSE handlers per AAP §0.5.1.4).
 *
 * @see https://nodejs.org/api/fs.html
 */
const fs = require('fs');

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
// ----------------------------------------------------------------------------
// Conditionally constructs either an http.Server (default) or an https.Server
// (opt-in via HTTPS_ENABLED=true) and binds it to PORT. Both server classes
// inherit from net.Server and therefore expose an identical surface area for
// the subsequent error handler, graceful shutdown handler, and module export:
//   - listen(port, cb)
//   - close(cb)
//   - address()
//   - listening
//   - on('error', cb)
//
// Per AAP §0.5.1.4 / §0.6.1, the default HTTP path preserves the upstream-TLS
// delegation deployment model (Tech Spec §6.4.4.3); the HTTPS branch enables
// direct edge TLS for deployments that require it (development with
// self-signed certs, passthrough load balancers, etc.).
// ============================================================================

/**
 * HTTP or HTTPS server instance.
 *
 * When config.https.enabled is true, the server is constructed as an
 * https.Server with TLS key and certificate loaded synchronously from
 * disk at boot. This is the opt-in path for deployments that require
 * direct application-layer TLS termination.
 *
 * When config.https.enabled is false (default), or when config.https is
 * not defined, the server is constructed as an http.Server and TLS
 * termination is delegated to an upstream reverse proxy or load
 * balancer per the standard deployment model.
 *
 * Both http.Server and https.Server expose the same API surface used
 * elsewhere in this file:
 *   - listen(port, cb)
 *   - close(cb)
 *   - address()
 *   - listening
 *   - on('error', cb)
 *
 * @type {http.Server | https.Server}
 */
let server;

/**
 * Active protocol scheme as a string literal. Either 'http' or 'https'.
 * Included in the startup log payload and used to build the development
 * URL log messages so operators can immediately tell which scheme the
 * worker is listening on.
 *
 * @type {('http'|'https')}
 */
let protocol;

if (config.https && config.https.enabled === true) {
  // ------------------------------------------------------------------
  // HTTPS branch (opt-in)
  // ------------------------------------------------------------------
  // Defense-in-depth path validation. The src/config/index.js validator
  // is expected to enforce these invariants, but verifying them again at
  // the boundary catches misconfigurations early and produces a clear
  // structured log entry rather than a cryptic ENOENT from readFileSync.
  if (!config.https.keyPath || !config.https.certPath) {
    logger.error(
      'HTTPS_ENABLED=true but HTTPS_KEY_PATH or HTTPS_CERT_PATH is missing',
      {
        keyPath: config.https.keyPath || null,
        certPath: config.https.certPath || null,
        pid: process.pid
      }
    );
    process.exit(1);
  }

  /**
   * TLS options object for https.createServer.
   * Synchronous file reads are appropriate here because they execute
   * exactly once at process startup, before the event loop starts
   * accepting requests. Any I/O error is fatal and triggers fail-fast
   * shutdown consistent with the existing EACCES / EADDRINUSE handlers.
   *
   * @type {{ key: Buffer, cert: Buffer }}
   */
  let tlsOptions;
  try {
    tlsOptions = {
      key: fs.readFileSync(config.https.keyPath),
      cert: fs.readFileSync(config.https.certPath)
    };
  } catch (err) {
    logger.error('Failed to read TLS key/cert files', {
      keyPath: config.https.keyPath,
      certPath: config.https.certPath,
      error: err.message,
      code: err.code,
      pid: process.pid
    });
    process.exit(1);
  }

  server = https.createServer(tlsOptions, app);
  protocol = 'https';
} else {
  // ------------------------------------------------------------------
  // HTTP branch (default)
  // ------------------------------------------------------------------
  // Preserves the upstream-TLS delegation deployment model. Requires no
  // additional configuration; consumers behind an upstream TLS terminator
  // (reverse proxy, load balancer, ingress controller) continue to work
  // unchanged.
  server = http.createServer(app);
  protocol = 'http';
}

// Bind the server to PORT and emit the startup log. The startup callback
// runs once the underlying TCP listener is ready to accept connections.
server.listen(PORT, () => {
  logger.info('Server started successfully', {
    protocol,
    port: PORT,
    environment: config.nodeEnv,
    production: config.isProduction,
    pid: process.pid
  });

  // Log helpful development message. The protocol prefix in the URL
  // reflects the active scheme so operators using a browser or curl can
  // copy/paste the URL without having to remember the env-driven mode.
  if (!config.isProduction) {
    logger.info(`Server running at ${protocol}://localhost:${PORT}/`);
    logger.info(`Health check available at ${protocol}://localhost:${PORT}/health`);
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
 * The exported value is either an http.Server (default) or an https.Server
 * (when HTTPS_ENABLED=true). Both classes inherit from net.Server and
 * therefore share an identical API surface for the members listed below;
 * consumers do not need to branch on the underlying type.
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
 * @type {http.Server | https.Server}
 */
module.exports = server;

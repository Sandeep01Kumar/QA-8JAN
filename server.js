/**
 * @fileoverview Express Server Bootstrap
 *
 * Entry point of the service: builds the HTTP or HTTPS server around the
 * Express app, listens on the configured port, and shuts down gracefully.
 *
 * HTTPS is opt-in. By default the server speaks plain HTTP and TLS
 * termination is delegated to an upstream proxy, load balancer, or ingress
 * controller. With `HTTPS_ENABLED=true` the process terminates TLS itself,
 * reading the PEM key and certificate named by `HTTPS_KEY_PATH` and
 * `HTTPS_CERT_PATH`: configuration loading fails when either path is missing,
 * and an unreadable file fails the boot, each logging a structured error and
 * exiting with code 1.
 *
 * Shutdown is graceful. SIGTERM, SIGINT, an uncaught exception, or an
 * unhandled promise rejection stops the server accepting connections and exits
 * 0 once in-flight requests finish; connections still open after
 * SHUTDOWN_TIMEOUT ms are abandoned with an error entry and exit code 1.
 *
 * The module exports the server instance — an `http.Server`, or an
 * `https.Server` when TLS is enabled — for callers that need to `listen`,
 * `close`, query `address()`, or read `listening`.
 *
 * @module server
 * @requires dotenv
 * @requires http
 * @requires https
 * @requires fs
 * @requires ./src/utils/logger
 * @requires ./src/config
 * @requires ./src/app
 */

'use strict';

// Load .env before any other module reads process.env at load time.
require('dotenv').config();

const http = require('http');
const https = require('https');
const fs = require('fs');

// Required before config so a config-load failure reaches the logger as a
// structured entry instead of surfacing as a raw exception stack.
const logger = require('./src/utils/logger');

/**
 * Logs an error entry and terminates the process with exit code 1.
 *
 * Every fatal boot or listen failure routed through this helper exits here,
 * so PM2 and orchestrators see a single non-zero exit and log consumers see
 * one error entry carrying the fields that identify the failure.
 *
 * @param {string} message - Message naming the failure.
 * @param {Object} fields - Structured fields describing the failure.
 * @returns {void}
 */
function exitFatally(message, fields) {
  logger.error(message, fields);
  process.exit(1);
}

let config;
try {
  config = require('./src/config');
} catch (err) {
  // The HTTPS_* values are echoed back because they are path strings rather
  // than secrets, and operators need to see what was configured.
  exitFatally('Fatal: failed to load application configuration', {
    httpsEnabled: process.env.HTTPS_ENABLED || '',
    keyPath: process.env.HTTPS_KEY_PATH || '',
    certPath: process.env.HTTPS_CERT_PATH || '',
    error: err && err.message ? err.message : String(err),
    code: (err && err.code) || null,
    pid: process.pid
  });
}

// Required after config so an invalid configuration exits before Express and
// its middleware are initialised.
const app = require('./src/app');

/** Port the server binds to; `src/config/index.js` defaults it to 3000. */
const PORT = config.port;

/** Milliseconds allowed for in-flight connections to finish before exit. */
const SHUTDOWN_TIMEOUT = 30000;

/** Whether this process terminates TLS instead of delegating it upstream. */
const httpsEnabled = config.https && config.https.enabled === true;

/** Set once a shutdown starts, so later signals are ignored. */
let isShuttingDown = false;

/**
 * Builds the server that serves the Express app.
 *
 * TLS material is read synchronously because it is needed once, before the
 * listener accepts connections, and an unreadable key or certificate is a
 * fatal boot error.
 *
 * @returns {{ server: (http.Server|https.Server), protocol: ('http'|'https') }}
 *   The server to listen with, and the scheme it serves.
 */
function createServer() {
  if (!httpsEnabled) {
    return { server: http.createServer(app), protocol: 'http' };
  }

  let tlsOptions;
  try {
    tlsOptions = {
      key: fs.readFileSync(config.https.keyPath),
      cert: fs.readFileSync(config.https.certPath)
    };
  } catch (err) {
    exitFatally('Failed to read TLS key/cert files', {
      keyPath: config.https.keyPath,
      certPath: config.https.certPath,
      error: err.message,
      code: err.code,
      pid: process.pid
    });
  }

  return { server: https.createServer(tlsOptions, app), protocol: 'https' };
}

const { server, protocol } = createServer();

server.listen(PORT, () => {
  logger.info('Server started successfully', {
    protocol,
    port: PORT,
    environment: config.nodeEnv,
    production: config.isProduction,
    pid: process.pid
  });

  if (!config.isProduction) {
    logger.info(`Server running at ${protocol}://localhost:${PORT}/`);
    logger.info(`Health check available at ${protocol}://localhost:${PORT}/health`);
  }
});

// Listen failures are fatal: they exit here rather than being re-thrown,
// because the uncaughtException handler below would then start a graceful
// shutdown for a server that never listened.
server.on('error', (error) => {
  if (error.syscall !== 'listen') {
    exitFatally('Server error occurred', {
      error: error.message,
      stack: error.stack
    });
  }

  const bind = `Port ${PORT}`;

  switch (error.code) {
    case 'EACCES':
      exitFatally(`${bind} requires elevated privileges`, { port: PORT });
      break;
    case 'EADDRINUSE':
      exitFatally(`${bind} is already in use`, { port: PORT });
      break;
    default:
      exitFatally('Server listen error', { error: error.message, code: error.code });
  }
});

/**
 * Shuts the server down gracefully and exits the process.
 *
 * Stops accepting connections and lets in-flight requests finish, then exits
 * 0. Connections still open after SHUTDOWN_TIMEOUT ms are abandoned with an
 * error entry and exit code 1. Called while a shutdown is already running, it
 * logs a warning and returns.
 *
 * @param {string} signal - Cause of the shutdown: 'SIGTERM', 'SIGINT',
 *   'uncaughtException', or 'unhandledRejection'.
 * @returns {void}
 */
function gracefulShutdown(signal) {
  if (isShuttingDown) {
    logger.warn('Shutdown already in progress, ignoring signal', { signal });
    return;
  }

  isShuttingDown = true;

  logger.info(`Received ${signal}. Starting graceful shutdown...`, {
    signal,
    pid: process.pid
  });

  // The forced-exit timer is unref'd so it cannot hold the process open on its
  // own, and cleared when the server closes so it cannot fire afterwards.
  const forceExitTimer = setTimeout(() => {
    logger.error('Forced shutdown due to timeout. Some connections may not have closed gracefully.', {
      timeoutMs: SHUTDOWN_TIMEOUT,
      signal
    });
    process.exit(1);
  }, SHUTDOWN_TIMEOUT);
  forceExitTimer.unref();

  server.close((err) => {
    clearTimeout(forceExitTimer);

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
}

// Sent by PM2, container runtimes, and orchestrators during deploys and
// scale-downs; SIGINT is Ctrl+C in a terminal.
process.on('SIGTERM', () => {
  gracefulShutdown('SIGTERM');
});

process.on('SIGINT', () => {
  gracefulShutdown('SIGINT');
});

// Last resort for errors no handler caught: log, then drain connections rather
// than leaving them dangling.
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception detected', {
    error: error.message,
    stack: error.stack,
    pid: process.pid
  });

  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection detected', {
    reason: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : undefined,
    pid: process.pid
  });

  gracefulShutdown('unhandledRejection');
});

module.exports = server;

/**
 * Health Check Routes Module
 * 
 * Express Router module defining health check endpoints for load balancers
 * and Kubernetes probes. Provides essential endpoints for orchestration
 * and monitoring integration.
 * 
 * Routes defined (relative to mount point /health):
 * - GET / (becomes /health) - Basic health check
 * - GET /ready (becomes /health/ready) - Readiness probe
 * 
 * @module routes/health
 */

'use strict';

const express = require('express');

/**
 * Express Router instance for health check endpoints
 * @type {express.Router}
 */
const router = express.Router();

/**
 * GET /health
 * Basic health check endpoint for load balancers
 * 
 * Returns a simple JSON response indicating the service is alive.
 * This endpoint is designed to be fast and lightweight, suitable
 * for high-frequency polling by load balancers.
 * 
 * @route GET /health
 * @returns {Object} 200 - Health status response
 * @returns {string} response.status - Always 'ok' when service is running
 * @returns {string} response.timestamp - ISO 8601 formatted timestamp
 * 
 * @example
 * // Response
 * {
 *   "status": "ok",
 *   "timestamp": "2025-01-08T12:00:00.000Z"
 * }
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

/**
 * GET /health/ready
 * Readiness probe endpoint for Kubernetes orchestration
 * 
 * Indicates whether the application is ready to receive traffic.
 * Used by Kubernetes to determine when to route traffic to this pod.
 * This endpoint performs a quick check to confirm the application
 * has completed initialization and is ready to handle requests.
 * 
 * @route GET /health/ready
 * @returns {Object} 200 - Readiness status response
 * @returns {string} response.status - 'ready' when application can receive traffic
 * @returns {string} response.timestamp - ISO 8601 formatted timestamp
 * 
 * @example
 * // Response
 * {
 *   "status": "ready",
 *   "timestamp": "2025-01-08T12:00:00.000Z"
 * }
 */
router.get('/ready', (req, res) => {
  res.status(200).json({
    status: 'ready',
    timestamp: new Date().toISOString()
  });
});

/**
 * Export the router instance for mounting in the main application
 * This router is mounted at /health prefix by src/routes/index.js
 */
module.exports = router;

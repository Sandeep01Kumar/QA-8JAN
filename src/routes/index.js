/**
 * Main Route Aggregator Module
 * 
 * Central routing hub that imports and mounts all route modules with
 * appropriate URL path prefixes. This module provides clean API namespacing
 * and is the single entry point for all application routes.
 * 
 * Route mounting:
 * - /health - Health check routes for load balancers and Kubernetes
 * - / - API routes including Hello World endpoint
 * 
 * @module routes
 */

'use strict';

const express = require('express');
const healthRoutes = require('./health.routes');
const apiRoutes = require('./api.routes');

/**
 * Express Router instance for aggregating all application routes
 * @type {express.Router}
 */
const router = express.Router();

/**
 * Mount health check routes at /health prefix
 * 
 * Available endpoints after mounting:
 * - GET /health - Basic health check
 * - GET /health/ready - Readiness probe
 */
router.use('/health', healthRoutes);

/**
 * Mount API routes at root level
 * 
 * Available endpoints after mounting:
 * - GET / - Hello World response (backward compatible)
 * 
 * Note: API routes are mounted after health routes to ensure
 * health check paths are matched first
 */
router.use('/', apiRoutes);

/**
 * Export the unified router for mounting by src/app.js
 */
module.exports = router;

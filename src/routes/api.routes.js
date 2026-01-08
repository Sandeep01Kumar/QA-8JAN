/**
 * API Routes Module
 * 
 * Express Router module defining API endpoints including the root GET /
 * endpoint that returns "Hello, World!" maintaining backward compatibility
 * with the original server.js implementation.
 * 
 * Routes defined:
 * - GET / - Returns "Hello, World!" text response
 * 
 * @module routes/api
 */

'use strict';

const express = require('express');

/**
 * Express Router instance for API endpoints
 * @type {express.Router}
 */
const router = express.Router();

/**
 * GET /
 * Root API endpoint that returns Hello World
 * 
 * Maintains backward compatibility with the original server.js
 * implementation by returning the exact same response format.
 * 
 * @route GET /
 * @returns {string} 200 - "Hello, World!\n" with Content-Type text/plain
 * 
 * @example
 * // Request
 * GET /
 * 
 * // Response
 * Hello, World!
 */
router.get('/', (req, res) => {
  res.status(200).type('text/plain').send('Hello, World!\n');
});

/**
 * Export the router instance for mounting in the main application
 * This router is mounted by src/routes/index.js
 */
module.exports = router;

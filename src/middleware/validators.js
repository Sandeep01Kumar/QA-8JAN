/**
 * Validation Middleware Helpers (express-validator)
 *
 * Provides the `handleValidationErrors` middleware that consumes the results
 * of any express-validator chains that ran earlier in the request pipeline,
 * plus a small library of reusable validator chains for common patterns.
 *
 * Pipeline integration:
 * - This module is NOT registered globally in src/app.js. Instead, individual
 *   route definitions chain one or more validator chains FOLLOWED BY
 *   handleValidationErrors. Example:
 *
 *     router.get('/users/:id',
 *       commonParamId,
 *       handleValidationErrors,
 *       (req, res) => { ... }
 *     );
 *
 * - The current API surface (GET /, /health, /health/ready) does not consume
 *   request bodies or query parameters, so no validator chains are wired up
 *   today. This module exists for future endpoint adoption per AAP §0.5.1.2.
 *
 * Response shape on validation failure:
 *   HTTP 400 with JSON body:
 *   {
 *     "status": 400,
 *     "message": "Validation failed",
 *     "errors": [
 *       { "field": "id", "location": "params", "message": "id must be a positive integer" }
 *     ]
 *   }
 *
 * Security rationale:
 * - Implements OWASP A03:2021 (Injection) mitigation by validating and
 *   normalizing input before it reaches route handlers and downstream systems.
 * - Emits Winston warn-level audit-trail logs for every validation failure
 *   (AAP §0.10.4 "audit trail" requirement). The structured log records
 *   field/location/message metadata so SOC analysts can identify the failed
 *   validation rule WITHOUT capturing the rejected raw input value.
 * - Standardizes the 4xx error envelope so client-side handling is uniform
 *   across all validation-failed endpoints.
 *
 * Sensitive-data handling (AAP §0.10.4 "NO PII, passwords, tokens, or
 * secrets emitted in any log message"):
 * - The rejected raw input `value` is INTENTIONALLY omitted from BOTH the
 *   client response payload AND the Winston log entry. This is a deliberate,
 *   defense-in-depth choice: the same `handleValidationErrors` middleware
 *   is reusable on any future route, so the failure path may eventually
 *   process fields containing credentials, tokens, PII, or other sensitive
 *   material. Reflecting the rejected value back to the client (or persisting
 *   it to log storage) would be a sensitive-data exposure vector if validators
 *   are later applied to such fields. The `field` + `location` + `message`
 *   triple is sufficient for clients to identify and re-submit the corrected
 *   input and for operators to identify the failed rule from logs.
 *
 * @module middleware/validators
 * @requires express-validator
 * @requires ../utils/logger
 *
 * @example
 * // In a route file:
 * const { handleValidationErrors, commonParamId } = require('../middleware');
 * router.get('/users/:id',
 *   commonParamId,
 *   handleValidationErrors,
 *   (req, res) => res.json({ id: req.params.id })
 * );
 */

'use strict';

const { validationResult, param, query } = require('express-validator');
const logger = require('../utils/logger');

/**
 * Middleware that processes the results of any express-validator chains
 * that ran earlier in the request pipeline.
 *
 * Behavior:
 * - When no validation errors are present, calls `next()` to continue.
 * - When errors are present, emits a Winston warn log with request context
 *   (method, url, ip, errors, timestamp) and short-circuits the response
 *   with HTTP 400 and a JSON envelope matching errorHandler.js's
 *   `{ status, message, ... }` shape.
 *
 * Pipeline contract:
 * - Place this AFTER one or more validator chains in a route definition.
 * - Does not mutate `req`, `res`, or `next` beyond the standard Express
 *   middleware contract (`next()` is called only when validation passes;
 *   on failure the response is terminated via `res.status().json()`).
 * - When no validator chains ran earlier, `validationResult(req)` returns
 *   an empty result and `next()` is called — i.e., this middleware is a
 *   safe no-op in the absence of chains.
 *
 * Sensitive-data handling (AAP §0.10.4):
 * - The normalized error payload contains `field`, `location`, and `message`
 *   only. The rejected raw input `value` is intentionally OMITTED from both
 *   the Winston warn log and the client response. This protects against
 *   inadvertent PII/credential/token reflection when this middleware is
 *   later adopted by routes that validate sensitive fields.
 *
 * @param {express.Request} req - Express request object
 * @param {express.Response} res - Express response object
 * @param {express.NextFunction} next - Express next function
 * @returns {void}
 *
 * @example
 * router.get('/users/:id',
 *   commonParamId,
 *   handleValidationErrors,
 *   (req, res) => { ... }
 * );
 */
const handleValidationErrors = (req, res, next) => {
  // Collect the outcome of every express-validator chain that ran before
  // this middleware for the current request.
  const errors = validationResult(req);

  // Fast path: no errors detected → continue to the route handler.
  if (errors.isEmpty()) {
    return next();
  }

  // Normalize each error into a stable, client-safe shape. express-validator
  // ValidationError objects expose `.path` (the field name) in v7+; older
  // releases (v6) exposed `.param`. We read both for forward/backward
  // compatibility so the response envelope remains stable across upgrades.
  //
  // CRITICAL — sensitive-data handling (AAP §0.10.4):
  //   The rejected raw input `e.value` is INTENTIONALLY OMITTED from the
  //   normalized payload. This middleware is reusable on any future route,
  //   including ones that may eventually validate credentials, tokens, PII,
  //   or other sensitive material. Reflecting the rejected value back to
  //   the client (or persisting it to log storage via the warn entry below)
  //   would be a sensitive-data exposure vector under such future adoption.
  //   The `field` + `location` + `message` triple is sufficient for clients
  //   to identify and re-submit the corrected input and for operators to
  //   identify the failed rule from logs. If field-specific value exposure
  //   is ever required, introduce an explicit per-field allow-list of
  //   non-sensitive fields rather than re-enabling unconditional reflection.
  const errorList = errors.array().map((e) => ({
    field: e.path || e.param,
    location: e.location,
    message: e.msg
  }));

  // Emit a structured audit-trail log entry (AAP §0.10.4). The full
  // normalized error list is recorded so security analysts can reconstruct
  // the attempted exploit during incident response.
  logger.warn('Request validation failed', {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    errors: errorList,
    timestamp: new Date().toISOString()
  });

  // Short-circuit with a 400 response. The envelope shape mirrors the
  // top-level `{ status, message, ... }` fields used by errorHandler.js
  // so clients can use a single deserializer for all 4xx responses.
  return res.status(400).json({
    status: 400,
    message: 'Validation failed',
    errors: errorList
  });
};

/**
 * Reusable validator chain for an integer path parameter named "id".
 *
 * Behavior:
 * - Asserts the `:id` path parameter is an integer ≥ 1 (rejects 0,
 *   negative integers, non-integer strings, floats, and missing values).
 * - Coerces the validated string to an integer via `.toInt()` so downstream
 *   handlers receive `req.params.id` as a Number, not a String, eliminating
 *   the need for downstream `parseInt()` calls.
 * - Custom error message: 'id must be a positive integer'.
 *
 * Composition:
 * - This export is a `ValidationChain` instance — re-consumers may chain
 *   additional validators (e.g., `.bail()`, `.custom(...)`) onto it from
 *   the route definition site if endpoint-specific rules apply.
 *
 * @type {import('express-validator').ValidationChain}
 *
 * @example
 * router.get('/users/:id',
 *   commonParamId,
 *   handleValidationErrors,
 *   (req, res) => {
 *     // req.params.id is now a Number, validated as a positive integer
 *     res.json({ id: req.params.id });
 *   }
 * );
 */
const commonParamId = param('id')
  .isInt({ min: 1 })
  .withMessage('id must be a positive integer')
  .toInt();

/**
 * Reusable validator chain for an optional "limit" query parameter.
 *
 * Behavior:
 * - Skips validation entirely when `?limit=` is not present in the request
 *   query string (the parameter is optional).
 * - When present, asserts the value is an integer in the inclusive range
 *   [1, 100]. Rejects 0, negative integers, values > 100, non-integer
 *   strings, and floats.
 * - Coerces the validated string to an integer via `.toInt()` so downstream
 *   handlers receive `req.query.limit` as a Number.
 * - Custom error message: 'limit must be an integer between 1 and 100'.
 *
 * Rationale for the upper bound:
 * - Protects downstream code from "limit=999999"-style attacks that would
 *   over-fetch from a database or generate large response payloads.
 *   The 100-item ceiling is a standard pagination bound aligned with
 *   defensive defaults recommended by OWASP API Security Top 10.
 *
 * Composition:
 * - This export is a `ValidationChain` instance — re-consumers may chain
 *   additional validators onto it from the route definition site if
 *   endpoint-specific pagination rules apply.
 *
 * @type {import('express-validator').ValidationChain}
 *
 * @example
 * router.get('/users',
 *   commonQueryLimit,
 *   handleValidationErrors,
 *   (req, res) => {
 *     // req.query.limit is a Number (1-100) or undefined
 *     const limit = req.query.limit || 10;
 *     res.json({ users: [], limit });
 *   }
 * );
 */
const commonQueryLimit = query('limit')
  .optional()
  .isInt({ min: 1, max: 100 })
  .withMessage('limit must be an integer between 1 and 100')
  .toInt();

/**
 * Named exports — consumed via destructuring in src/middleware/index.js:
 *   const { handleValidationErrors, commonParamId, commonQueryLimit } =
 *     require('./validators');
 *
 * @type {{
 *   handleValidationErrors: import('express').RequestHandler,
 *   commonParamId: import('express-validator').ValidationChain,
 *   commonQueryLimit: import('express-validator').ValidationChain
 * }}
 */
module.exports = {
  handleValidationErrors,
  commonParamId,
  commonQueryLimit
};

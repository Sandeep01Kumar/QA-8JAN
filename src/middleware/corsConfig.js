/**
 * CORS (Cross-Origin Resource Sharing) Middleware Factory
 *
 * Factory that returns a configured `cors()` middleware with a function-based
 * origin allow-list. Replaces the wildcard `cors()` call in `src/app.js`
 * (which produced `Access-Control-Allow-Origin: *`) with an explicit,
 * env-driven allow-list per OWASP A05:2021 (Security Misconfiguration)
 * mitigation guidance.
 *
 * Behavior:
 * - Requests with NO `Origin` header (same-origin browser GETs, `curl`,
 *   server-to-server calls, health probes from upstream orchestrators)
 *   are PERMITTED. This preserves operational compatibility with PM2 health
 *   checks, Kubernetes-style readiness probes, and load balancer probes
 *   per AAP §0.1.2.
 * - Requests whose `Origin` header value appears in
 *   `config.cors.allowedOrigins` are PERMITTED.
 * - All other origins are REJECTED via the `cors` library's error callback,
 *   AND a structured Winston `warn` log entry is emitted including the
 *   rejected origin, the configured allow-list, and an ISO-8601 timestamp
 *   (security audit trail per AAP §0.10.4).
 *
 * Configuration:
 * - `config.cors.allowedOrigins` — `string[]` of permitted origins (parsed
 *   from the `CORS_ALLOWED_ORIGINS` CSV env var by `src/config/index.js`).
 *   Development default: `['http://localhost:3000']`.
 *   Production default: `[]` (only same-origin/non-CORS requests permitted).
 *
 * Restricted policy:
 * - Methods: `GET`, `HEAD`, `OPTIONS` only — matches the current read-only
 *   API surface (`GET /`, `GET /health`, `GET /health/ready`) per principle
 *   of least privilege (AAP §0.10.4).
 * - Credentials: disabled — the current API has no authenticated session
 *   state, so `Access-Control-Allow-Credentials` is not emitted.
 * - Preflight cache: 600 seconds (10 minutes) — balances preflight overhead
 *   reduction with reasonably fast allow-list change propagation.
 * - Preflight success status: 204 No Content (RFC-recommended).
 *
 * Pipeline position:
 * - Mounted at Stage 2 of the 9-stage pipeline in `src/app.js` (after
 *   security headers, before rate limiter). See AAP §0.5.3.
 *
 * @module middleware/corsConfig
 * @requires cors
 * @requires ../utils/logger
 *
 * @example
 * // Standard usage in src/app.js
 * const { createCors } = require('./middleware');
 * const config = require('./config');
 * app.use(createCors(config));
 */

'use strict';

const cors = require('cors');
const logger = require('../utils/logger');

/**
 * Factory function that builds an allow-list CORS middleware from the
 * project's frozen configuration object.
 *
 * The returned middleware is a standard Express request handler
 * `(req, res, next) => void` produced by invoking the `cors` package with
 * an options object whose `origin` property is a function that consults
 * the resolved allow-list.
 *
 * Defensive behavior: If `config` is omitted, or `config.cors` is missing,
 * or `config.cors.allowedOrigins` is not an array, the factory falls back
 * to an empty allow-list. This means only same-origin and non-CORS requests
 * (those without an `Origin` header) are permitted. The factory always
 * returns a valid Express middleware regardless of input shape.
 *
 * @param {Object} [config] - Frozen config object from `src/config/index.js`.
 * @param {Object} [config.cors] - CORS sub-config.
 * @param {string[]} [config.cors.allowedOrigins] - Array of permitted
 *     `Origin` header values. Empty array means: only same-origin/non-CORS
 *     requests are permitted.
 * @returns {Function} Configured `cors` middleware suitable for `app.use()`.
 *
 * @example
 * // Standard invocation with the project config
 * const config = require('../config');
 * app.use(createCors(config));
 *
 * @example
 * // Defensive invocation with no config — only same-origin / non-CORS
 * // requests are permitted (useful in tests and for fail-safe boot).
 * app.use(createCors());
 *
 * @example
 * // Inline ad-hoc allow-list (used by smoke tests).
 * app.use(createCors({ cors: { allowedOrigins: ['https://app.example.com'] } }));
 */
const createCors = (config) => {
  // Resolve the allow-list with guard clauses for missing / malformed config.
  // Order of checks:
  //   1. config is truthy (not undefined / null)
  //   2. config.cors is truthy (sub-object present)
  //   3. config.cors.allowedOrigins is an Array (not a string or other type)
  // Any failure → empty array (only same-origin / non-CORS requests permitted).
  const allowedOrigins =
    config &&
    config.cors &&
    Array.isArray(config.cors.allowedOrigins)
      ? config.cors.allowedOrigins
      : [];

  return cors({
    /**
     * Function-based origin check invoked by the `cors` library on every
     * incoming request and every preflight (OPTIONS) request.
     *
     * The `cors` library passes:
     *   - `origin` — the value of the incoming `Origin` header, or `undefined`
     *     if no `Origin` header was sent. Browsers always send `Origin` on
     *     cross-origin fetches; same-origin fetches, server-to-server callers,
     *     `curl` without `-H Origin: ...`, and health-probe clients typically
     *     omit it.
     *   - `callback(err, allow)` — a Node-style callback. Call
     *     `callback(null, true)` to permit, or `callback(new Error(...))`
     *     to reject.
     *
     * Three branches:
     *   (a) No `Origin` header           → PERMIT (operational compatibility)
     *   (b) `Origin` in `allowedOrigins` → PERMIT (allow-list hit)
     *   (c) Otherwise                    → REJECT (structured warn log + error)
     *
     * Important: Per the `cors` library contract, calling
     * `callback(null, false)` would produce a successful preflight response
     * without the `Access-Control-Allow-Origin` header (silent denial,
     * harder to audit). Calling `callback(new Error(...))` instead forwards
     * the rejection through Express's error chain — the `cors` middleware
     * itself does NOT emit `Access-Control-Allow-Origin` for the rejected
     * request, and the error is surfaceable in logs and by the project's
     * `errorHandler` middleware.
     *
     * @param {string|undefined} origin - The incoming `Origin` header value.
     * @param {Function} callback - Node-style `(err, allow)` callback.
     */
    origin: (origin, callback) => {
      // Branch (a): No Origin header → same-origin browser request, curl,
      // server-to-server call, health probe. Permitted to maintain
      // operational compatibility with internal callers per AAP §0.1.2.
      if (!origin) {
        return callback(null, true);
      }

      // Branch (b): Allow-list hit → permitted.
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // Branch (c): Rejection. Emit a structured Winston `warn` log entry
      // for the security audit trail (AAP §0.10.4 "Maintain an audit trail")
      // and forward an Error through the cors → Express error chain.
      // The `allowedOrigins` field in the log payload helps operators
      // diagnose mis-configured deployments (e.g., production deployed with
      // the empty default allow-list).
      logger.warn('CORS origin rejected', {
        origin,
        allowedOrigins,
        timestamp: new Date().toISOString()
      });
      return callback(new Error(`CORS: origin '${origin}' is not allowed`));
    },

    /**
     * Permitted HTTP methods. Matches the current read-only API surface
     * (`GET /`, `GET /health`, `GET /health/ready`). Restricting to
     * `GET`, `HEAD`, `OPTIONS` follows the principle of least privilege
     * per AAP §0.10.4. When/if write endpoints (`POST`, `PUT`, `PATCH`,
     * `DELETE`) are added to the API, this list must be expanded
     * deliberately rather than left wide-open.
     */
    methods: ['GET', 'HEAD', 'OPTIONS'],

    /**
     * Credentials disabled. The current API has no authenticated session
     * state, so `Access-Control-Allow-Credentials: true` MUST NOT be emitted.
     * If/when authentication is added in a future change, this flag must
     * be reviewed alongside CSRF mitigation strategy (AAP §0.9.2).
     */
    credentials: false,

    /**
     * Preflight cache duration in seconds (10 minutes = 600s). The browser
     * caches the preflight response (and thus skips subsequent OPTIONS
     * requests for the same method/origin/headers tuple) for this duration.
     * 10 minutes is short enough that operator changes to
     * `CORS_ALLOWED_ORIGINS` propagate quickly across client browsers,
     * yet long enough to materially reduce preflight overhead for repeat
     * cross-origin requests.
     */
    maxAge: 600,

    /**
     * Preflight (OPTIONS) success response status. RFC 7231 recommends
     * 204 No Content for successful preflights — no body is required and
     * 204 explicitly signals "no content" semantics.
     */
    optionsSuccessStatus: 204
  });
};

/**
 * Export the CORS middleware factory as the module's default (single)
 * export. Consumers (e.g., `src/middleware/index.js` barrel,
 * `src/app.js` directly) invoke it as `createCors(config)` to obtain
 * a configured Express middleware.
 */
module.exports = createCors;

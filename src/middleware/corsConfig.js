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
 *   AND a structured Winston `warn` log entry is emitted carrying the
 *   FULL request context (`origin`, `method`, `path`, `ip`, `userAgent`),
 *   the configured `allowedOrigins`, and an ISO-8601 `timestamp` for the
 *   security audit trail (AAP §0.5.1.7 + §0.10.4 "full request context").
 *   The rejection Error carries `statusCode: 403`, `status: 403`, and
 *   `code: 'CORS_ORIGIN_NOT_ALLOWED'`, so the centralized `errorHandler`
 *   surfaces the response as **HTTP 403 Forbidden** — the AAP-required
 *   403-equivalent client rejection. Without these properties, the error
 *   handler would default the response to HTTP 500, mis-classifying an
 *   expected policy denial as an internal server fault.
 *
 * Logging contract:
 * - Implemented using the `cors` library's request-aware delegate pattern —
 *   `cors((req, callback) => callback(null, options))` — rather than the
 *   simpler `{ origin: (origin, callback) => ... }` option. The delegate
 *   pattern grants the rejection branch access to the full `req` object so
 *   the audit log can include `req.method`, `req.path`, `req.ip`, and
 *   `req.get('User-Agent')` — the canonical "full request context" required
 *   by AAP §0.10.4 and matched in `src/middleware/rateLimiter.js`.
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
 * Pre-built CORS options applied to ALLOWED requests (no-Origin and
 * allow-listed Origin branches). Captured at module load so the delegate
 * does not allocate a fresh options object on every request.
 *
 * `origin: true` instructs the `cors` library to reflect the request's
 * `Origin` header back as the value of `Access-Control-Allow-Origin` —
 * this is the standard "allow this specific origin" pattern (rather than
 * the wildcard `*` that the previous unconfigured `cors()` call emitted).
 *
 * Together with the constant `methods`, `credentials`, `maxAge`, and
 * `optionsSuccessStatus` fields, this object encodes the entire policy
 * for an allowed request. The `cors` library does not mutate the options
 * argument, so a single shared object is safe across concurrent requests.
 *
 * @type {Object}
 * @constant
 */
const ALLOWED_CORS_OPTIONS = {
  /**
   * Reflect the request's `Origin` header back as
   * `Access-Control-Allow-Origin`. Combined with the delegate logic below,
   * only no-Origin / allow-listed-Origin requests ever reach this option,
   * so the reflection is bounded to trusted origins.
   */
  origin: true,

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
};

/**
 * Factory function that builds an allow-list CORS middleware from the
 * project's frozen configuration object.
 *
 * The returned middleware is a standard Express request handler
 * `(req, res, next) => void` produced by invoking the `cors` package with
 * the request-aware "options delegate" pattern. The delegate receives the
 * Express `req` object directly so the rejection branch can log full
 * request context (`method`, `path`, `ip`, `userAgent`) — satisfying the
 * AAP §0.5.1.7 and §0.10.4 audit-trail requirements.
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

  /**
   * Request-aware CORS options delegate (cors library asynchronous API).
   *
   * The `cors` package accepts EITHER a static options object OR a function
   * of the form `(req, callback) => void` where the callback signature is
   * `(err, options) => void`. The function form is used here so the
   * rejection branch can read `req.method`, `req.path`, `req.ip`, and
   * `req.get('User-Agent')` for the audit-trail log payload.
   *
   * Per the `cors` library contract:
   *   - `callback(null, options)` → applies the supplied options for this
   *     request (here: `ALLOWED_CORS_OPTIONS` for the allow branches).
   *   - `callback(new Error(...))` → forwards the error through Express's
   *     `next(err)` chain; the `Access-Control-Allow-Origin` header is NOT
   *     emitted, and the project's `errorHandler` middleware terminates
   *     the response with a JSON envelope.
   *
   * Three branches mirror the previous inline `origin: callback` design:
   *   (a) No `Origin` header           → PERMIT (operational compatibility)
   *   (b) `Origin` in `allowedOrigins` → PERMIT (allow-list hit)
   *   (c) Otherwise                    → REJECT (structured warn log + error)
   *
   * @param {import('express').Request} req - The incoming Express request
   * @param {function(Error|null, Object=): void} callback - cors's options callback
   */
  const corsOptionsDelegate = (req, callback) => {
    // `req.headers.origin` is the lowercased canonical accessor — Express
    // / Node http normalize header names to lowercase on the .headers map.
    // Equivalent to `req.get('Origin')` but slightly cheaper (no method call).
    const origin = req.headers.origin;

    // Branch (a): No Origin header → same-origin browser request, curl,
    // server-to-server call, health probe. Permitted to maintain
    // operational compatibility with internal callers per AAP §0.1.2.
    if (!origin) {
      return callback(null, ALLOWED_CORS_OPTIONS);
    }

    // Branch (b): Allow-list hit → permitted.
    if (allowedOrigins.includes(origin)) {
      return callback(null, ALLOWED_CORS_OPTIONS);
    }

    // Branch (c): Rejection. Emit a structured Winston `warn` log entry
    // for the security audit trail. The field set matches the "full
    // request context" specification in AAP §0.5.1.7 + §0.10.4 and
    // mirrors the audit envelope shape used by
    // `src/middleware/rateLimiter.js` so log-search tooling can use a
    // single deserializer for all security-rejection events.
    //
    // Fields:
    //   - origin         : the rejected Origin header value
    //   - method         : HTTP method (GET / HEAD / OPTIONS / POST / ...)
    //   - path           : URL path (Express's parsed `req.path`)
    //   - ip             : remote IP (Express's parsed `req.ip`)
    //   - userAgent      : User-Agent header (may be undefined)
    //   - allowedOrigins : configured allow-list (diagnostic; helps
    //                      operators spot empty-default deployments)
    //   - timestamp      : ISO-8601 timestamp for log-time correlation
    logger.warn('CORS origin rejected', {
      origin,
      method: req.method,
      path: req.path,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      allowedOrigins,
      timestamp: new Date().toISOString()
    });

    // Forward the rejection through cors → Express error chain.
    // The `cors` middleware does NOT emit `Access-Control-Allow-Origin`
    // for this request; downstream the project `errorHandler` middleware
    // returns a structured JSON error envelope.
    //
    // Attach explicit client-error metadata so `src/middleware/errorHandler.js`
    // (which reads `err.statusCode || err.status || 500`) surfaces this as
    // an HTTP 403 — the AAP-required "403-equivalent client rejection" for
    // a disallowed CORS origin. Without these properties, errorHandler would
    // default to HTTP 500, mis-classifying an expected policy denial as a
    // server fault and polluting server-error monitoring/alerting.
    //
    // Property assignment matches the 404 handler pattern in `src/app.js`
    // (which sets `error.statusCode = 404` before calling `next(error)`).
    // The additional `code` discriminator allows log-search and client
    // handlers to programmatically distinguish CORS denials from other
    // forbidden responses.
    const error = new Error(`CORS: origin '${origin}' is not allowed`);
    error.statusCode = 403;
    error.status = 403;
    error.code = 'CORS_ORIGIN_NOT_ALLOWED';
    return callback(error);
  };

  // Construct the actual cors middleware with the delegate. The cors
  // library invokes the delegate once per request (and once per OPTIONS
  // preflight) and passes through the options the delegate produces.
  return cors(corsOptionsDelegate);
};

/**
 * Export the CORS middleware factory as the module's default (single)
 * export. Consumers (e.g., `src/middleware/index.js` barrel,
 * `src/app.js` directly) invoke it as `createCors(config)` to obtain
 * a configured Express middleware.
 */
module.exports = createCors;

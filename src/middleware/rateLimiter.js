/**
 * Rate Limiter Middleware Factory (express-rate-limit)
 *
 * Factory that returns a configured express-rate-limit middleware enforcing
 * a per-IP sliding-window request budget. This is Stage 3 of the 9-stage
 * Express middleware pipeline (AAP §0.5.3), inserted between CORS (Stage 2)
 * and Compression (Stage 4) per Tech Spec §6.4.10.1.
 *
 * Behavior:
 * - Each IP address is allowed `config.rateLimit.maxRequests` requests
 *   within a sliding window of `config.rateLimit.windowMs` milliseconds.
 * - When exceeded, the middleware returns HTTP 429 Too Many Requests with
 *   a JSON body matching the existing errorHandler.js envelope shape:
 *   `{ status, message, retryAfterSeconds }`.
 * - `RateLimit-*` standard headers (`draft-7` IETF spec) are emitted on
 *   every response within the window: RateLimit, RateLimit-Policy,
 *   RateLimit-Remaining, RateLimit-Reset.
 * - The `X-RateLimit-*` legacy headers are NOT emitted
 *   (`legacyHeaders: false`) — clients should consume the modern
 *   `RateLimit-*` standard headers.
 * - The `/health` and `/health/ready` paths are EXEMPTED via the `skip`
 *   function — health probes from load balancers, Kubernetes (liveness /
 *   readiness probes) and PM2 (`wait_ready`) must never be throttled,
 *   otherwise normal operations would trigger false-positive probe
 *   failures, instance pull-out, and restart loops.
 * - Denials emit a structured Winston `warn` log with ip, path, method,
 *   user-agent, limit, windowMs and timestamp for the security audit
 *   trail (AAP §0.10.4). Successful (allowed) requests are logged
 *   independently by morgan upstream — no duplicate logging here.
 *
 * Operational note (PM2 cluster mode):
 * The default in-memory store used by express-rate-limit is process-local.
 * In PM2 cluster mode (see `ecosystem.config.js`, `instances: 'max'`) each
 * worker enforces its own budget independently; the effective global
 * budget is `maxRequests × worker_count`. Deployments requiring strict
 * cross-worker / global limits should configure a shared store
 * (e.g., the Redis adapter for express-rate-limit). This trade-off is
 * documented in README per the AAP folder directive.
 *
 * Pipeline placement rationale (Tech Spec §6.4.10.1):
 * Stage 3 (between CORS Stage 2 and Compression Stage 4) ensures that
 * (a) rate-limit denials are returned BEFORE compression overhead is
 * incurred (429 JSON bodies are tiny and not worth compressing), and
 * (b) authentication-style rejections happen before resource-intensive
 * work in downstream stages.
 *
 * Security rationale:
 * Mitigates OWASP A04:2021 (Insecure Design) — denial-of-service,
 * brute-force, and scraping vectors — by capping requests per IP per
 * sliding window. Complements the hardened security headers and CORS
 * allow-list applied in earlier pipeline stages.
 *
 * @module middleware/rateLimiter
 * @requires express-rate-limit
 * @requires ../utils/logger
 *
 * @example
 * // In src/app.js:
 * const { createRateLimiter } = require('./middleware');
 * const config = require('./config');
 * app.use(createRateLimiter(config));
 */

'use strict';

const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');

/**
 * Default sliding-window duration in milliseconds (15 minutes).
 *
 * Used when `config.rateLimit.windowMs` is unset, missing, or fails the
 * `Number.isFinite` guard (e.g., NaN from a bad parseInt of a non-numeric
 * env var, or Infinity from an arithmetic bug). The 15-minute window is
 * the OWASP API Security Top 10 baseline.
 *
 * @constant
 * @type {number}
 */
const DEFAULT_WINDOW_MS = 900000;

/**
 * Default maximum requests per IP per window.
 *
 * Used when `config.rateLimit.maxRequests` is unset, missing, or fails the
 * `Number.isFinite` guard. The 100-request ceiling is the OWASP API
 * Security Top 10 sensible baseline for general HTTP API surfaces.
 *
 * @constant
 * @type {number}
 */
const DEFAULT_MAX_REQUESTS = 100;

/**
 * Factory function that builds an in-memory rate-limit middleware from the
 * project's frozen config object.
 *
 * The factory is defensive: it tolerates a missing or partial `config`
 * argument and uses safe module-level defaults
 * (`DEFAULT_WINDOW_MS = 900000`, `DEFAULT_MAX_REQUESTS = 100`). It does
 * NOT mutate the supplied config object, preserving the `Object.freeze()`
 * invariant from `src/config/index.js`.
 *
 * `Number.isFinite()` is used rather than `typeof === 'number'` so that
 * NaN values (e.g., from `parseInt('abc', 10)`) and `Infinity` are
 * rejected and fall through to the safe defaults.
 *
 * @param {Object} [config] - Frozen config object from src/config/index.js
 * @param {Object} [config.rateLimit] - Rate-limit sub-config namespace
 * @param {number} [config.rateLimit.windowMs=900000] - Window duration in ms
 * @param {number} [config.rateLimit.maxRequests=100] - Max requests per IP
 * @returns {Function} Configured express-rate-limit middleware — an
 *     Express request handler with signature `(req, res, next) => void`.
 *
 * @example
 * // Default invocation (no config) — 100 requests per 15-minute window
 * app.use(createRateLimiter());
 *
 * @example
 * // Full invocation with the project config singleton
 * const config = require('../config');
 * app.use(createRateLimiter(config));
 *
 * @example
 * // Invocation with an inline mock config (useful for tests)
 * app.use(createRateLimiter({
 *   rateLimit: { windowMs: 60000, maxRequests: 5 }
 * }));
 */
const createRateLimiter = (config) => {
  // ---------------------------------------------------------------------------
  // Defensive config resolution
  // ---------------------------------------------------------------------------
  // Resolve config values with safe defaults. Use Number.isFinite to guard
  // against non-numeric values that might survive an upstream config bug
  // (NaN from parseInt('abc',10), Infinity from a division-by-zero, etc.).
  // The factory never writes back to `config` — this preserves the frozen
  // configuration object exported by src/config/index.js.

  const windowMs =
    config && config.rateLimit && Number.isFinite(config.rateLimit.windowMs)
      ? config.rateLimit.windowMs
      : DEFAULT_WINDOW_MS;

  const maxRequests =
    config && config.rateLimit && Number.isFinite(config.rateLimit.maxRequests)
      ? config.rateLimit.maxRequests
      : DEFAULT_MAX_REQUESTS;

  return rateLimit({
    /**
     * Sliding-window duration in milliseconds. The library uses a memory
     * store keyed by IP. Each window starts independently for each IP on
     * its first request after the previous window closed.
     */
    windowMs,

    /**
     * Maximum requests permitted per IP per window. The 101st request from
     * an IP within a window (when max=100) triggers the rate-limit handler
     * defined below.
     */
    max: maxRequests,

    /**
     * Standard headers emission (IETF draft-7).
     *
     * Emits the current IETF draft-7 `RateLimit-*` headers on every
     * response within the window:
     *   - RateLimit          (combined: quota, remaining, reset)
     *   - RateLimit-Policy   (window/policy descriptor)
     *   - RateLimit-Remaining
     *   - RateLimit-Reset    (seconds until window resets)
     *
     * The literal value `'draft-7'` is REQUIRED here — passing `true`
     * would select the older draft-5 header set (express-rate-limit v7+
     * behavior).
     */
    standardHeaders: 'draft-7',

    /**
     * Legacy headers DISABLED.
     *
     * Suppresses the deprecated `X-RateLimit-Limit`, `X-RateLimit-Remaining`,
     * and `X-RateLimit-Reset` headers. Modern clients should consume the
     * standard `RateLimit-*` headers emitted above.
     */
    legacyHeaders: false,

    /**
     * Skip predicate — returns `true` for requests that should NOT count
     * toward the rate limit and should always be permitted.
     *
     * Health endpoints are exempted because they are consumed by load
     * balancers (typically polling every 1–2 seconds), Kubernetes
     * liveness/readiness probes, and PM2 `wait_ready` — all from a small
     * set of source IPs. Throttling these would cause operational
     * outages: failed probes → instance pull-out → restart loops.
     * See AAP §0.1.2 "Health Endpoints Remain Unauthenticated and
     * Rate-Limit-Exempt".
     *
     * IMPORTANT: Exact-equality match — NOT `req.path.startsWith('/health')`
     * — to prevent unintentional over-exemption of any future
     * `/health-detail`, `/health/admin`, etc. routes.
     *
     * @param {express.Request} req
     * @returns {boolean} `true` to exempt the request, `false` to count it
     */
    skip: (req) => {
      return req.path === '/health' || req.path === '/health/ready';
    },

    /**
     * Custom handler invoked when the limit is exceeded for an IP within
     * the current window. Replaces express-rate-limit's default plain-text
     * 429 response with:
     *   1. A structured Winston `warn` audit-trail log entry (AAP §0.10.4).
     *   2. A JSON response envelope matching errorHandler.js's
     *      `{ status, message, ... }` shape, so client code can use a
     *      single deserializer for all 4xx/5xx responses.
     *
     * The `Retry-After` value is approximated as the full window length
     * (`Math.ceil(windowMs / 1000)`) rather than the exact time-until-reset.
     * This is the standard conservative pattern for sliding-window stores
     * (RFC 6585 / RFC 7231 require integer seconds, and the precise
     * time-until-reset would leak rate-limit window state to attackers).
     *
     * @param {express.Request} req - Express request object
     * @param {express.Response} res - Express response object
     * @param {express.NextFunction} next - Unused but part of Express's
     *     middleware contract for handler signatures.
     * @param {Object} options - The fully-resolved rate-limit options object
     *     as produced by express-rate-limit. Contains `max`, `windowMs`,
     *     `statusCode`, etc.
     * @returns {void}
     */
    // eslint-disable-next-line no-unused-vars
    handler: (req, res, next, options) => {
      // RFC 6585 / RFC 7231 Retry-After is typically in seconds.
      // Round up so a partial-second remainder is conservatively reported
      // as the next whole second (never under-reports).
      const retryAfterSeconds = Math.ceil(windowMs / 1000);

      // Audit-trail log entry. Records the full request context so SOC
      // analysts can reconstruct rate-limit denials during incident
      // response. Fields match the shape used by errorHandler.js for
      // log-search consistency.
      logger.warn('Rate limit exceeded', {
        ip: req.ip,
        path: req.path,
        method: req.method,
        userAgent: req.get('User-Agent'),
        limit: options.max,
        windowMs: options.windowMs,
        timestamp: new Date().toISOString()
      });

      // Send the structured 429 envelope.
      // `options.statusCode || 429` is a defensive fallback in case some
      // future configuration overrides the status code — the JSON envelope
      // always reports the canonical 429 in its `status` field for
      // client-side determinism.
      res.status(options.statusCode || 429).json({
        status: 429,
        message: 'Too Many Requests',
        retryAfterSeconds
      });
    }
  });
};

/**
 * Default export — the `createRateLimiter` factory function.
 *
 * Consumed via the middleware barrel:
 *   `const { createRateLimiter } = require('./middleware');`
 *
 * @type {Function}
 */
module.exports = createRateLimiter;

/**
 * Hardened Security Headers Middleware (OWASP-aligned Helmet)
 *
 * Factory that returns a configured `helmet()` middleware implementing the
 * OWASP Secure Headers Project recommendations. Replaces the unconfigured
 * `helmet()` call in src/app.js with explicit directives:
 *
 * - Content-Security-Policy (CSP) — explicit `default-src 'self'` plus
 *   granular directives for fonts, images, scripts, styles, forms, frames,
 *   and objects. Optional `report-uri` when CSP_REPORT_URI env var is set.
 * - Strict-Transport-Security (HSTS) — 2-year max-age, includeSubDomains,
 *   preload (eligible for browser preload lists).
 * - Cross-Origin-Opener-Policy: same-origin
 * - Cross-Origin-Resource-Policy: same-origin
 * - Cross-Origin-Embedder-Policy: DISABLED (false) — preserves the
 *   static text/plain "Hello, World!\n" response for legacy clients.
 * - Referrer-Policy: strict-origin-when-cross-origin
 * - X-Frame-Options: DENY (frameguard)
 * - X-Content-Type-Options: nosniff (helmet default; preserved)
 * - Permitted-Cross-Domain-Policies: none
 *
 * Configuration source:
 * - `config.security.cspReportUri` (string, optional) — when non-empty,
 *   appended to CSP as `report-uri` directive.
 * - `config.isProduction` (boolean) — when true, CSP adds the
 *   `upgrade-insecure-requests` directive. In development this directive
 *   is omitted so local HTTP testing continues to work.
 *
 * Security rationale:
 * - Eliminates OWASP A05:2021 (Security Misconfiguration) by replacing
 *   Helmet's permissive defaults with an explicit, hardened configuration.
 * - Supports defense-in-depth even when the application is fronted by an
 *   upstream TLS terminator (Tech Spec §6.4.4.3).
 * - Backward compatible: does not alter response body, status code, or
 *   content-type for any existing endpoint (Tech Spec F-001 invariant).
 *
 * @module middleware/securityHeaders
 * @requires helmet
 *
 * @example
 * // In src/app.js:
 * const { createSecurityHeaders } = require('./middleware');
 * const config = require('./config');
 * app.use(createSecurityHeaders(config));
 */

'use strict';

const helmet = require('helmet');

/**
 * Factory function that builds an OWASP-hardened Helmet middleware
 * configured from the project's frozen config object.
 *
 * The factory is defensive: it tolerates a missing or partial `config`
 * argument and uses safe defaults (`isProduction = false`,
 * `cspReportUri = ''`). It does NOT mutate the supplied config object,
 * preserving the `Object.freeze()` invariant from `src/config/index.js`.
 *
 * Headers emitted by the returned middleware on every response:
 *   - Content-Security-Policy
 *   - Strict-Transport-Security
 *   - Cross-Origin-Opener-Policy
 *   - Cross-Origin-Resource-Policy
 *   - Referrer-Policy
 *   - X-Frame-Options
 *   - X-Permitted-Cross-Domain-Policies
 *   - X-Content-Type-Options          (helmet default; preserved)
 *   - X-DNS-Prefetch-Control          (helmet default; preserved)
 *   - X-Download-Options              (helmet default; preserved)
 *   - Origin-Agent-Cluster            (helmet default; preserved)
 *   - X-XSS-Protection: 0             (helmet default; preserved)
 *
 * Cross-Origin-Embedder-Policy is intentionally NOT emitted (see
 * inline rationale below at `crossOriginEmbedderPolicy: false`).
 *
 * @param {Object} [config] - Frozen config object from src/config/index.js.
 *     Optional — when omitted, safe defaults are used and a valid Helmet
 *     middleware is still returned.
 * @param {boolean} [config.isProduction] - Production flag; controls whether
 *     the `upgrade-insecure-requests` CSP directive is emitted. Truthy
 *     production triggers the directive; falsy (or missing) omits it so
 *     local HTTP development workflows are not disrupted.
 * @param {Object} [config.security] - Security-related sub-config namespace.
 * @param {string} [config.security.cspReportUri] - Optional URL for the
 *     CSP `report-uri` directive. When present and non-empty (after
 *     trimming), browsers POST CSP violation reports here. Empty/whitespace
 *     values are ignored to avoid emitting an invalid empty directive.
 * @returns {Function} Configured Helmet middleware (Express request handler
 *     with signature `(req, res, next) => void`).
 *
 * @example
 * // Default invocation (no config) — safe defaults
 * app.use(createSecurityHeaders());
 *
 * @example
 * // Invocation with the project config singleton
 * const config = require('../config');
 * app.use(createSecurityHeaders(config));
 *
 * @example
 * // Invocation with an inline mock config (useful for tests)
 * app.use(createSecurityHeaders({
 *   isProduction: true,
 *   security: { cspReportUri: 'https://csp.example.com/report' }
 * }));
 */
const createSecurityHeaders = (config) => {
  // ---------------------------------------------------------------------------
  // Defensive config resolution
  // ---------------------------------------------------------------------------
  // Read each config value through a guard chain so missing keys do not throw.
  // The factory never writes back to `config` — this preserves the frozen
  // configuration object exported by src/config/index.js.

  const isProduction = Boolean(config && config.isProduction);

  const cspReportUri =
    config &&
    config.security &&
    typeof config.security.cspReportUri === 'string'
      ? config.security.cspReportUri.trim()
      : '';

  // ---------------------------------------------------------------------------
  // Content-Security-Policy directive set
  // ---------------------------------------------------------------------------
  // Each directive value is an array of source expressions; helmet serializes
  // them to the CSP header format (e.g., "default-src 'self'; base-uri 'self';
  // font-src 'self' https: data:; ..."). Keyword tokens like 'self', 'none',
  // and 'unsafe-inline' MUST be wrapped in single quotes per the CSP grammar
  // (RFC 7762 / W3C CSP3).
  //
  // Rationale per directive (OWASP Secure Headers Project guidance):
  //   default-src 'self'        — fallback restricts all resource loads to
  //                               same-origin unless a more specific
  //                               directive overrides it.
  //   base-uri 'self'           — prevents <base> tag hijacking that could
  //                               re-target relative URLs.
  //   font-src 'self' https:    — same-origin plus any HTTPS source; `data:`
  //         data:                 allows embedded font fragments.
  //   form-action 'self'        — restricts form submission targets.
  //   frame-ancestors 'self'    — modern CSP replacement for X-Frame-Options;
  //                               kept in sync with frameguard.
  //   img-src 'self' data: https: — permissive images for ergonomics.
  //   object-src 'none'         — blocks legacy <object>/<embed>/<applet>.
  //   script-src 'self'         — blocks inline and remote scripts not from
  //                               same-origin. Inline scripts will fail.
  //   script-src-attr 'none'    — blocks inline event handlers (onclick=).
  //   style-src 'self' https:   — same-origin plus HTTPS; 'unsafe-inline' is
  //         'unsafe-inline'       a deliberate ergonomic concession for any
  //                               future HTML pages. The current text/plain
  //                               response is unaffected.
  const cspDirectives = {
    'default-src': ["'self'"],
    'base-uri': ["'self'"],
    'font-src': ["'self'", 'https:', 'data:'],
    'form-action': ["'self'"],
    'frame-ancestors': ["'self'"],
    'img-src': ["'self'", 'data:', 'https:'],
    'object-src': ["'none'"],
    'script-src': ["'self'"],
    'script-src-attr': ["'none'"],
    'style-src': ["'self'", 'https:', "'unsafe-inline'"]
  };

  // Production-only: instruct compliant browsers to upgrade insecure (http://)
  // sub-resource requests to https:// before fetching. Omitted in development
  // so local HTTP testing (curl http://localhost:3000/) continues to work.
  //
  // Helmet 8.x's default CSP set already includes `upgrade-insecure-requests`
  // when `useDefaults` is left at its default (true) and a directive set is
  // provided. To honor Critical Implementation Rule #6 — "In development with
  // no env overrides, this directive must NOT be emitted" — we explicitly
  // set the directive to `null` in non-production environments, which
  // instructs Helmet to OMIT the directive (Helmet's documented null-removal
  // semantics). In production we set an empty array, which serializes to the
  // bare `upgrade-insecure-requests` token (the directive accepts no values).
  if (isProduction) {
    cspDirectives['upgrade-insecure-requests'] = [];
  } else {
    cspDirectives['upgrade-insecure-requests'] = null;
  }

  // Optional CSP violation reporting endpoint. Only emitted when a non-empty,
  // non-whitespace URI is configured — avoids producing an invalid empty
  // `report-uri` directive (which some browsers reject and which would
  // pollute the CSP header serialization).
  if (cspReportUri.length > 0) {
    cspDirectives['report-uri'] = [cspReportUri];
  }

  // ---------------------------------------------------------------------------
  // Helmet middleware construction
  // ---------------------------------------------------------------------------
  // The option ordering below intentionally mirrors the AAP §0.6.1 row for
  // this file. Helmet 8.x accepts the configuration shape used here and
  // emits the corresponding HTTP response headers on every reply.
  return helmet({
    /**
     * Content-Security-Policy
     *
     * Locks down resource loading to same-origin by default. The static
     * "Hello, World!\n" response is `text/plain`, so script execution
     * contexts are not engaged for the current API surface; CSP provides
     * defense-in-depth for any future HTML or rich-content endpoints
     * added to the service.
     */
    contentSecurityPolicy: {
      directives: cspDirectives
    },

    /**
     * Strict-Transport-Security (HSTS)
     *
     * Tells compliant browsers to access this origin only over HTTPS for the
     * next 63,072,000 seconds (2 years). `includeSubDomains` propagates the
     * policy across all subdomains. `preload` makes this origin eligible for
     * inclusion in the browser HSTS preload list at hstspreload.org, which
     * removes the trust-on-first-use window on first contact.
     *
     * Even when TLS termination is delegated upstream (Tech Spec §6.4.4.3),
     * emitting HSTS at the application layer guarantees browsers honor the
     * directive on every response that reaches them — including responses
     * served via misconfigured proxies that strip upstream HSTS headers.
     */
    hsts: {
      maxAge: 63072000,
      includeSubDomains: true,
      preload: true
    },

    /**
     * Cross-Origin-Opener-Policy
     *
     * `same-origin` isolates the browsing context group from cross-origin
     * windows opened via window.open() or anchored via target="_blank".
     * Mitigates Spectre-class side-channel attacks and prevents
     * cross-origin window.opener handle exposure.
     */
    crossOriginOpenerPolicy: { policy: 'same-origin' },

    /**
     * Cross-Origin-Resource-Policy
     *
     * `same-origin` blocks cross-origin `<img>`, `<script>`, `<link>`, and
     * fetch() loads of this resource. Tightens cross-origin data exposure
     * beyond what CORS alone provides.
     */
    crossOriginResourcePolicy: { policy: 'same-origin' },

    /**
     * Cross-Origin-Embedder-Policy
     *
     * DELIBERATELY DISABLED for this application (per AAP §0.6.1 / folder
     * directive). Enabling COEP (`require-corp`) would require every
     * sub-resource to opt in via CORP headers or be served with explicit
     * cross-origin negotiation. The static "Hello, World!\n" response has
     * no sub-resources, so COEP provides no additional protection here
     * but would risk breaking legacy clients that load the plain-text
     * response without the corresponding negotiated headers.
     *
     * Future endpoints that load cross-origin sub-resources requiring
     * SharedArrayBuffer-isolated contexts should revisit this decision
     * and enable COEP at that point.
     */
    crossOriginEmbedderPolicy: false,

    /**
     * Referrer-Policy
     *
     * `strict-origin-when-cross-origin` sends the full referrer URL on
     * same-origin requests, only the origin on cross-origin HTTPS requests,
     * and nothing on cross-origin HTTP requests. OWASP-recommended default
     * that balances analytics utility with information-leak protection.
     */
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },

    /**
     * X-Frame-Options
     *
     * `DENY` prevents the response from being rendered in any `<frame>`,
     * `<iframe>`, `<embed>`, or `<object>` element regardless of origin.
     * Mitigates clickjacking. Modern browsers prefer the CSP
     * `frame-ancestors` directive (also configured above), but this header
     * is retained for compatibility with older user agents.
     */
    frameguard: { action: 'deny' },

    /**
     * X-Permitted-Cross-Domain-Policies
     *
     * `none` denies legacy Adobe Flash and Acrobat cross-domain policy
     * loaders from treating this origin as policy-bearing. Belt-and-braces
     * even though Flash is end-of-life — some enterprise environments still
     * process these policies.
     */
    permittedCrossDomainPolicies: { permittedPolicies: 'none' }

    // The following Helmet defaults are intentionally preserved (not
    // overridden) — they emit useful headers with no negative side effects:
    //   - xContentTypeOptions:  "X-Content-Type-Options: nosniff"
    //   - xDnsPrefetchControl:  "X-DNS-Prefetch-Control: off"
    //   - xDownloadOptions:     "X-Download-Options: noopen"
    //   - originAgentCluster:   "Origin-Agent-Cluster: ?1"
    //   - xXssProtection:       "X-XSS-Protection: 0" (modern browsers
    //                           ignore the legacy XSS filter; the `0`
    //                           value asks them not to enable buggy
    //                           legacy filters either)
  });
};

/**
 * Export the security headers middleware factory as the module default.
 *
 * Consumed by:
 *   - src/app.js              — at Stage 1 of the middleware pipeline.
 *   - src/middleware/index.js — re-exported from the barrel module.
 */
module.exports = createSecurityHeaders;

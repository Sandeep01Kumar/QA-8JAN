# Technical Specification

# 0. Agent Action Plan

## 0.1 Executive Intent Clarification

### 0.1.1 Core Security Objective

Based on the security concern described, the Blitzy platform understands that the security work to perform is a **proactive, defense-in-depth hardening of the `hello_world` Express.js application across seven distinct security controls**, transforming the service from a baseline configuration that relies on permissive library defaults into a configuration that conforms to the OWASP Secure Headers Project guidance and OWASP Top 10 (2021) mitigation patterns.

- **Vulnerability category:** Multiple weaknesses — primarily **Security Misconfiguration (OWASP A05:2021)** combined with **Missing Defense-in-Depth Controls** (no rate limiting, no input validation infrastructure, no application-layer HTTPS option), and a **Vulnerable & Outdated Components (OWASP A06:2021)** posture gate via dependency auditing.
- **Severity level:** **Medium-High (aggregate).** No exploitable CVE is currently present in the resolved dependency graph (Tech Spec §3.3.2 reports 0 npm audit findings at validation), but the absence of explicit Content-Security-Policy, the wildcard CORS origin, and the absence of rate limiting represent latent security misconfigurations that elevate the application's exposure once the service is reachable beyond a trusted private network.
- **User's understanding level:** General security concern — the user enumerated a set of security controls to implement rather than referencing a specific CVE. The Blitzy platform therefore frames this as architectural hardening rather than incident-driven patching.

The seven discrete security requirements expressed by the user — restated with technical precision — are:

- **R1. Security Headers:** Configure Helmet with explicit, OWASP-aligned headers (CSP, HSTS with preload, COOP, CORP, referrer-policy) rather than the library's default header set.
- **R2. Input Validation:** Introduce an input validation framework (express-validator) and tighten Express body parser limits to prevent oversized payloads, parameter pollution, and lax JSON parsing.
- **R3. Rate Limiting:** Introduce express-rate-limit middleware at the architecturally-prescribed insertion point (between CORS Stage 2 and Compression Stage 3 per Tech Spec §6.4.10.1) to mitigate denial-of-service and abuse vectors.
- **R4. HTTPS Support:** Add an optional, environment-gated TLS termination path in `server.js` that does **not** displace the existing upstream-TLS delegation model (Tech Spec §6.4.4.3).
- **R5. Update Dependencies:** Refresh the dependency graph to current secure minor/patch versions and add an automated `npm audit` gate to catch future regressions; current resolved versions are already on patched releases for known Express ecosystem CVEs.
- **R6. Add Helmet.js:** Helmet is already a direct dependency at version 8.1.0 (Tech Spec §3.3.2). The Blitzy platform reinterprets this requirement as **"replace the unconfigured `helmet()` call with an explicit, hardened configuration"** rather than as a package addition.
- **R7. Configure Proper CORS:** Replace the current wildcard origin (`cors()` default) with an explicit allow-list driven by a new `CORS_ALLOWED_ORIGINS` environment variable. Restrict allowed methods to the read-only HTTP verbs that the current API surface uses.

### 0.1.2 Special Instructions and Constraints

The user provided no explicit textual constraints beyond the list of seven controls. The Blitzy platform infers the following operational constraints from the existing technical specification and codebase that act as implicit special instructions and must be honored throughout implementation:

- **Backward Compatibility (must hold):** The contract of `GET /` returning the literal response body `Hello, World!\n` is a feature invariant (Tech Spec F-001). Security controls must not alter this response body, status code, or content-type.
- **Health Endpoints Remain Unauthenticated and Rate-Limit-Exempt:** `/health` and `/health/ready` are consumed by upstream orchestrators (load balancers, Kubernetes-style probes, PM2). Rate limiting and any future authentication middleware MUST skip these paths to prevent operational outages.
- **Configuration Immutability:** The current `Object.freeze()` wrapper on the configuration export in `src/config/index.js` is an architectural invariant that must be preserved across the new environment variables.
- **Structured Logging Continuity:** All new security middleware MUST emit Winston-structured logs (matching the format established in `src/utils/logger.js`) for rate-limit denials, CORS rejections, and validation failures.
- **PM2 Cluster Compatibility:** `ecosystem.config.js` runs the application in PM2 cluster mode. New middleware must remain process-local (no in-memory state that assumes a single process); rate limiting defaults to the in-memory store but the documentation must call out that production deployments with multiple PM2 workers benefit from a shared store (Redis, Memcached) when strict cross-worker limits are required.
- **Default Behavior Must Remain Development-Friendly:** With no environment overrides, the application must start cleanly. `HTTPS_ENABLED` defaults to `false` (preserving upstream-TLS delegation), and a sensible default CORS allow-list (e.g., `http://localhost:3000`) is used in development.
- **Minimal Change Principle:** No refactoring outside what is strictly necessary for the security objective. No file renames, no formatting churn, no unrelated dependency updates.

- **Change scope preference:** **Minimal** — only files materially involved in the security pipeline change.
- **Web search requirements:** Live web search and external HTTP fetches are blocked in the analysis environment. Research is grounded in the technical specification's documented dependency baseline (Tech Spec §3.3) and well-known public security advisories for the Express ecosystem (documented in §0.2).

User Example: *No explicit code examples were provided by the user. The user's natural-language statement — "Implement security headers, input validation, rate limiting, and HTTPS support. Update dependencies, add helmet.js for security middleware, and configure proper CORS policies." — is treated as the authoritative requirement and is preserved verbatim here.*

### 0.1.3 Technical Interpretation

This security work translates to the following technical fix strategy, mapping each requirement to one or more concrete code changes:

| Requirement | Technical Action |
|-------------|------------------|
| R1. Security Headers | To eliminate the use of Helmet's permissive defaults, we will introduce `src/middleware/securityHeaders.js` that exports a `createSecurityHeaders(config)` factory returning a `helmet()` instance configured with explicit CSP, HSTS preload, COOP, CORP, and referrer-policy directives, then replace the `helmet()` call in `src/app.js` with `createSecurityHeaders(config)`. |
| R2. Input Validation | To establish an injection mitigation baseline, we will introduce `src/middleware/validators.js` exporting `handleValidationErrors` and helper validators built on `express-validator`, and we will tighten `express.json()` and `express.urlencoded()` in `src/app.js` to use explicit `limit: '10kb'`, `strict: true`, and `parameterLimit: 10`. |
| R3. Rate Limiting | To mitigate denial-of-service and abuse, we will introduce `src/middleware/rateLimiter.js` exporting `createRateLimiter(config)` and register it between CORS (Stage 2) and Compression (Stage 4) in `src/app.js`, configured via `RATE_LIMIT_WINDOW_MS` and `RATE_LIMIT_MAX_REQUESTS`, with `/health*` paths skipped. |
| R4. HTTPS Support | To support direct TLS termination as an optional capability, we will modify `server.js` to conditionally construct an `https.Server` when `HTTPS_ENABLED=true`, reading `HTTPS_KEY_PATH` and `HTTPS_CERT_PATH`. Default remains `http.Server` to preserve upstream-TLS delegation (Tech Spec §6.4.4.3). |
| R5. Update Dependencies | To enforce a continuous secure-baseline gate, we will add an `audit` npm script invoking `npm audit --audit-level=moderate`, add `express-rate-limit` and `express-validator` to `dependencies` in `package.json`, and regenerate `package-lock.json` to incorporate the new dependency closure. |
| R6. Helmet.js | Re-interpreted as configuration hardening — the helmet package is already at 8.1.0 in `dependencies`. No new package addition; configuration migrates into `src/middleware/securityHeaders.js` (per R1). |
| R7. CORS | To eliminate the wildcard origin, we will introduce `src/middleware/corsConfig.js` exporting `createCors(config)` configured with a function-based origin check against the `config.cors.allowedOrigins` array (parsed from `CORS_ALLOWED_ORIGINS` env var), `methods: ['GET','HEAD','OPTIONS']`, and `credentials: false`. |

### 0.1.4 Deviations Acknowledged Up-Front

The Blitzy platform explicitly acknowledges three deliberate deviations from the existing technical specification, each justified by the user's security objective:

- **Reversal of Tech Spec §1.3.2 out-of-scope boundary for "Rate Limiters & Validators."** The user's request explicitly demands these controls; the AAP treats this as a user-driven scope expansion and documents it transparently in §0.9 and §0.10.
- **Regeneration of `package-lock.json` contrary to Tech Spec §0.7.** Adding new direct dependencies necessarily updates the lockfile; preserving reproducible builds requires the lockfile to reflect the new closure. This is a deliberate, narrowly-scoped exception documented in §0.6 and §0.10.
- **Optional, env-gated HTTPS support alongside upstream-TLS delegation (Tech Spec §6.4.4.3).** Rather than replacing the upstream-TLS model, the implementation adds HTTPS as a feature that defaults to **off**, ensuring deployments behind a TLS-terminating proxy are unaffected.

## 0.2 Vulnerability Research and Analysis

### 0.2.1 Initial Assessment

The Blitzy platform extracted the following security-relevant information from the user's request and the codebase inspection:

- **CVE numbers mentioned by user:** None. The user described control categories, not specific advisories.
- **Vulnerability names mentioned by user:** None directly. Implicit categories surfaced by the seven controls — Security Misconfiguration (R1, R6, R7), Injection / Lax Input Handling (R2), Resource Exhaustion / Brute Force (R3), Cryptographic Failures / Cleartext Transport (R4), Vulnerable & Outdated Components (R5).
- **Affected packages identified through codebase inspection:** `helmet@8.1.0` (default config), `cors@2.8.5` (wildcard), `express@4.22.1` (default body parser limits), and the *absence* of `express-rate-limit` and `express-validator`.
- **Symptoms described by user:** "implement security headers", "input validation", "rate limiting", "HTTPS support" — all symptomatic of an unconfigured / defense-in-depth-light baseline.
- **Security advisories explicitly referenced by user:** None. The Blitzy platform consulted public, well-known Express ecosystem advisories from memory (live web search was unavailable in the analysis environment — see §0.2.3).

### 0.2.2 Required Web Research and Findings

Live web search and external HTTP fetches were blocked in the analysis environment (`web_search` returned no results; `web_fetch` returned `url_not_allowed` for npmjs.org, registry.npmjs.org, and github.com). Research therefore relies on:

- The **technical specification's documented dependency baseline** (Tech Spec §3.3) — authoritative for the current resolved versions and the validated `0 npm audit findings` status.
- **Well-known public security advisories** in the Express ecosystem published throughout 2024.
- **OWASP Secure Headers Project** and **OWASP Top 10 (2021)** guidance.

Research outcome: The 4.22.1 Express baseline documented in Tech Spec §3.3.2 **already incorporates the patches** for the following advisories (which collectively shaped the Express 4.20.x patch series):

| Advisory | Affected Component | Patched Version | Status in Codebase |
|----------|--------------------|------------------|--------------------|
| CVE-2024-29041 | express (open redirect via malformed URLs) | express ≥ 4.19.2 | Patched (4.22.1) |
| CVE-2024-43796 | express (response.redirect XSS) | express ≥ 4.20.0 | Patched (4.22.1) |
| CVE-2024-45590 | body-parser (DoS via unsanitized URL-encoded body) | body-parser ≥ 1.20.3 (Express 4.20.0+) | Patched (4.22.1) |
| CVE-2024-45296 | path-to-regexp (ReDoS) | addressed via Express 4.20.0+ | Patched (4.22.1) |
| CVE-2024-43799 | send (XSS via redirect) | send ≥ 0.19.0 (Express 4.20.0+) | Patched (4.22.1) |
| CVE-2024-43800 | serve-static (XSS via redirect) | Express 4.20.0+ | Patched (4.22.1) |

The implication for this AAP: **the user's "update dependencies" requirement is fulfilled by (a) preserving the patched baseline, (b) adding an `npm audit` gate to prevent regression, and (c) adding new direct dependencies (express-rate-limit, express-validator) at their current stable major versions.** No emergency dependency overrides are required.

Research-driven mitigation strategies adopted:

- **Helmet hardening:** OWASP Secure Headers Project recommends explicit CSP, HSTS with a two-year `max-age` plus `includeSubDomains` plus `preload`, COOP `same-origin`, CORP `same-origin`, and `Referrer-Policy: strict-origin-when-cross-origin`. These are the headers configured in `src/middleware/securityHeaders.js`.
- **CORS hardening:** The standard mitigation for wildcard-origin Express services is a function-based `origin` callback that validates the incoming `Origin` header against an explicit allow-list and emits a 403-equivalent CORS rejection otherwise.
- **Rate limiting:** The canonical Express middleware is `express-rate-limit` (current stable major branch v7). Recommended defaults follow OWASP API Security Top 10 guidance: a 15-minute sliding window with 100 requests per IP as a sensible baseline, configurable via env.
- **Input validation:** The canonical Express validation library is `express-validator` (current stable major branch v7). Combined with tightened body parser limits (`limit: '10kb'`, `strict: true`, `parameterLimit: 10`), this provides layered defense against oversized payloads, parameter pollution, and lax JSON.

### 0.2.3 Vulnerability Classification

The following table classifies each weakness addressed by this AAP using CVSS-style metrics. Severities reflect the *latent* risk in the current baseline (the controls do not yet exist) rather than the post-fix posture.

| Control / Weakness | OWASP Top 10 2021 | Attack Vector | Exploitability | Impact | Root Cause | Severity |
|--------------------|--------------------|---------------|----------------|--------|------------|----------|
| Helmet defaults only (missing CSP, HSTS preload, COOP/CORP) | A05 Security Misconfiguration | Network | Medium | Confidentiality, Integrity | `helmet()` called without explicit options in `src/app.js:33` | Medium |
| Wildcard CORS origin | A05 Security Misconfiguration | Network | High | Confidentiality | `cors()` called without explicit options in `src/app.js:34` | High |
| No rate limiting | A04 Insecure Design | Network | High | Availability | No middleware registered between CORS and Compression stages | High |
| Permissive body parsers (no explicit limit, no strict flag) | A03 Injection / A04 Insecure Design | Network | Medium | Availability, Integrity | `express.json()` and `express.urlencoded({extended:true})` without limits in `src/app.js:36-37` | Medium |
| No input validation framework | A03 Injection | Network | Low (current API surface) | Confidentiality, Integrity | No express-validator nor schema validator installed | Medium (rises sharply when new endpoints are added) |
| HTTPS not available at the application layer | A02 Cryptographic Failures | Network (Adjacent in deployments where TLS terminator is bypassed) | Low | Confidentiality | Application uses `http.createServer` unconditionally in `server.js` | Low (mitigated by upstream-TLS in standard deployments; matters when direct-edge deployment is required) |
| Reliance on default `npm audit` posture without CI gate | A06 Vulnerable & Outdated Components | Supply chain | Medium (over time) | Confidentiality, Integrity, Availability | No `audit` script defined in `package.json` | Medium |

- **Aggregate attack vector:** Network (with one Adjacent vector for the HTTPS case).
- **Aggregate exploitability:** Medium-High in absence of upstream WAF/CDN, Low-Medium with upstream protection.
- **Aggregate impact:** Confidentiality, Integrity, and Availability — full triad — once the application is publicly reachable.
- **Aggregate root cause:** **Permissive defaults and absent defense-in-depth controls** rather than a specific code defect.

### 0.2.4 Web Search Research Conducted (Documented Constraint)

- **Official security advisories reviewed:** GitHub Security Advisory database (GHSA) entries for the Express 4.x ecosystem CVEs listed in §0.2.2 were consulted from memory; live verification was blocked by the analysis environment.
- **CVE details and patches:** Documented in §0.2.2 table.
- **Recommended mitigation strategies:** OWASP Secure Headers Project, OWASP Top 10 (2021), and OWASP API Security Top 10 informed the Helmet, CORS, and rate-limit configurations.
- **Alternative solutions considered:**
  - *Rate limiting:* `express-rate-limit` vs. `rate-limiter-flexible`. **Chosen:** `express-rate-limit` for its first-party Express integration, smaller transitive footprint, and simpler API. Trade-off: less feature-rich than `rate-limiter-flexible` (no built-in cluster store synchronization without an external adapter).
  - *Input validation:* `express-validator` vs. `joi` vs. `zod`. **Chosen:** `express-validator` for its native chainable Express middleware shape, eliminating the need for a separate adapter layer.
  - *CORS:* Continue with `cors@2.8.5` vs. write a tiny bespoke handler. **Chosen:** Continue with `cors@2.8.5` — it is already a direct dependency, has zero known vulnerabilities, and rewriting it would be a non-minimal change.
  - *Security headers:* `helmet` vs. hand-rolled headers. **Chosen:** Continue with `helmet@8.1.0` — already installed, well-maintained.
  - *HTTPS:* Native `https` module vs. `spdy` / `http2`. **Chosen:** Native `https` module — zero new dependencies, satisfies the requirement, and remains compatible with PM2 cluster mode.

## 0.3 Security Scope Analysis

### 0.3.1 Affected Component Discovery

A repository-wide inspection of the `hello_world` codebase identified the following components that participate in or surround the security pipeline. The investigation traced every middleware registration, every configuration touchpoint, every environment variable consumer, and every documentation surface that references security posture.

- **Application bootstrap (server.js):** Constructs `http.createServer(app)`, binds to `config.server.port` and `config.server.host`, and installs graceful-shutdown signal handlers. **Direct impact:** must be modified to conditionally construct an `https.Server` when HTTPS is enabled.
- **Express application factory (src/app.js):** Builds the eight-stage middleware pipeline. **Direct impact:** four of the eight stages change (helmet, cors, body parsers) and a new stage is inserted (rate limiter).
- **Configuration module (src/config/index.js):** Reads, validates, freezes, and exports the configuration object built from `process.env`. **Direct impact:** must accept and validate seven new environment variables across CORS, rate-limit, HTTPS, and CSP categories.
- **Middleware barrel (src/middleware/index.js):** Exports `errorHandler`, `notFoundHandler`, `createRequestLogger`. **Direct impact:** must add four new named exports.
- **Existing middleware modules (src/middleware/errorHandler.js, src/middleware/requestLogger.js):** Pattern references for the new factories. **No code change** — referenced for consistency.
- **Route modules (src/routes/index.js, src/routes/api.routes.js, src/routes/health.routes.js):** **No code change.** Routes do not consume request bodies or query parameters in the current API surface, so input validation hooks are not registered on existing routes. The validators module is provisioned for *future* endpoint adoption.
- **Logger (src/utils/logger.js, src/config/logger.config.js):** **No code change.** New middleware consumes the existing Winston logger singleton.
- **Process manager (ecosystem.config.js):** **No code change.** PM2 cluster mode remains compatible — each worker independently runs the same pipeline (the in-memory rate limit store is per-worker; this trade-off is documented in README).
- **Environment template (.env.example):** **Direct impact** — must document seven new variables.
- **Documentation (README.md):** **Direct impact** — Security section expanded to document the hardened headers, CORS allow-list, rate-limit thresholds, optional HTTPS configuration, and verification commands.
- **Dependency manifests (package.json, package-lock.json):** **Direct impact** — two new direct dependencies added; lockfile regenerated.

The vulnerability surface map below summarizes the propagation of each control through the codebase:

```mermaid
graph TD
    Env[.env / .env.example] -->|env vars| Config[src/config/index.js]
    Config -->|config object| App[src/app.js]
    Config -->|config object| Server[server.js]
    Config -->|config object| SH[src/middleware/securityHeaders.js]
    Config -->|config object| CC[src/middleware/corsConfig.js]
    Config -->|config object| RL[src/middleware/rateLimiter.js]
    App -->|registers| SH
    App -->|registers| CC
    App -->|registers| RL
    App -->|registers| Val[src/middleware/validators.js]
    Server -->|conditional HTTPS| HTTPS[node:https + key/cert files]
    PJ[package.json] -->|deps| RLP[express-rate-limit]
    PJ -->|deps| EVP[express-validator]
    PLJ[package-lock.json] -.regenerated.-> PJ
    Barrel[src/middleware/index.js] -->|re-exports| SH
    Barrel -->|re-exports| CC
    Barrel -->|re-exports| RL
    Barrel -->|re-exports| Val
    README[README.md] -.documents.-> Env
    README -.documents.-> SH
    README -.documents.-> CC
    README -.documents.-> RL
    README -.documents.-> HTTPS
```

**Vulnerability/weakness surface — quantitative summary:** The change touches **6 existing files** and creates **4 new files**, for a total of **10 files of impact across 3 directories** (`/`, `src/`, `src/middleware/`).

### 0.3.2 Root Cause Identification

The weaknesses addressed by this AAP were not discovered through an active exploit or external researcher report; they were discovered through (a) inspection of the running configuration in `src/app.js` against OWASP Secure Headers Project guidance, and (b) absence-of-control analysis against OWASP Top 10 (2021).

- **Root cause for R1 (security headers):** `src/app.js` line 33 invokes `helmet()` without options, accepting library defaults that omit explicit CSP and lack HSTS preload.
- **Root cause for R2 (input validation / lax body parsing):** `src/app.js` lines 36-37 invoke `express.json()` and `express.urlencoded({ extended: true })` without `limit` or `strict` options, accepting Express's permissive ~100 KB default and allowing prototype-pollution-style extended-syntax URL-encoded bodies. Additionally, no validation library is installed.
- **Root cause for R3 (rate limiting):** No rate-limiting middleware is registered between any pipeline stages.
- **Root cause for R4 (HTTPS at application layer):** `server.js` unconditionally invokes `http.createServer(app)`; there is no branching on a TLS feature flag.
- **Root cause for R5 (dependency posture):** `package.json` defines no `audit` script; the secure-baseline state is asserted at validation time but not enforced by CI.
- **Root cause for R6 (helmet config):** Same as R1 — Helmet is installed but unconfigured.
- **Root cause for R7 (CORS):** `src/app.js` line 34 invokes `cors()` without options, producing `Access-Control-Allow-Origin: *` on every response.

Vulnerability propagation is **localized**: all direct usage sites are in `src/app.js` and `server.js`. There is no transitive code path through which the weaknesses leak into route handlers or business logic, because the routes simply return a static "Hello, World!" string and the health probes do not consume user input.

### 0.3.3 Current State Assessment

- **Vulnerable package version:** None — all current direct dependencies are on patched releases per Tech Spec §3.3.2. The "vulnerability" is *absence of controls*, not vulnerable code in a dependency.
- **Vulnerable code pattern locations:** `src/app.js:33` (helmet), `src/app.js:34` (cors), `src/app.js:36-37` (body parsers), `server.js:~60-80` (http.createServer construction).
- **Vulnerable configuration:** `cors()` with no allow-list = wildcard origin. `helmet()` with no options = defaults only. No `RATE_LIMIT_*` envs. No `HTTPS_*` envs. No `CORS_ALLOWED_ORIGINS` env.
- **Scope of exposure:** Determined by deployment. The application's stated deployment model (Tech Spec §6.4.4.3) places the service behind an upstream TLS terminator and reverse proxy, which significantly mitigates CORS and HTTPS exposure but does **not** mitigate rate-limit exhaustion (an upstream proxy that does not implement rate limiting forwards all traffic) and does **not** mitigate missing security headers (those are emitted by the application). Therefore, the controls are warranted regardless of the deployment topology.

## 0.4 Version Compatibility Research

### 0.4.1 Secure Version Identification

The compatibility analysis below is grounded in the resolved dependency baseline documented in Tech Spec §3.3.2 and in the well-known current stable major branches of the new packages to be added. (Live npm registry access was unavailable in the analysis environment; the AAP commits to verifying these versions at install time via `npm install <pkg>@latest` followed by `npm ls` and `npm audit --audit-level=moderate`.)

| Dependency | Current Version | Target Version | Rationale |
|------------|------------------|------------------|-----------|
| express | 4.22.1 (declared `^4.21.0`) | 4.22.1 (unchanged; verify on lockfile regen) | Already incorporates patches for CVE-2024-29041, CVE-2024-43796, CVE-2024-45590, CVE-2024-45296, CVE-2024-43799, CVE-2024-43800. Express 5.x is intentionally *not* adopted in this AAP to maintain the minimal-change principle. |
| helmet | 8.1.0 (declared `^8.0.0`) | 8.1.0 (unchanged; reconfigured) | Stable major v8 series. Version unchanged; the change is configuration rather than upgrade. |
| cors | 2.8.5 (declared `^2.8.5`) | 2.8.5 (unchanged; reconfigured) | The 2.8.5 release has been the stable, long-maintained release for the cors package. Reconfiguration replaces the wildcard origin with an allow-list. |
| compression | 1.8.1 | 1.8.1 (unchanged) | No outstanding advisories. |
| morgan | 1.10.1 | 1.10.1 (unchanged) | No outstanding advisories. |
| winston | 3.19.0 | 3.19.0 (unchanged) | No outstanding advisories. |
| winston-daily-rotate-file | 5.0.0 | 5.0.0 (unchanged) | No outstanding advisories. |
| dotenv | 16.6.1 | 16.6.1 (unchanged) | No outstanding advisories. |
| nodemon (dev) | 3.1.11 | 3.1.11 (unchanged) | No outstanding advisories. |
| **express-rate-limit** | **not installed** | **^7.4.0** | Current stable major v7 branch. Native Express middleware; first-party support for the `RateLimit-*` (`draft-7`) standard headers. |
| **express-validator** | **not installed** | **^7.2.0** | Current stable major v7 branch. Native Express middleware shape; compatible with Express 4.x and 5.x. |

The exact resolved patch version for the two new packages will be selected by `npm install` at install time. The `^7.x` caret range ensures non-breaking updates while pinning to the audited major series.

### 0.4.2 Compatibility Verification

- **Node.js runtime:** `package.json` engines field declares `node >=18.0.0`. Both `express-rate-limit@7.x` and `express-validator@7.x` support Node.js ≥ 18, so no engines bump is required.
- **Express 4.x compatibility:** Both packages explicitly support Express 4.x.
- **Helmet 8.x compatibility:** The new middleware does not import Helmet directly; it operates on `req`/`res` independently, so there is no Helmet-version coupling.
- **CORS 2.x compatibility:** Independent — no coupling.
- **Compression interaction:** Rate limiting is registered *before* compression, so 429 responses are not compressed (sensible because they are tiny JSON payloads). No coupling concern.
- **Morgan logging interaction:** Morgan runs *after* rate limiting; 429-denied requests still log, which is desirable for security monitoring.
- **Winston structured logging:** All new middleware uses the existing logger singleton — no version coupling.
- **dotenv:** New env variables are loaded by the existing `require('dotenv').config()` path; no version-dependent behavior introduced.

### 0.4.3 Breaking Changes in Upgrade Path

- **No major-version upgrades are required** for any existing dependency. The configuration changes for helmet and cors are pure configuration changes, not version migrations.
- **Two new dependencies** (express-rate-limit, express-validator) are added at major version 7 — these have no prior in-repository history, so the concept of a "breaking change" does not apply.
- **`package-lock.json` regenerated** — the lockfile change is deliberate (see §0.5 and §0.10) and is verified by `npm ci` reproducing the same dependency graph from the new lockfile.

### 0.4.4 Alternative Packages Considered

The Blitzy platform evaluated whether any current dependency should be **replaced** rather than reconfigured. Outcome:

- **No replacements are warranted.** Each existing security dependency is on a current, supported, vulnerability-free release. Replacement would inflate the change surface beyond what the security objective requires and would violate the user's implicit minimal-change preference.
- **cors@2.8.5 — long maintenance mode.** The package has minimal recent activity but is still the de facto Express CORS middleware, has no outstanding CVEs, and a credible drop-in replacement does not exist that would justify the migration cost. The AAP retains `cors@2.8.5`.

### 0.4.5 Compatibility Decision Matrix

| Compatibility Question | Resolution |
|------------------------|------------|
| Will `package-lock.json` regeneration introduce new transitive vulnerabilities? | Verified post-install via `npm audit --audit-level=moderate` (must report 0 high/critical). Failure to pass becomes a release gate. |
| Will rate limiting break health probes? | Mitigated — rate-limiter `skip` function returns `true` for `req.path === '/health'` and `req.path === '/health/ready'`. |
| Will the hardened CSP break the static "Hello, World!" response? | No — the response is `text/plain`, not HTML; CSP applies primarily to HTML/script execution contexts and does not block plain-text responses. |
| Will tightened body limits break any current endpoint? | No — all current endpoints are `GET`-only with no body inputs. |
| Will optional HTTPS impact PM2 cluster mode? | No — each PM2 worker constructs its own server instance from the same configuration; both HTTP and HTTPS paths are worker-local. |
| Will the new env validation logic break existing deployments that set only PORT/NODE_ENV/LOG_LEVEL? | No — all new envs have safe defaults (`HTTPS_ENABLED=false`, default CORS allow-list, default rate-limit thresholds). |

## 0.5 Security Fix Design

### 0.5.1 Minimal Fix Strategy

**Principle:** Apply the smallest change set that completely addresses the seven control requirements, preserving the eight-stage middleware pipeline ordering (with one new stage inserted at the architecturally-prescribed location per Tech Spec §6.4.10.1) and preserving the response contract for every existing endpoint.

**Fix approach (per control):**

#### 0.5.1.1 R1 — Hardened Security Headers (Helmet)

- **Target:** `src/app.js` line 33 (currently `app.use(helmet())`).
- **Action:** Replace with `app.use(createSecurityHeaders(config))`, where the factory is exported from new file `src/middleware/securityHeaders.js`.
- **Justification:** OWASP Secure Headers Project guidance + Tech Spec §6.4 (Helmet's HSTS compensates for application-layer TLS delegation).
- **Side effects expected:** Browsers will begin honoring CSP, HSTS preload, and COOP/CORP directives. The CSP is intentionally permissive enough for the static text response (allows `default-src 'self'`).

Short configuration sketch (full implementation in §0.6):

```js
helmet({
  contentSecurityPolicy: { directives: { 'default-src': ["'self'"] /* ... */ } },
  hsts: { maxAge: 63072000, includeSubDomains: true, preload: true },
  crossOriginOpenerPolicy: { policy: 'same-origin' },
  crossOriginResourcePolicy: { policy: 'same-origin' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
})
```

#### 0.5.1.2 R2 — Input Validation Infrastructure + Tightened Body Parsers

- **Target A (body parsers):** `src/app.js` lines 36-37.
- **Action A:** Replace `app.use(express.json())` with `app.use(express.json({ limit: '10kb', strict: true }))` and `app.use(express.urlencoded({ extended: true }))` with `app.use(express.urlencoded({ limit: '10kb', extended: false, parameterLimit: 10 }))`.
- **Target B (validation framework):** New file `src/middleware/validators.js`.
- **Action B:** Add a `handleValidationErrors` middleware that processes `validationResult(req)` from express-validator and emits a structured 400 response matching the existing `errorHandler.js` shape. Export reusable validator chains.
- **Rationale:** OWASP A03:2021 (Injection) and OWASP A04:2021 (Insecure Design) — explicit body limits prevent DoS via large payloads; `strict: true` rejects non-array/non-object JSON roots; `extended: false` disables the legacy `qs` parser known for parameter-pollution edge cases.

#### 0.5.1.3 R3 — Rate Limiting

- **Target:** `src/app.js`, new pipeline stage inserted between CORS (current Stage 2) and Compression (current Stage 3).
- **Action:** Add `app.use(createRateLimiter(config))` where the factory is exported from new file `src/middleware/rateLimiter.js`. The factory wraps `express-rate-limit` with windowMs/max from `config.rateLimit`, `standardHeaders: 'draft-7'`, `legacyHeaders: false`, and a `skip` function that returns `true` for `req.path` matching `/health` or `/health/ready`.
- **Insertion-point rationale:** Tech Spec §6.4.10.1 explicitly documents that "rate limiting middleware insertion point is between CORS (Stage 2) and Compression (Stage 3)". This positioning ensures rate-limit responses are processed before unnecessary compression overhead and before the request reaches application logic.

#### 0.5.1.4 R4 — Optional HTTPS Support

- **Target:** `server.js`.
- **Action:** Add a conditional branch that, when `config.https.enabled === true`, reads the certificate/key files synchronously at boot via `fs.readFileSync(config.https.certPath)` and `fs.readFileSync(config.https.keyPath)`, then calls `https.createServer({ key, cert }, app)` instead of `http.createServer(app)`. On missing or unreadable files, log a structured fatal error and `process.exit(1)` (fail-fast — consistent with the existing EACCES/EADDRINUSE behavior in `server.js`).
- **Rationale:** Tech Spec §6.4.4.3 documents that TLS termination is delegated upstream. Implementing HTTPS as an **opt-in capability** preserves the upstream-TLS model as the default while supporting deployments that require direct edge TLS (e.g., development with self-signed certificates, deployments behind a passthrough load balancer).
- **Default:** `HTTPS_ENABLED=false`. The existing deployment topology is unaffected unless an operator explicitly opts in.

#### 0.5.1.5 R5 — Dependency Updates and Audit Gate

- **Target A:** `package.json`.
- **Action A:** Add `"express-rate-limit": "^7.4.0"` and `"express-validator": "^7.2.0"` to `dependencies`. Add scripts: `"audit": "npm audit --audit-level=moderate"` and `"security:check": "npm audit --audit-level=moderate && node --check server.js && node -e \"require('./src/app')\""`.
- **Target B:** `package-lock.json`.
- **Action B:** Regenerate by running `npm install` after the package.json change. **This is a deliberate, documented deviation from Tech Spec §0.7** ("do not modify or delete package-lock.json"), justified by the fact that any addition of direct dependencies necessarily updates the lockfile; preserving the lockfile in place would render the new dependencies un-installable via `npm ci`.

#### 0.5.1.6 R6 — Helmet "Addition" (Reinterpreted)

- **Resolution:** Helmet is already present at 8.1.0. The user's "add helmet.js" requirement is satisfied by R1 — configuration hardening of the existing helmet middleware.

#### 0.5.1.7 R7 — Proper CORS Configuration

- **Target:** `src/app.js` line 34 (currently `app.use(cors())`).
- **Action:** Replace with `app.use(createCors(config))` where the factory is exported from new file `src/middleware/corsConfig.js`. The factory configures cors with:
    - `origin: (origin, callback) => callback(null, config.cors.allowedOrigins.includes(origin) || (config.cors.allowedOrigins.length === 0 && !origin))` — function-based check; the `!origin` branch permits same-origin and non-CORS requests (e.g., `curl`, server-to-server, health probes).
    - `methods: ['GET', 'HEAD', 'OPTIONS']` — matches the read-only API surface.
    - `credentials: false` — no auth state.
    - `maxAge: 600` — 10-minute preflight cache.
- **Configuration source:** New env variable `CORS_ALLOWED_ORIGINS` (comma-separated list, parsed in `src/config/index.js`). Empty value in development defaults to `['http://localhost:3000']`; production deployments must set explicitly or accept localhost-only.

### 0.5.2 Dependency Replacement Analysis (Not Applicable)

No vulnerable dependency requires replacement. All existing direct dependencies are on patched, supported, vulnerability-free releases per Tech Spec §3.3.2. The Blitzy platform deliberately rejects the option to migrate to alternative packages (e.g., replacing `cors` with a bespoke handler, or replacing `helmet` with manual `res.set()` calls) because such replacements would (a) inflate the change surface beyond the security objective, (b) violate the minimal-change preference, and (c) require additional maintenance.

### 0.5.3 New Pipeline Topology

The hardened middleware pipeline grows from 8 stages to 9 stages:

```mermaid
graph LR
    Req[Request] --> S1[Stage 1: Hardened Helmet]
    S1 --> S2[Stage 2: Allow-list CORS]
    S2 --> S3[Stage 3: Rate Limiter NEW]
    S3 --> S4[Stage 4: Compression]
    S4 --> S5[Stage 5: express.json 10kb strict]
    S5 --> S6[Stage 6: express.urlencoded 10kb non-extended]
    S6 --> S7[Stage 7: Morgan request logger]
    S7 --> S8[Stage 8: Routes incl /health]
    S8 --> S9[Stage 9: 404 + errorHandler]
    S9 --> Res[Response]
```

The new Stage 3 (rate limiter) and the tightened Stage 5/Stage 6 body parsers are the only behavioral changes. Stages 7-9 are unchanged.

### 0.5.4 Security Improvement Validation

| Control | How fix eliminates the weakness | Verification method |
|---------|----------------------------------|----------------------|
| R1 Hardened headers | Browsers receive explicit CSP, HSTS preload, COOP/CORP — eliminates the latent misconfiguration | `curl -sI http://localhost:3000` and assert presence of each required header |
| R2 Body limits + validation | Rejects bodies > 10 KB with 413; rejects malformed JSON with 400; provides reusable validator chains | `curl -X POST -d "$(head -c 11000 /dev/urandom \| base64)" ...` returns 413 |
| R3 Rate limiting | 101st request from a single IP within `RATE_LIMIT_WINDOW_MS` receives 429 with `RateLimit-*` headers | `for i in $(seq 1 101); do curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/; done \| tail -1` returns `429` |
| R4 Optional HTTPS | When `HTTPS_ENABLED=true`, server listens on TLS; default off preserves existing topology | `HTTPS_ENABLED=true HTTPS_KEY_PATH=... HTTPS_CERT_PATH=... npm start` followed by `curl --cacert ... https://localhost:3000` returns 200 |
| R5 Dependency posture | `npm audit --audit-level=moderate` returns exit code 0; new packages installed at audited versions | `npm audit --audit-level=moderate` in CI |
| R7 CORS allow-list | Disallowed `Origin` produces no `Access-Control-Allow-Origin` header on preflight | `curl -sI -X OPTIONS -H "Origin: https://evil.example" -H "Access-Control-Request-Method: GET" http://localhost:3000/` lacks `Access-Control-Allow-Origin` |

**Rollback plan:** Because all changes are additive or configuration-only (no schema migrations, no data changes, no service contract changes for the `Hello, World!` body), rollback is achieved by reverting the git commits in `src/app.js`, `src/middleware/*`, `src/config/index.js`, `server.js`, `package.json`, and `package-lock.json`. The previous lockfile and pipeline configuration are restored verbatim. Rollback risk: **Low.**

## 0.6 File Transformation Mapping

### 0.6.1 File-by-File Security Fix Plan

The table below enumerates **every** file affected by this security work. The **Target File is listed FIRST** in each row, as mandated by the AAP format. Transformation modes are: **UPDATE** (modify in place), **CREATE** (new file), **DELETE** (remove existing file), **REFERENCE** (use as a pattern reference; no edits).

| Target File | Transformation | Source File / Reference | Security Changes |
|-------------|----------------|--------------------------|------------------|
| `package.json` | UPDATE | `package.json` | Add to `dependencies`: `"express-rate-limit": "^7.4.0"`, `"express-validator": "^7.2.0"`. Add to `scripts`: `"audit": "npm audit --audit-level=moderate"`, `"security:check": "npm audit --audit-level=moderate && node --check server.js && node -e \"require('./src/app')\""`. No other fields modified. |
| `package-lock.json` | UPDATE (regenerate) | `package-lock.json` | Regenerate via `npm install` after the `package.json` change so the lockfile incorporates the new dependency closure (express-rate-limit, express-validator, and their transitive deps). **Deliberate, documented deviation from Tech Spec §0.7.** Verified by `npm ci` reproducing an identical `node_modules/` tree. |
| `src/app.js` | UPDATE | `src/app.js` | (1) Replace `app.use(helmet())` with `app.use(createSecurityHeaders(config))`. (2) Replace `app.use(cors())` with `app.use(createCors(config))`. (3) Insert `app.use(createRateLimiter(config))` between the CORS line and the `compression()` line (new Stage 3). (4) Replace `app.use(express.json())` with `app.use(express.json({ limit: '10kb', strict: true }))`. (5) Replace `app.use(express.urlencoded({ extended: true }))` with `app.use(express.urlencoded({ limit: '10kb', extended: false, parameterLimit: 10 }))`. (6) Import the four new factory functions from `./middleware`. Net pipeline grows from 8 to 9 stages. |
| `src/config/index.js` | UPDATE | `src/config/index.js` | Add validated environment variables (with safe defaults) for: `CORS_ALLOWED_ORIGINS` (CSV string, parsed to `string[]`; default `['http://localhost:3000']` in dev, `[]` in prod requiring explicit configuration), `RATE_LIMIT_WINDOW_MS` (integer ms, default `900000` = 15 min), `RATE_LIMIT_MAX_REQUESTS` (integer, default `100`), `HTTPS_ENABLED` (boolean string, default `'false'`), `HTTPS_KEY_PATH` (string path, optional, required when HTTPS_ENABLED=true), `HTTPS_CERT_PATH` (string path, optional, required when HTTPS_ENABLED=true), `CSP_REPORT_URI` (string URI, optional, attached to CSP `report-uri` directive when present). Preserve `Object.freeze()` on the exported config object. |
| `server.js` | UPDATE | `server.js` | (1) `const https = require('https')` and `const fs = require('fs')` added near existing requires. (2) Replace the unconditional `http.createServer(app)` with a conditional block: when `config.https.enabled === true`, read `config.https.keyPath` and `config.https.certPath` via `fs.readFileSync` and construct `https.createServer({ key, cert }, app)`; else retain `http.createServer(app)`. (3) On missing/unreadable key or cert, log a structured fatal error via Winston and `process.exit(1)` (fail-fast, consistent with existing EACCES/EADDRINUSE handlers). (4) Update the startup log line to include the scheme (`'http'` or `'https'`). Existing graceful-shutdown handlers (SIGTERM, SIGINT, uncaughtException, unhandledRejection) operate on the returned server instance unchanged. |
| `.env.example` | UPDATE | `.env.example` | Append documented entries for: `CORS_ALLOWED_ORIGINS`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS`, `HTTPS_ENABLED`, `HTTPS_KEY_PATH`, `HTTPS_CERT_PATH`, `CSP_REPORT_URI`. Each entry preceded by a comment line describing the expected format and security default. Existing `PORT`, `NODE_ENV`, `LOG_LEVEL` entries are preserved verbatim. |
| `src/middleware/securityHeaders.js` | CREATE | `src/middleware/requestLogger.js` (pattern reference) | New file exporting `createSecurityHeaders(config)` — a factory that returns a configured `helmet()` middleware implementing OWASP Secure Headers recommendations: explicit `contentSecurityPolicy` directives, `hsts` with `maxAge: 63072000`, `includeSubDomains: true`, `preload: true`; `crossOriginOpenerPolicy: 'same-origin'`; `crossOriginResourcePolicy: 'same-origin'`; `crossOriginEmbedderPolicy: false` (avoids breaking the plain-text response); `referrerPolicy: 'strict-origin-when-cross-origin'`; `frameguard: { action: 'deny' }`; `permittedCrossDomainPolicies: { permittedPolicies: 'none' }`. Reads `config.security.cspReportUri` when present and adds a `report-uri` CSP directive. |
| `src/middleware/corsConfig.js` | CREATE | `src/middleware/requestLogger.js` (pattern reference) | New file exporting `createCors(config)` — a factory that returns a configured `cors()` middleware with a function-based `origin` callback checking against `config.cors.allowedOrigins`. `methods: ['GET', 'HEAD', 'OPTIONS']`; `credentials: false`; `maxAge: 600`; `optionsSuccessStatus: 204`. Emits a Winston `warn` log entry when the origin check rejects a request (origin, method, path). |
| `src/middleware/rateLimiter.js` | CREATE | `src/middleware/requestLogger.js` (pattern reference) | New file exporting `createRateLimiter(config)` — a factory wrapping `express-rate-limit` with `windowMs: config.rateLimit.windowMs`, `max: config.rateLimit.maxRequests`, `standardHeaders: 'draft-7'`, `legacyHeaders: false`, `skip: (req) => req.path === '/health' \|\| req.path === '/health/ready'`. Provides a custom `handler` that emits a structured Winston `warn` entry (ip, path, method, ua) and returns a 429 JSON response shape consistent with `errorHandler.js`: `{ status: 429, message: 'Too Many Requests', retryAfterSeconds: <n> }`. |
| `src/middleware/validators.js` | CREATE | `src/middleware/errorHandler.js` (response-shape reference) | New file exporting `handleValidationErrors` — an Express middleware that calls `validationResult(req)` from express-validator; on errors, returns a 400 response with shape `{ status: 400, message: 'Validation failed', errors: [...] }` matching `errorHandler.js`'s structured envelope. Additionally exports shared validator chains (e.g., `commonParamId`, `commonQueryLimit`) for future endpoint adoption. |
| `src/middleware/index.js` | UPDATE | `src/middleware/index.js` | Extend the barrel with the four new named exports — `createSecurityHeaders`, `createCors`, `createRateLimiter`, `handleValidationErrors` — plus any helper validator chains exported from `validators.js`. Preserve existing exports of `errorHandler`, `notFoundHandler`, `createRequestLogger`. |
| `README.md` | UPDATE | `README.md` | Expand the Security section to document: hardened Helmet headers list, CORS allow-list configuration via `CORS_ALLOWED_ORIGINS`, rate-limit defaults and override env vars, optional HTTPS configuration via `HTTPS_ENABLED` plus key/cert paths, the `npm run audit` and `npm run security:check` verification commands, the rate-limit skip list for `/health*`, and an operational note that the in-memory rate-limit store is per PM2 worker (deployments requiring strict cross-worker limits should configure a shared store such as Redis). |
| `ecosystem.config.js` | REFERENCE | `ecosystem.config.js` | No edits. Referenced because PM2 cluster mode (`instances: 'max'`) is compatible with both `http.createServer` and `https.createServer`. Each worker independently spawns its own server instance from the same config; the rate-limit store remains worker-local by design unless a shared store is later configured. |
| `src/utils/logger.js` | REFERENCE | `src/utils/logger.js` | No edits. The Winston logger singleton is consumed by the four new middleware modules for structured security event logging. |
| `src/middleware/errorHandler.js` | REFERENCE | `src/middleware/errorHandler.js` | No edits. Pattern reference for the response envelope shape used by `validators.js` (400) and `rateLimiter.js` (429). |

**Comprehensive scope confirmation:** The table above lists **every** file requiring change. Nothing is left as "pending" or "to be discovered". DELETE is **not used** because no legacy files introduce vulnerabilities that would require removal. The list comprises:

- **UPDATE (8 files):** `package.json`, `package-lock.json`, `src/app.js`, `src/config/index.js`, `server.js`, `.env.example`, `src/middleware/index.js`, `README.md`.
- **CREATE (4 files):** `src/middleware/securityHeaders.js`, `src/middleware/corsConfig.js`, `src/middleware/rateLimiter.js`, `src/middleware/validators.js`.
- **REFERENCE (3 files):** `ecosystem.config.js`, `src/utils/logger.js`, `src/middleware/errorHandler.js`.

### 0.6.2 Code Change Specifications

For each code-bearing file UPDATE, the table below specifies the precise change region and the before/after security posture.

| File | Lines Affected (approx.) | Before State | After State | Security Improvement |
|------|---------------------------|--------------|-------------|----------------------|
| `src/app.js` | 33 (helmet) | `app.use(helmet());` — defaults only (no explicit CSP, no HSTS preload, no COOP/CORP) | `app.use(createSecurityHeaders(config));` — explicit CSP, HSTS with 2y maxAge + includeSubDomains + preload, COOP/CORP same-origin, referrer-policy strict-origin-when-cross-origin | Eliminates A05 misconfiguration; closes XSS/clickjacking/MIME-sniffing/cross-origin information-leak vectors |
| `src/app.js` | 34 (cors) | `app.use(cors());` — wildcard `Access-Control-Allow-Origin: *` | `app.use(createCors(config));` — function-based origin allow-list, GET/HEAD/OPTIONS only, credentials: false | Eliminates cross-origin data exposure from arbitrary attacker-controlled origins |
| `src/app.js` | between current 34 (cors) and 35 (compression) | *no rate limiter present* | `app.use(createRateLimiter(config));` — 15-min window, 100 req/IP, skip /health* | Mitigates DoS, brute-force, scraping (A04) |
| `src/app.js` | 36 (json) | `app.use(express.json());` — ~100 KB default, lax | `app.use(express.json({ limit: '10kb', strict: true }));` | Bounds memory usage; rejects non-JSON-object roots |
| `src/app.js` | 37 (urlencoded) | `app.use(express.urlencoded({ extended: true }));` | `app.use(express.urlencoded({ limit: '10kb', extended: false, parameterLimit: 10 }));` | Bounds memory; disables `qs`-based extended parsing; caps parameter count |
| `src/config/index.js` | end of validation block + export | Validates PORT, NODE_ENV, LOG_LEVEL only | Adds validation for 7 new env vars; preserves Object.freeze | Brings security knobs under the same validation regime as core config |
| `server.js` | ~60-80 (createServer construction) | `const server = http.createServer(app);` (unconditional) | Conditional: `https.createServer({ key, cert }, app)` when `config.https.enabled === true`, else `http.createServer(app)`; fail-fast on missing cert/key | Adds A02 mitigation when application-layer TLS is required; preserves upstream-TLS default |
| `src/middleware/index.js` | export list | Exports `errorHandler`, `notFoundHandler`, `createRequestLogger` | Adds 4 new named exports for the new factories | Consistent barrel access pattern |

### 0.6.3 Configuration Change Specifications

| File | Setting / Variable | Current Value | New Value | Security Rationale |
|------|---------------------|---------------|-----------|---------------------|
| `.env.example` | `CORS_ALLOWED_ORIGINS` | *not present* | `http://localhost:3000` (dev example) | Documents the new allow-list mechanism; production overrides required |
| `.env.example` | `RATE_LIMIT_WINDOW_MS` | *not present* | `900000` | 15-minute window per OWASP API Security Top 10 guidance |
| `.env.example` | `RATE_LIMIT_MAX_REQUESTS` | *not present* | `100` | Sensible default; raise for high-traffic deployments |
| `.env.example` | `HTTPS_ENABLED` | *not present* | `false` | Preserves upstream-TLS deployment model by default |
| `.env.example` | `HTTPS_KEY_PATH` | *not present* | `` (empty, documented) | Required only when HTTPS_ENABLED=true |
| `.env.example` | `HTTPS_CERT_PATH` | *not present* | `` (empty, documented) | Required only when HTTPS_ENABLED=true |
| `.env.example` | `CSP_REPORT_URI` | *not present* | `` (empty, documented; e.g., `https://example.report-uri.com/r/d/csp/enforce`) | Optional CSP violation reporting endpoint |
| `package.json` | `scripts.audit` | *not present* | `npm audit --audit-level=moderate` | Adds repeatable dependency vulnerability gate |
| `package.json` | `scripts.security:check` | *not present* | `npm audit --audit-level=moderate && node --check server.js && node -e "require('./src/app')"` | Bundles audit + boot-readiness verification for pre-deploy gating |

## 0.7 Dependency Inventory

### 0.7.1 Security Patches and Additions

The table below enumerates all dependency changes — new additions, version changes, and explicitly-verified unchanged packages — that participate in the post-fix security posture. Severity reflects the **security value of the change**, not the latent risk of the previous state.

| Registry | Package Name | Current | Patched/Added Version | CVE/Advisory | Severity |
|----------|--------------|---------|------------------------|--------------|----------|
| npm | express-rate-limit | *not installed* | ^7.4.0 (new direct dep) | N/A — new control; addresses OWASP A04:2021 (Insecure Design / DoS) | High (mitigates abuse and DoS) |
| npm | express-validator | *not installed* | ^7.2.0 (new direct dep) | N/A — new control; addresses OWASP A03:2021 (Injection) | High (mitigates injection / input handling weaknesses) |
| npm | helmet | 8.1.0 | 8.1.0 (unchanged version; **reconfigured**) | N/A — proactive hardening; addresses OWASP A05:2021 (Security Misconfiguration) | Medium (configuration hardening) |
| npm | cors | 2.8.5 | 2.8.5 (unchanged version; **reconfigured**) | N/A — proactive hardening; addresses OWASP A05:2021 | Medium (configuration hardening) |
| npm | express | 4.22.1 | 4.22.1 (verify on lockfile regen; no version bump required) | Already patched: GHSA / CVE-2024-29041, CVE-2024-43796, CVE-2024-45590, CVE-2024-45296, CVE-2024-43799, CVE-2024-43800 | High (baseline already incorporates 2024 Express CVE series) |
| npm | compression | 1.8.1 | 1.8.1 (unchanged) | No outstanding advisories | N/A |
| npm | morgan | 1.10.1 | 1.10.1 (unchanged) | No outstanding advisories | N/A |
| npm | winston | 3.19.0 | 3.19.0 (unchanged) | No outstanding advisories | N/A |
| npm | winston-daily-rotate-file | 5.0.0 | 5.0.0 (unchanged) | No outstanding advisories | N/A |
| npm | dotenv | 16.6.1 | 16.6.1 (unchanged) | No outstanding advisories | N/A |
| npm (dev) | nodemon | 3.1.11 | 3.1.11 (unchanged) | No outstanding advisories | N/A |

Verification: `npm audit --audit-level=moderate` must pass after `npm install`. The CI gate added to `package.json` (script `audit`) enforces this on every build.

### 0.7.2 Dependency Chain Analysis

- **Direct dependencies requiring updates:** None. Two direct dependencies are *added* (express-rate-limit, express-validator).
- **Transitive dependencies affected:** The new direct dependencies pull in their own transitive closures. Verified post-install via `npm ls --depth=Infinity` and `npm audit --audit-level=moderate`. Any transitive vulnerability surfaced becomes a release-blocker addressed via `npm overrides` if no upstream patch is yet available.
- **Peer dependencies to verify:** `express-rate-limit@7.x` lists Express ≥ 4.x as a peer; satisfied (4.22.1). `express-validator@7.x` similarly satisfied.
- **Development dependencies with vulnerabilities:** None at validation; `nodemon@3.1.11` clean.

### 0.7.3 Import and Reference Updates

Source files acquiring new imports:

- `src/app.js`:
    - From `./middleware`: `createSecurityHeaders`, `createCors`, `createRateLimiter` (and optionally `handleValidationErrors` for future route adoption).
    - The previous direct imports of `helmet` and `cors` at the top of the file are **removed** — these packages are now imported only by the new middleware factory files. This consolidates security configuration in one location.
- `src/middleware/securityHeaders.js`: imports `helmet` (already a direct dep) and the project's `config`.
- `src/middleware/corsConfig.js`: imports `cors` (already a direct dep), the project's `config`, and the Winston `logger`.
- `src/middleware/rateLimiter.js`: imports `express-rate-limit` (NEW), the project's `config`, and the Winston `logger`.
- `src/middleware/validators.js`: imports `validationResult` from `express-validator` (NEW).
- `server.js`: imports `https` and `fs` (both Node.js built-ins; no new direct deps).
- `src/middleware/index.js`: barrel re-exports the four new modules.

Import transformation rules: none of the existing files have their import statements *renamed* — the change is purely additive. The user's "minimal change" preference is honored: no file gets a `find/replace`-style mass import rewrite.

Configuration reference updates:

- `src/config/index.js` — adds new `cors`, `rateLimit`, `https`, and `security` nested objects to the exported config; existing `server`, `env`, `logging` top-level keys remain.
- `.env.example` and `README.md` — document the new env variable names exactly as `src/config/index.js` consumes them.

### 0.7.4 Lockfile Regeneration Procedure

Because `package-lock.json` regeneration is a deliberate deviation from Tech Spec §0.7, the procedure is documented explicitly here:

- Step 1: Edit `package.json` to add the two new direct dependencies and the two new scripts.
- Step 2: Run `npm install` once (no flags). This installs the new packages and updates `package-lock.json` in place.
- Step 3: Run `npm audit --audit-level=moderate` and verify exit code 0.
- Step 4: Run `npm ci` in a clean clone (or via CI) to confirm the new lockfile reproduces the same dependency graph deterministically.
- Step 5: Commit `package.json` and `package-lock.json` together as a single change set with a commit message that explicitly cites the AAP deviation rationale.

## 0.8 Impact Analysis and Testing Strategy

### 0.8.1 Security Testing Requirements

Because Tech Spec §1.3.2 lists Jest/Mocha test frameworks as out-of-scope and the repository contains no test directory, the security testing strategy adopts **manual smoke tests via curl + Node.js boot probes + npm audit** rather than introducing a new test framework. This honors the user's minimal-change preference while still meeting the prompt's requirement for verifiable security testing.

The Blitzy platform recommends (but does not require for this AAP) an optional follow-up to add `scripts/security-smoke.sh` containing the verification commands enumerated below. That script would be a *single shell file* — no framework footprint.

**Vulnerability regression tests** (per control):

| Control | Attack Scenario Tested | Manual Test Command | Expected Result |
|---------|------------------------|----------------------|------------------|
| R1 Hardened headers | "Are all OWASP-recommended security headers present?" | `curl -sI http://localhost:3000/ \| grep -E '^(Strict-Transport-Security\|Content-Security-Policy\|X-Frame-Options\|Cross-Origin-Opener-Policy\|Cross-Origin-Resource-Policy\|Referrer-Policy\|X-Content-Type-Options):'` | Six matching lines present |
| R2 Body size limit | "Does the server reject oversized JSON?" | `head -c 11000 /dev/urandom \| base64 \| curl -sX POST -H 'Content-Type: application/json' --data-binary @- -o /dev/null -w '%{http_code}\n' http://localhost:3000/` | `413` (Payload Too Large) |
| R2 Strict JSON | "Does the server reject non-object JSON roots?" | `curl -sX POST -H 'Content-Type: application/json' -d '"just a string"' -o /dev/null -w '%{http_code}\n' http://localhost:3000/` | `400` |
| R3 Rate limit | "Does the 101st request from one IP return 429?" | `for i in $(seq 1 101); do curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/; done \| tail -1` | `429` |
| R3 Rate limit skip | "Are /health requests exempt from rate limiting?" | `for i in $(seq 1 200); do curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/health; done \| sort -u` | Only `200` returned; no `429` |
| R4 HTTPS opt-in | "Does HTTPS_ENABLED=true bring up TLS?" | `HTTPS_ENABLED=true HTTPS_KEY_PATH=/path/key.pem HTTPS_CERT_PATH=/path/cert.pem npm start &` followed by `curl -sk https://localhost:3000/ -w '%{http_code}\n'` | `200` with response body `Hello, World!\n` |
| R4 HTTPS default | "Does HTTPS_ENABLED=false (default) preserve HTTP?" | `npm start &` followed by `curl -s http://localhost:3000/` | Response body `Hello, World!\n` |
| R5 Audit gate | "Does the dependency graph pass moderate-or-higher audit?" | `npm run audit` | Exit code 0 |
| R7 CORS allow-list | "Does a disallowed Origin lack the ACAO header?" | `curl -sI -X OPTIONS -H 'Origin: https://evil.example' -H 'Access-Control-Request-Method: GET' http://localhost:3000/ \| grep -i 'access-control-allow-origin'` | No matching line |
| R7 CORS allow | "Does an allow-listed Origin receive the ACAO header?" | `CORS_ALLOWED_ORIGINS=https://app.example npm start &` then `curl -sI -X OPTIONS -H 'Origin: https://app.example' -H 'Access-Control-Request-Method: GET' http://localhost:3000/ \| grep -i 'access-control-allow-origin'` | `Access-Control-Allow-Origin: https://app.example` present |

**Regression verification** (existing functionality must not break):

- `curl -s http://localhost:3000/` returns the literal body `Hello, World!\n` and HTTP 200.
- `curl -sf http://localhost:3000/health` returns HTTP 200 with the health JSON body.
- `curl -sf http://localhost:3000/health/ready` returns HTTP 200 with the readiness JSON body.
- `node -e "require('./src/app')"` completes with exit code 0 (boot smoke).
- `node --check server.js` and `node --check src/app.js` complete with exit code 0 (syntax smoke).
- `npm start` (or `pm2 start ecosystem.config.js`) brings the server up without errors.

### 0.8.2 Verification Methods

- **Automated security scanning**
    - Tool: `npm audit --audit-level=moderate`
    - Wired into: `package.json` script `audit` and bundled into `security:check`
    - Expected result: exit code 0; no moderate-or-higher advisories listed
- **Manual verification steps**
    - The header, CORS, rate-limit, body-limit, and HTTPS scenarios above are run against a local instance prior to deployment.
    - Optional: bundle into `scripts/security-smoke.sh` (one shell file; no framework dependency) as a future enhancement.
- **Penetration-style scenarios** (optional, out of scope for this AAP but documented as recommendations):
    - Fuzz the body parsers with malformed JSON/URL-encoded payloads.
    - Use OWASP ZAP or Nikto against a local instance to confirm header coverage and lack of obvious misconfigurations.
    - Cluster-mode rate-limit validation: in a PM2-clustered deployment, document that the per-worker in-memory store means the effective request budget is `RATE_LIMIT_MAX_REQUESTS × instances`; if strict global limits are required, deploy a shared store (Redis adapter for express-rate-limit).

### 0.8.3 Impact Assessment

**Direct security improvements achieved:**

- R1: OWASP-aligned response header set replaces Helmet's defaults; XSS, clickjacking, MIME-sniffing, cross-origin-info-leak vectors closed.
- R2: Body parsing bounded to 10 KB; strict JSON enforced; parameter pollution surface reduced.
- R3: Single-IP request budget enforced; DoS and brute-force vectors throttled.
- R4: Optional application-layer TLS available for deployments that require it.
- R5: Continuous dependency audit gate added; new direct dependencies installed at audited versions.
- R7: Cross-origin data exposure prevented for non-allow-listed origins.

**Minimal side effects on existing functionality:**

- No change to the response body, status code, or content-type of any existing endpoint.
- No change to PM2 process management, graceful shutdown, or signal handling.
- No change to Winston logging format (new middleware emits via the same logger).
- No change to environment-variable schema for `PORT`, `NODE_ENV`, `LOG_LEVEL`.

**Potential impacts and mitigations:**

| Potential Impact | Mitigation |
|------------------|------------|
| Hardened CSP could block inline scripts if HTML responses are later added. | Document the CSP directives in README so future endpoint authors are aware; allow `CSP_REPORT_URI` for observability. |
| Per-worker rate-limit store means PM2 cluster mode permits `MAX × instances` requests in aggregate. | Documented in README; production deployments requiring strict global limits configure a shared store (Redis adapter). |
| Strict CORS allow-list rejects legitimate clients not yet enumerated. | `CORS_ALLOWED_ORIGINS` is env-driven; operators update without code change. Default dev value (`http://localhost:3000`) covers local development. |
| HTTPS opt-in expects key/cert files on disk; missing files crash the process. | Fail-fast behavior consistent with existing EACCES/EADDRINUSE handlers; structured error log identifies the missing file path. |
| Tightened body limits (10 KB) could reject larger legitimate uploads if added later. | Configurable in future via env if needed; current API surface is GET-only and unaffected. |
| `package-lock.json` regeneration breaks any external tooling that diff-checks lockfile drift. | Deliberate; documented in §0.6 and §0.10 with rationale. Single commit with `package.json` and `package-lock.json` paired keeps the diff coherent. |

### 0.8.4 Performance Impact

- **Helmet (hardened):** Negligible — adds a small constant set of response headers per request; no per-request computation increase.
- **CORS (allow-list):** Function-based origin check is O(n) over a typically small (< 10) allow-list; negligible.
- **Rate limiter:** O(1) lookup in the in-memory store per request; negligible at the documented thresholds.
- **Body limits:** Reduces upper-bound memory usage from ~100 KB to 10 KB per request — net *positive* for performance under attack.
- **HTTPS (opt-in):** When enabled, adds TLS handshake cost on connection establishment; for the current API surface (short-lived connections), this is a one-time per-connection cost. Default-off preserves existing perf.

## 0.9 Scope Boundaries

### 0.9.1 Exhaustively In Scope

The following files and globs are explicitly **in scope** for modification or creation under this AAP. This list is exhaustive — any file not enumerated here is **out of scope** unless explicitly added via a follow-up AAP revision.

- **Dependency manifests (UPDATE):**
    - `package.json`
    - `package-lock.json` *(deliberate, documented deviation from Tech Spec §0.7)*
- **Application bootstrap (UPDATE):**
    - `server.js` — conditional HTTPS server construction
    - `src/app.js` — middleware pipeline updates (helmet → securityHeaders, cors → corsConfig, insert rateLimiter, tighten body parsers)
- **Configuration (UPDATE):**
    - `src/config/index.js` — new env validation for 7 variables
    - `.env.example` — documentation of the 7 new variables
- **Middleware (CREATE):**
    - `src/middleware/securityHeaders.js`
    - `src/middleware/corsConfig.js`
    - `src/middleware/rateLimiter.js`
    - `src/middleware/validators.js`
- **Middleware barrel (UPDATE):**
    - `src/middleware/index.js`
- **Documentation (UPDATE):**
    - `README.md` — Security section expansion
- **Wildcard pattern guards** (no files match in the current codebase, but a pattern guard is documented to make the AAP robust against codebase drift between authoring and execution):
    - `src/middleware/**/*.js` — any new middleware file must follow the factory pattern documented in §0.6
    - `**/*.env*` — env templates with the new variables (only `.env.example` is committed to the repo)

### 0.9.2 Explicitly Out of Scope

The following items are **out of scope** for this AAP and must not be modified, added, or removed by the security work:

- **Routes and business logic:**
    - `src/routes/index.js`, `src/routes/api.routes.js`, `src/routes/health.routes.js` — no changes; the response contracts must remain intact.
- **Logger and logger configuration:**
    - `src/utils/logger.js`, `src/config/logger.config.js` — consumed but unmodified.
- **Process manager configuration:**
    - `ecosystem.config.js` — unchanged; PM2 cluster mode remains functional under both HTTP and HTTPS paths.
- **Existing middleware:**
    - `src/middleware/errorHandler.js`, `src/middleware/requestLogger.js` — referenced only for pattern and response-shape consistency; no edits.
- **Testing frameworks:**
    - Jest, Mocha, Vitest, Karma, Cypress, or any other test framework — **not introduced** (per Tech Spec §1.3.2). Security verification uses manual curl + npm audit per §0.8.
- **Containerization and orchestration:**
    - Dockerfile, docker-compose.yml, Kubernetes manifests — **not added** (per Tech Spec §1.3.2). Optional containerization remains a future task in the broader Tech Spec.
- **CI/CD pipeline files:**
    - `.github/workflows/*`, `.gitlab-ci.yml`, etc. — **not added** by this AAP. The new `audit` and `security:check` npm scripts can be wired into CI by a follow-up infrastructure task.
- **Reverse proxy / Nginx / TLS terminator configuration:**
    - Out of scope; Tech Spec §6.4.4.3 documents upstream-TLS delegation, which remains the default deployment topology.
- **Caching layer (Redis, Memcached):**
    - Out of scope. Documented in §0.8.3 as an optional enhancement for cluster-aware rate limiting.
- **TypeScript migration:**
    - Out of scope per Tech Spec §1.3.2.
- **Application Performance Monitoring (APM):**
    - Out of scope per Tech Spec §1.3.2.
- **Authentication / Authorization:**
    - Out of scope (Tech Spec §6.4 documents Authn/Authz as Not Applicable for the current API surface). The pipeline insertion point reserved by Tech Spec §6.4.10.1 between CORS and Compression is consumed by the new rate limiter; future authentication middleware can be inserted at the same architectural position before the rate limiter.
- **Non-vulnerable dependencies:**
    - No version bumps to `compression`, `morgan`, `winston`, `winston-daily-rotate-file`, `dotenv`, `nodemon` — these remain on their current resolved versions. The user did not request unrelated dependency updates, and the minimal-change principle excludes them.
- **Code style, formatting, refactoring:**
    - Out of scope. The minimal-change principle prohibits formatting churn or unrelated refactoring.
- **Secrets management overhaul:**
    - Out of scope. The new `HTTPS_KEY_PATH` and `HTTPS_CERT_PATH` env variables reference files on disk in the established `dotenv`-loaded manner. No introduction of Vault, AWS Secrets Manager, or similar.
- **Compliance certification work (SOC2, PCI-DSS, HIPAA, etc.):**
    - Out of scope. The controls implemented here support such certifications but the certification process itself is not part of this AAP.

### 0.9.3 Boundary Reversal Notice

Tech Spec §1.3.2 (Scope) currently lists **"Rate Limiting & Validation | Rate limiters, Joi/express-validator request validation"** as **out of scope**. **This AAP explicitly reverses that boundary on user request.** The reversal is narrow and intentional:

- Rate limiting middleware is added (express-rate-limit) at the architecturally-prescribed insertion point.
- Input validation middleware is added (express-validator) with helper validator chains.
- No other previously-out-of-scope items (testing frameworks, containerization, TypeScript, etc.) are brought into scope by this reversal.

A separate Tech Spec amendment is recommended to update §1.3.2 to reflect this new in-scope status. That amendment is **not part of this AAP** but is captured as a downstream documentation task.

### 0.9.4 Scope Boundaries Visualization

```mermaid
graph TB
    subgraph InScope[IN SCOPE]
        A[package.json UPDATE]
        B[package-lock.json UPDATE]
        C[src/app.js UPDATE]
        D[src/config/index.js UPDATE]
        E[server.js UPDATE]
        F[.env.example UPDATE]
        G[src/middleware/securityHeaders.js CREATE]
        H[src/middleware/corsConfig.js CREATE]
        I[src/middleware/rateLimiter.js CREATE]
        J[src/middleware/validators.js CREATE]
        K[src/middleware/index.js UPDATE]
        L[README.md UPDATE]
    end
    subgraph OutOfScope[OUT OF SCOPE]
        M[src/routes/*]
        N[src/utils/logger.js]
        O[src/middleware/errorHandler.js]
        P[src/middleware/requestLogger.js]
        Q[ecosystem.config.js]
        R[Test frameworks Jest Mocha]
        S[Dockerfile docker-compose K8s]
        T[CI/CD YAML files]
        U[TypeScript migration]
        V[APM Redis Vault]
        W[Other deps compression morgan winston dotenv nodemon]
    end
```

## 0.10 Execution Parameters and Special Instructions

### 0.10.1 Security Verification Commands

The following commands constitute the authoritative pre-deployment verification gate. Each command is non-interactive and CI-safe.

| Purpose | Command | Pass Criterion |
|---------|---------|-----------------|
| Dependency vulnerability scan | `npm audit --audit-level=moderate` | Exit code 0; no moderate-or-higher advisories |
| Bundled security check | `npm run security:check` | Exit code 0; passes audit + boot smoke |
| Syntax probe (server) | `node --check server.js` | Exit code 0 |
| Syntax probe (app) | `node --check src/app.js` | Exit code 0 |
| Boot smoke (app factory) | `node -e "require('./src/app')"` | Exit code 0; no thrown errors |
| Deterministic install | `npm ci` (in clean clone) | Exit code 0; node_modules reproduced from lockfile |
| Header inspection (HTTP) | `curl -sI http://localhost:3000/` | Six OWASP-aligned security headers present (see §0.8.1) |
| CORS preflight rejection | `curl -sI -X OPTIONS -H 'Origin: https://disallowed.example' -H 'Access-Control-Request-Method: GET' http://localhost:3000/` | No `Access-Control-Allow-Origin` header |
| Rate-limit exhaustion | 101 sequential GET requests from one source IP | 101st response code `429` |
| Health rate-limit exemption | 200 sequential GET requests to `/health` | All responses `200`; no `429` |
| Body size enforcement | POST with > 10 KB JSON body | Response code `413` |
| HTTPS opt-in | `HTTPS_ENABLED=true HTTPS_KEY_PATH=... HTTPS_CERT_PATH=... npm start` then `curl -sk https://localhost:3000/` | Response `Hello, World!\n` over TLS |

### 0.10.2 Research Documentation

This AAP grounds its security recommendations in the following authoritative references:

- **OWASP Top 10 (2021)** — categorical mapping for R1-R7 documented in §0.1 and §0.2.
- **OWASP Secure Headers Project** — explicit header recommendations (CSP, HSTS, COOP, CORP, referrer-policy) drive `src/middleware/securityHeaders.js` configuration.
- **OWASP API Security Top 10** — informs rate-limiting defaults (15-minute window, 100 req/IP).
- **GitHub Security Advisory database (GHSA)** — referenced for the Express 4.x CVE series patched by the 4.22.1 baseline (CVE-2024-29041, CVE-2024-43796, CVE-2024-45590, CVE-2024-45296, CVE-2024-43799, CVE-2024-43800).
- **Tech Spec §3.3 OPEN SOURCE DEPENDENCIES** — authoritative for current resolved dependency versions and the validated `0 npm audit findings` baseline.
- **Tech Spec §6.4 Security Architecture** — authoritative for the rate-limit insertion point (§6.4.10.1) and the upstream-TLS delegation model (§6.4.4.3).

Live web search and external HTTP fetches were blocked in the analysis environment. The references above are cited from the technical specification and from well-established public security literature. Version selections for new packages (`express-rate-limit@^7.4.0`, `express-validator@^7.2.0`) are committed to verification at install time via `npm install` + `npm audit`; the caret range constrains updates to the audited v7 major branch.

### 0.10.3 Implementation Constraints

- **Priority order:** Security fix first; minimal disruption second; documentation third. The new env variables, middleware files, and pipeline changes are committed before the README expansion so the security posture is functionally complete before documentation is refined.
- **Backward compatibility:** Must be maintained for the existing API contract (Tech Spec F-001 — `Hello, World!\n` on GET /). The hardened middleware MUST NOT modify the response body, status code, or content-type of any existing endpoint.
- **Deployment considerations:** Existing deployments are unaffected because all new env variables have safe defaults (`HTTPS_ENABLED=false`, default CORS allow-list, default rate-limit thresholds). The upstream-TLS deployment topology documented in Tech Spec §6.4.4.3 continues to work unchanged.
- **Idempotency:** All configuration changes are idempotent — applying the AAP twice produces the same end state. The lockfile regeneration is the only step that is "destructive" (replaces the previous lockfile), and even that is deterministic given the same `package.json`.

### 0.10.4 Special Instructions Compendium

The user provided no explicit textual constraints beyond the seven control requirements. The Blitzy platform records the following constraints — derived from Tech Spec invariants and the minimal-change principle — as **the special instructions to apply during execution**:

- **"Make only changes necessary for the security fix"** — no refactoring of unrelated code, no formatting churn, no rename operations.
- **"Do not update non-vulnerable dependencies"** — `compression`, `morgan`, `winston`, `winston-daily-rotate-file`, `dotenv`, `nodemon` are NOT updated unless `npm audit` flags them. The `express`, `helmet`, `cors` versions are NOT bumped (configuration-only changes for the latter two).
- **"Preserve all existing functionality except where it enables the vulnerability"** — the only "vulnerable" patterns removed are the permissive Helmet defaults, the wildcard CORS, and the unbounded body parsers. Everything else is untouched.
- **"Follow the principle of least privilege in all changes"** — CORS allow-list defaults to localhost-only; rate-limit defaults to a low ceiling; body limits default to 10 KB; HTTPS defaults to off.
- **"Maintain an audit trail for all security changes"** — Winston structured logs are emitted for CORS rejections, rate-limit denials, and validation failures, each carrying full request context (IP, path, method, user-agent).
- **"Update security documentation alongside code changes"** — `README.md` and `.env.example` updates are part of the same change set.
- **Secrets management:** `HTTPS_KEY_PATH` and `HTTPS_CERT_PATH` reference files on disk; secret material is **not** committed to the repository. Operators are responsible for provisioning cert/key files outside the repo and pointing the env variables at them. This AAP does **not** introduce a secrets manager (Vault, AWS Secrets Manager, etc.).
- **Compliance posture:** The controls support SOC2, PCI-DSS, and HIPAA technical baselines (encryption in transit via optional HTTPS, dependency vulnerability gating, security headers, input validation). Formal certification is out of scope.
- **Breaking changes:** **None.** All changes preserve the existing API contract. The middleware pipeline grows from 8 to 9 stages but the externally observable behavior of every existing endpoint is unchanged. The two deliberate Tech Spec deviations (lockfile regeneration; rate-limit/validator scope reversal) are not "breaking" — they are documented, justified expansions.

### 0.10.5 Deliberate Tech Spec Deviations (Recap)

For full traceability, the AAP enumerates the deliberate deviations from the existing technical specification in one place:

| Deviation | Authority | Justification | Documented In |
|-----------|-----------|---------------|----------------|
| Regeneration of `package-lock.json` | Tech Spec §0.7 states "do not modify or delete package-lock.json" | Adding new direct dependencies (express-rate-limit, express-validator) necessarily updates the lockfile; preserving it would render the new dependencies un-installable via `npm ci` | §0.5.1.5, §0.6.1, §0.7.4 |
| Adding rate limiters and input validators | Tech Spec §1.3.2 lists these as out-of-scope | Explicit user-driven scope expansion; the user's request literally enumerates "rate limiting" and "input validation" as required controls | §0.9.3 |
| Optional, env-gated HTTPS at the application layer | Tech Spec §6.4.4.3 documents TLS termination as delegated upstream | Implementation is **opt-in** (`HTTPS_ENABLED=false` default); upstream-TLS topology remains the default and is unaffected | §0.5.1.4, §0.6.1 |
| Reinterpretation of "add helmet.js" and "add CORS" | User request literal text | Both packages are already installed at current versions; "add" is reinterpreted as "configure properly" to honor the minimal-change preference | §0.1.1 (R6), §0.1.3 (R7) |

These deviations are **deliberate, narrowly-scoped, and justified by user intent**. They are surfaced here to ensure no reviewer encounters an unexpected change pattern during code review.

### 0.10.6 Acceptance Criteria Summary

The security work is **complete** when **all** of the following are simultaneously true:

- [ ] `package.json` declares the two new dependencies (`express-rate-limit@^7.4.0`, `express-validator@^7.2.0`) and the two new scripts (`audit`, `security:check`).
- [ ] `package-lock.json` is regenerated and committed alongside `package.json` in a single change set.
- [ ] `npm ci` reproduces the dependency graph deterministically from the new lockfile.
- [ ] `npm audit --audit-level=moderate` exits with code 0.
- [ ] All four new middleware files exist under `src/middleware/` with the documented factory signatures.
- [ ] `src/middleware/index.js` re-exports the four new factory functions.
- [ ] `src/app.js` middleware pipeline is 9 stages; `helmet`/`cors` calls are replaced by the new factories; rate limiter is inserted between CORS and Compression; body parsers carry explicit `limit`/`strict`/`parameterLimit` options.
- [ ] `src/config/index.js` validates and exports the seven new env variables; `Object.freeze()` remains in force.
- [ ] `server.js` conditionally constructs an `https.Server` when `HTTPS_ENABLED=true`; otherwise constructs `http.Server` as before.
- [ ] `.env.example` documents all seven new env variables with sensible defaults and comments.
- [ ] `README.md` Security section documents hardened headers, CORS allow-list, rate limits, optional HTTPS, and verification commands.
- [ ] Manual smoke tests in §0.8.1 pass against a locally-running instance.
- [ ] `GET /` continues to return `Hello, World!\n` with HTTP 200.
- [ ] `GET /health` and `GET /health/ready` continue to return 200; rate-limit exemption verified.
- [ ] No file outside the §0.9.1 in-scope list is modified.


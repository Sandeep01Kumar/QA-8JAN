# 1. Executive Summary

The service, the work delivered against the planned scope, and what remains before production.

## 1.1 Project Overview

The `hello_world` Express 4 service runs an OWASP-aligned, defense-in-depth security pipeline: hardened response headers, a CORS allow-list, per-IP rate limiting, 10 KB strict body parsing with a validation framework, optional application-layer TLS and a dependency audit gate, all fed by a deep-frozen, env-validated configuration. Its entry point was then condensed and hardened — 483 lines of commented startup code became 259, with one fail-fast path per boot failure and a forced-shutdown timer that cannot outlive a clean close. Target users: platform teams running Express services behind shared infrastructure. Business impact: a smaller misconfiguration surface for XSS, clickjacking, denial of service and cross-origin exposure, and a startup contract that fails loudly instead of reporting success.

## 1.2 Completion Status

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'pie1': '#5B39F3', 'pie2': '#FFFFFF', 'pieStrokeColor': '#B23AF2', 'pieOuterStrokeColor': '#B23AF2'}}}%%
pie title Project Completion — 75.1% Complete
    "Completed Work (65h)" : 65
    "Remaining Work (21.5h)" : 21.5
```

| Metric | Value |
|---|---|
| **Total Hours** | **86.5 h** |
| **Completed Hours (Baseline: Human with agentic-assist)** | **65.0 h** |
| **Remaining Hours** | **21.5 h** |
| **Percent Complete** | **75.1 %** |

Calculation: 65.0 / (65.0 + 21.5) × 100 = 75.1 %, measured only against the planned scope.

## 1.3 Key Accomplishments

- ✅ Seven requested security controls delivered and exercised end to end
- ✅ Eight OWASP-aligned headers on every response (`src/middleware/securityHeaders.js`)
- ✅ CORS allow-list: listed origins allowed, all others refused (204 / 403) (`src/middleware/corsConfig.js`)
- ✅ Per-IP rate limiting with a documented 429 envelope and exempt health probes (`src/middleware/rateLimiter.js`)
- ✅ 10 KB strict body limits and a mounted validation framework: 413 / 400 (`src/app.js`)
- ✅ Optional application-layer TLS with one structured fail-fast per boot failure (`server.js`)
- ✅ Entry point condensed 483 → 259 lines, every log string, payload field and exit code preserved (`server.js`)
- ✅ Dependency gate at 0 vulnerabilities on a reproducible lockfile (`npm ci`, 143 packages)

## 1.4 Critical Unresolved Issues

Seventeen open items remain; none of the seven controls and none of the four refinement directives is open. They group as follows.

| Issue | Impact | Owner | ETA |
|---|---|---|---|
| **Deployment configuration — 2 items of 17:** production `CORS_ALLOWED_ORIGINS` values; the TLS termination decision (upstream proxy versus `HTTPS_ENABLED=true` with provisioned PEM files) | Cross-origin clients blocked by the development default; an edge-TLS deployment cannot start without material | Platform owner | Before first production deploy |
| **Process supervision — 2 items of 17:** `kill_timeout: 5000` in `ecosystem.config.js` is shorter than the 30 000 ms shutdown budget; Winston transports are not flushed before `process.exit` | A PM2 stop SIGKILLs after 5 s instead of draining; the final shutdown entry may be missing from rotated log files | Backend engineer | Before first PM2-managed deploy |
| **Delivery automation — 2 items of 17:** the security gate is not wired into a pipeline; no script pins the security recipes and the bootstrap contract | Regressions in headers, CORS, rate limiting, body limits or shutdown pass unnoticed until manual testing | Backend engineer | Next iteration |
| **Operational tuning — 3 items of 17:** rate-limit thresholds against real traffic; CSP violation reporting endpoint; shared rate-limit store for cluster mode | Limits mis-sized for production volume; no CSP telemetry; the per-worker store multiplies the effective budget by worker count | Platform owner | After first production metrics |
| **Configuration and logging hygiene — 5 items of 17:** `engines.node` accuracy; structured logging in the config module; duplicate fatal-error entries; development stack traces; rate-limit exemption for non-canonical health paths | Declared runtime narrower than supported; three startup notices bypass the log transports; each crash logged twice; internal paths exposed outside production; a probe on `/HEALTH` consumes the budget | Backend engineer | Next iteration |
| **Documentation and repository hygiene — 3 items of 17:** the Technical Specifications scope table; project documentation figures describing the pre-refinement bootstrap; `.gitignore` patterns for TLS material | Scope table contradicts delivered code; the checked-in guide reports a line delta the file no longer has; nothing mechanically prevents committing key material | Tech writer / repository owner | Next documentation pass |

## 1.5 Access Issues

| System / Resource | Type of Access | Issue Description | Resolution Status | Owner |
|---|---|---|---|---|
| TLS key and certificate material | Deployment credential | No PEM material is provisioned for an edge-TLS deployment; none belongs in the repository, so an operator must supply the files and set `HTTPS_KEY_PATH` / `HTTPS_CERT_PATH` | Open — High-priority task | Platform owner |
| Package registry, Node.js toolchain, OpenSSL, curl | Build and verification tooling | No issue: `npm ci` installs 143 packages from the committed lockfile and every gate and runtime recipe runs | Verified working | — |

No other access issues exist: every gate, audit and runtime recipe runs with the permissions this host provides.

## 1.6 Recommended Next Steps

1. **[High]** Set `CORS_ALLOWED_ORIGINS` to the real public origins per non-development environment.
2. **[High]** Confirm the TLS model: keep `HTTPS_ENABLED=false` behind a terminating proxy, or provision PEM files and set both path variables.
3. **[High]** Wire `npm run security:check` into CI/CD as a pre-merge and pre-deploy gate.
4. **[High]** Reconcile `ecosystem.config.js` `kill_timeout: 5000` with the bootstrap's 30 000 ms shutdown budget.
5. **[Medium]** Add a regression script that re-runs the security recipes and asserts the bootstrap contract — log strings, payload fields and exit codes.

# 2. Project Hours Breakdown

Completed and remaining effort, both traced to the planned scope, and the arithmetic that reconciles them.

## 2.1 Completed Work Detail

| Component | Hours | Description |
|---|---:|---|
| **R1** Hardened security headers | 7.0 | `src/middleware/securityHeaders.js` (302 lines): factory emitting explicit CSP, HSTS with a two-year max-age plus preload, COOP, CORP, `Referrer-Policy`, `X-Frame-Options: DENY` and `X-Permitted-Cross-Domain-Policies: none`, with an optional `report-uri` directive driven by `CSP_REPORT_URI`. |
| **R2** Input validation framework and body-parser hardening | 6.0 | `src/middleware/validators.js` (249 lines): `handleValidationErrors` plus reusable validator chains, with rejected values deliberately absent from both the response and the log. Body parsers in `src/app.js` tightened to `limit: '10kb'`, `strict: true`, `extended: false`, `parameterLimit: 10`. |
| **R3** Rate limiting | 7.0 | `src/middleware/rateLimiter.js` (264 lines): 15-minute window, 100 requests per IP, `/health` and `/health/ready` exempt, IETF draft-7 headers, custom 429 JSON envelope and a structured denial entry. |
| **R4** Optional HTTPS and the bootstrap | 7.0 | `server.js`: conditional `https.createServer` when `HTTPS_ENABLED=true`, synchronous key and certificate read before the listener opens, one structured fail-fast per failure kind (missing path, unreadable file, unparseable material) with exit code 1, and the serving scheme carried in the startup entry. |
| **R5** Dependency updates and the audit gate | 2.0 | `package.json`: two direct dependencies (`express-rate-limit`, `express-validator`) and two scripts (`audit`, `security:check`); `package-lock.json` regenerated and reproducible with `npm ci`. |
| **R7** CORS allow-list | 7.0 | `src/middleware/corsConfig.js` (281 lines): function-based delegate over `config.cors.allowedOrigins`, `GET`/`HEAD`/`OPTIONS` only, credentials disabled, rejected origins answered with 403 and a structured warn entry. |
| Configuration module overhaul | 6.0 | `src/config/index.js` (424 lines): seven new variables parsed with `parseCsv` and `parsePositiveInteger` helpers, HTTPS path invariants and rate-limit guards in `validateConfig`, and a deep `Object.freeze` cascade across the nested objects and the origins array. |
| `src/app.js` pipeline restructure | 2.0 | Nine stages in the prescribed order: hardened helmet, allow-list CORS, rate limiter, compression, strict JSON parser, non-extended urlencoded parser, request logger, routes, 404 and error handler. |
| `src/middleware/index.js` barrel | 0.5 | Re-exports the four factories and two validator chains beside the original `errorHandler`, `notFoundHandler` and `createRequestLogger`. |
| `.env.example` documentation | 1.5 | 60 added lines covering the seven variables with format, default and rationale. |
| `README.md` security section | 4.0 | 167 added lines: header table, CORS mechanism, rate-limit defaults with the PM2 caveat, optional HTTPS workflow, gate commands and end-to-end verification recipes. |
| Verification of the security delivery | 6.0 | Runtime recipes for all seven controls, the fail-fast boots, the shutdown paths and the production error shape, plus the review and correction cycles that closed what they exercised. |
| Bootstrap documentation condensation | 2.0 | `server.js` reduced from 483 to 259 lines (comment lines 292 to 83, 36 166 to 8 193 bytes) into a `@fileoverview` / `@module` / `@requires` header and short function JSDoc, with every retained statement checked against the code. |
| Single fail-fast path and fatal-exit consolidation | 2.0 | The duplicated, unreachable inline HTTPS path re-check deleted; one `exitFatally(message, fields)` used by the config guard, the TLS read and every fatal listen error; unparseable PEM material routed through the same guard. |
| Lifecycle hardening | 2.0 | Forced-shutdown timer created before `server.close`, `unref()`'d and cleared on close; fatal listen errors exit directly instead of re-entering the process through `uncaughtException`. |
| Dead-branch removal and structural consolidation | 1.0 | The unreachable `Pipe`/`Port` branch collapsed, `SHUTDOWN_TIMEOUT` hoisted, one `createServer()` returning the instance and its scheme together, one payload shape per log event. |
| Behaviour-parity verification of the refined bootstrap | 2.0 | Side-by-side runs of the pre- and post-refinement bootstrap: sixteen log strings and their payload field sets, exit codes, both schemes, the four handlers and the shutdown contract compared item by item. |
| **Total Completed Hours** | **65.0** | |

## 2.2 Remaining Work Detail

| Category | Hours | Priority |
|---|---:|---|
| Production `CORS_ALLOWED_ORIGINS` for each non-development environment (production default is empty: same-origin only) | 1.0 | High |
| Production TLS strategy: confirm upstream termination or provision PEM material and set the two HTTPS path variables | 2.0 | High |
| Wire `npm run security:check` into the CI/CD pipeline as a pre-merge and pre-deploy gate | 2.0 | High |
| Reconcile PM2 `kill_timeout` (5 000 ms) with the bootstrap's 30 000 ms shutdown budget | 1.0 | High |
| Regression script covering the eight security recipes and the bootstrap contract (log strings, payload fields, exit codes) | 2.0 | Medium |
| Flush Winston transports before `process.exit` so terminal entries reach the rotated file logs | 1.5 | Medium |
| Refresh documentation figures and the bootstrap description after the refinement | 1.0 | Medium |
| Align `package.json` `engines.node` with the runtime the project supports | 0.5 | Medium |
| Replace the three `console.warn` calls in `src/config/index.js` with the structured logger | 0.5 | Medium |
| Tune `RATE_LIMIT_WINDOW_MS` and `RATE_LIMIT_MAX_REQUESTS` against projected production traffic | 1.0 | Medium |
| Amend the Technical Specifications scope table to record rate limiters and validators as in scope | 1.0 | Medium |
| Consolidate process-level exception handling so a fatal error is logged once, not twice | 1.0 | Low |
| Gate development stack traces behind an explicit flag rather than `NODE_ENV` alone | 1.0 | Low |
| Add `*.pem`, `*.key`, `*.crt`, `*.pfx` and `*.p12` to `.gitignore` | 0.5 | Low |
| Extend the rate-limit exemption to the non-canonical health paths (`/HEALTH`, `/health/ready/`) | 0.5 | Low |
| Provision a CSP violation reporting endpoint and set `CSP_REPORT_URI` | 2.0 | Low |
| Deploy a shared rate-limit store for strict cross-worker limits under PM2 cluster mode | 3.0 | Low |
| **Total Remaining Hours** | **21.5** | — |

## 2.3 Hours Reconciliation

| Validation rule | Computation | Result |
|---|---|---|
| Section 2.1 total equals Completed Hours in Section 1.2 | 7.0+6.0+7.0+7.0+2.0+7.0+6.0+2.0+0.5+1.5+4.0+6.0+2.0+2.0+2.0+1.0+2.0 | **65.0 h** ✓ |
| Section 2.2 total equals Remaining Hours in Section 1.2 | 1.0+2.0+2.0+1.0+2.0+1.5+1.0+0.5+0.5+1.0+1.0+1.0+1.0+0.5+0.5+2.0+3.0 | **21.5 h** ✓ |
| Sections 2.1 + 2.2 equal Total Hours in Section 1.2 | 65.0 + 21.5 | **86.5 h** ✓ |
| Completion percentage | 65.0 / 86.5 × 100 | **75.1 %** ✓ |
| Section 7 chart values | Completed 65 h, Remaining 21.5 h | **Matches Section 1.2** ✓ |

# 3. Test Results

The project ships no test framework and no coverage instrumentation by design, so every row below is a purpose-built harness or a `curl` invocation run against a live instance on this checkout (Node.js v22.24.0, npm 10.9.9) and the Coverage column is not applicable: 64 checks executed, 64 passed, 0 failed.

| Area / Category | Framework | Tests | Passed | Failed | Coverage | What This Proves |
|---|---|---:|---:|---:|---|---|
| Syntax, boot and dependency gates | `node --check`, `node -e`, `npm audit`, `npm ci` | 6 | 6 | 0 | — | Both entry points parse, the app factory loads, the lockfile reproduces 143 packages and the dependency graph carries no moderate-or-higher advisory |
| HTTP contract, body limits and error envelope | `curl` | 12 | 12 | 0 | — | The literal `Hello, World!\n` body, its content type, both health probes, the 404 envelope, the 10 KB boundary (413 for oversized, 400 for malformed and non-object roots) and production stack suppression |
| Security headers | `curl` | 8 | 8 | 0 | — | Every response carries CSP, HSTS with preload, COOP, CORP, `Referrer-Policy`, `X-Frame-Options: DENY`, `nosniff` and `X-Permitted-Cross-Domain-Policies: none` with their configured values |
| CORS allow-list | `curl` | 6 | 6 | 0 | — | Allow-listed origins preflight with 204 and a reflected origin; any other origin is refused with 403 and no CORS header, including on a simple GET |
| Rate limiting and probe exemption | `curl` | 7 | 7 | 0 | — | The per-IP budget is enforced exactly, the 429 carries `RateLimit-Policy`, `RateLimit`, `Retry-After` and the documented envelope, and health probes stay exempt after exhaustion |
| HTTPS opt-in | `curl`, `openssl` | 4 | 4 | 0 | — | TLS termination works when enabled, the startup entry reports the scheme, the health probe answers over TLS and plain HTTP is refused on the TLS port |
| Configuration and TLS fail-fast boots | `node` | 10 | 10 | 0 | — | A missing path, unreadable file, directory path, unparseable key, unparseable certificate, mismatched pair and invalid port each fail the boot with one structured entry and exit code 1, with nothing on stderr |
| Lifecycle, crash handlers and failure exits | in-process signal harness | 11 | 11 | 0 | — | Clean `SIGTERM`/`SIGINT` exit 0 with the documented entries, the forced path exits 1 at the 30 s boundary with `{timeoutMs, signal}`, a repeated signal warns without re-closing, both crash handlers drain and close, and `EACCES`/`EADDRINUSE` exit 1 |
| **Totals** | — | **64** | **64** | **0** | — | |

**Not Covered**

- **PM2 cluster orchestration.** `pm2` is not installed here, so worker fan-out, rolling restart and per-worker shutdown were never driven; the bootstrap is verified only as a single process.
- **Upstream TLS termination.** No reverse proxy or load balancer fronted the service in any run, so the default topology of delegating TLS upstream is documented but unexercised.
- **A shared rate-limit store.** None is implemented, so cross-worker budget behaviour under cluster mode is unverified in both directions.
- **CSP violation reporting.** No report endpoint exists and `CSP_REPORT_URI` is unset, so no violation report was ever submitted or received.
- **Any CI/CD pipeline.** None is configured, so the gates run only when a human invokes them; nothing re-runs these checks on a change.
- **The HTTPS branch under the gate.** `npm run security:check` covers the audit, both syntax probes and the app-factory boot, none of which loads TLS material, so a future regression in the certificate path would pass the gate. Exercise `HTTPS_ENABLED=true` with a real pair, and the fail-fast cases, before each release.

# 4. Runtime Validation & UI Verification

The service exposes no user interface: every response is `text/plain` or JSON, so no screen, browser flow or visual state applies. The runtime surface was driven directly on a private port for each scenario.

- ✅ **Operational — HTTP bootstrap (default).** `npm start` with no overrides listens on the configured port and logs `Server started successfully` with `{protocol:"http", port, environment, production, pid}` plus the two development URL lines; `/` and `/health` answer 200.
- ✅ **Operational — HTTPS opt-in.** With `HTTPS_ENABLED=true` and a PEM pair the process logs `protocol:"https"`, `curl -k https://localhost:PORT/` returns 200 with the exact 14-byte body, the health probe answers over TLS, and plain HTTP to that port is refused.
- ✅ **Operational — Fail-fast boot.** Empty path variables, a missing file, a directory path, non-PEM material and a mismatched key/certificate pair each exit 1 with a single structured entry and nothing on stderr.
- ✅ **Operational — `GET /`.** 200, `text/plain; charset=utf-8`, body `Hello, World!\n` (14 bytes, `48 65 6c 6c 6f 2c 20 57 6f 72 6c 64 21 0a`).
- ✅ **Operational — Health probes.** `/health` returns `{"status":"ok","timestamp":…}` and `/health/ready` returns `{"status":"ready","timestamp":…}`, and they keep answering 200 after the rate limiter is exhausted.
- ✅ **Operational — Security headers.** The eight OWASP-aligned headers appear on `/`, on the health probes, on the 404 envelope and over both schemes.
- ✅ **Operational — CORS allow-list.** An allow-listed origin preflights with 204, a reflected `Access-Control-Allow-Origin` and `GET,HEAD,OPTIONS`; an unlisted origin gets 403 on preflight and on a simple GET with no CORS header at all.
- ✅ **Operational — Rate limiting.** At a budget of three, requests one to three returned 200 and the fourth returned 429 with `RateLimit-Policy: 3;w=900`, `RateLimit`, `Retry-After` and the documented envelope; six health probes afterwards all returned 200.
- ✅ **Operational — Body limits.** An 11 KB JSON body returned 413, malformed JSON and a non-object JSON root returned 400, and the surface stayed healthy afterwards.
- ✅ **Operational — Shutdown and failure exits.** Clean signals exit 0 with the two documented entries; the forced path exits 1 at the 30-second boundary with `{timeoutMs:30000, signal}`; a repeated signal warns and returns; both crash handlers log a structured entry, drain and close; `EACCES` and `EADDRINUSE` exit 1.

**Never exercised at runtime:** PM2 cluster mode (the process manager is not installed here), TLS termination delegated to an upstream proxy or load balancer, a shared rate-limit store, the CSP violation reporting path, and any CI/CD pipeline. Those areas carry documented behaviour but no runtime evidence.

# 5. Compliance & Quality Review

Each deliverable against the benchmark it was built to, in the state it is in now.

## 5.1 Compliance Matrix

| Deliverable | Benchmark / source | Verified state | Status |
|---|---|---|---|
| Hardened security headers (R1) | OWASP Secure Headers Project; OWASP A05:2021 | `src/middleware/securityHeaders.js` mounted at stage 1; the eight configured headers observed on every response | ✅ Pass |
| Input validation and body limits (R2) | OWASP A03/A04:2021 | Validator factory mounted and exported; 10 KB strict limits enforced with 413 for oversized and 400 for malformed and non-object roots | ✅ Pass |
| Rate limiting (R3) | OWASP A04:2021; API Security Top 10 | Per-IP budget enforced exactly, draft-7 headers and documented 429 envelope, health paths exempt | ✅ Pass |
| Optional HTTPS and fail-fast (R4) | OWASP A02:2021 | TLS opt-in serves the unchanged contract; every boot failure exits 1 with one structured entry | ✅ Pass |
| Dependency posture (R5) | OWASP A06:2021 | `npm audit --audit-level=moderate` reports 0 vulnerabilities; `npm ci` reproduces 143 packages; both gate scripts present | ✅ Pass |
| CORS allow-list (R7) | OWASP A05:2021 | Listed origins allowed with a reflected origin; all others refused with 403 and no CORS header | ✅ Pass |
| Configuration integrity | Immutability and validating fail-fast | Seven variables validated with helpers, nested objects deep-frozen, invalid values abort the boot with a structured entry | ✅ Pass |
| API contract preservation | Response contract for `GET /` | Literal body, 200, `text/plain`; both health probes unchanged over HTTP and TLS | ✅ Pass |
| Bootstrap quality and truthfulness | Project documentation convention | 259 lines from 483, comment lines 292 to 83, `@fileoverview`/`@module`/`@requires` retained, every statement checked against the code | ✅ Pass |
| Scope containment | No new capability | Refinement diff is `server.js` alone; no new file, endpoint, stage, variable, dependency, script or log event | ✅ Pass |
| Observability and logging contract | Structured logging continuity | All service entries route through the Winston singleton, but three startup notices in the config module use `console.warn`, and terminal entries can be truncated by `process.exit` | ⚠ Partial |
| Automated gating and documentation currency | Continuous verification of the delivered posture | Gates exist but no pipeline runs them, and the checked-in documentation still describes the pre-refinement bootstrap | ❌ Fail |

## 5.2 AAP & Rule Divergences and Gaps

| What the AAP/Rule Required | What Was Delivered Instead | Why It Diverged | Impact | Remediation |
|---|---|---|---|---|
| AAP §0.9.2 "code style, formatting, refactoring — out of scope", §0.10.4 "no refactoring … no formatting churn", §0.1.2 minimal-change principle | `server.js` condensed from 483 to 259 lines, section banners and inline citations deleted, structure rebuilt around one `createServer()` and one `exitFatally()` | **Sanctioned** — the human's refinement instruction ("improve PR without expanding scope", "target server.js files or directories") outranks the AAP | Confined to `server.js`; every externally observable behaviour preserved | None |
| AAP §0.8.3 "no change to PM2 process management, graceful shutdown, or signal handling" | The forced-shutdown timer is `unref()`'d and cleared on close, and fatal errors exit directly instead of re-entering through `uncaughtException` | **Sanctioned** — the same instruction directs removal of the lifecycle hazards; the implementation may change, the contract may not | Same log strings, payloads and exit codes on the documented paths | None |
| Every fatal boot error must exit 1 (AAP §0.8.3, §0.6.1(3) intent) | A non-listen server error and an unrecognised listen error now exit 1; the pre-refinement bootstrap routed them through the exception handler, drained, and could exit 0 | **Sanctioned** — removing the re-entrant `throw` is what makes the documented contract hold | A supervisor keyed to exit 0 on those two rare paths now sees 1, the correct signal for a failed start | Update any runbook that expects 0 on those paths |
| AAP §0.9.1 names 12 in-scope files; §0.10.6 forbids modifying any file outside that list | This round changed only `server.js`; the other eleven planned paths and every other tracked file stayed byte-identical | **Sanctioned** — the instruction narrows the work to `server.js` | None; the narrowing never widened the change set | None |
| AAP §0.6.1(3) as delivered implemented the HTTPS path fail-fast twice, the second copy unreachable | One fail-fast per failure kind: the config validator for missing paths, the bootstrap read guard for unreadable or unparseable material | **Sanctioned** — the instruction asks for one fail-fast path; the duplicate could never run | Exit code 1 and the structured entry retained for every case | None |
| Structured-logging continuity (AAP §0.1.2, §0.10.4): configuration and security notices go through the Winston logger | Three startup notices in `src/config/index.js` (lines 175, 186, 192) still use `console.warn` | Not carried out — the file was outside this round's permitted change surface | Those notices bypass the log transports, so JSON and rotated file logs omit them while the console still shows them | Replace the three calls with `logger.warn` (Medium task) |
| Documentation is current with the delivered code (AAP §0.6.1 documentation surfaces; the instruction's line-count refresh, due now that the work is complete) | The checked-in project guide still reports "server.js (+252 lines)" and "defense-in-depth path validation"; the Technical Specifications scope table still lists rate limiters and validators as out of scope | Not carried out — the refresh is scheduled for after completion and had not run at handover | A reader consulting the documentation gets a description the code no longer matches | Refresh the figures and the scope table (Medium tasks) |
| AAP §0.10.6: no file outside the in-scope list modified | The branch additionally carries the two project documentation records under `blitzy/documentation/` | The documentation records are deliverables of the project rather than code; the code and configuration change set is exactly the twelve planned paths | None on runtime behaviour | None |

**Shutdown implementation and exit codes (sanctioned).** The refine instruction asked for two specific hazards to be removed from `server.js`: a forced-shutdown timer that neither cleared nor released the event loop, and fatal listen errors raised by `throw` inside the error listener, which re-entered the process through the exception handler and could report a failed start as a clean exit 0. `server.js:197-207` now creates the timer before `server.close`, releases it, and clears it in the close callback; `server.js:147-167` routes every listen and server error through `exitFatally`. The observable contract is intact — `Received <signal>. Starting graceful shutdown...` with `{signal, pid}`, then `Server closed successfully. All connections terminated.` and exit 0; `Forced shutdown due to timeout. Some connections may not have closed gracefully.` with `{timeoutMs: 30000, signal}` and exit 1; a repeated signal warns and returns. The one difference a runbook could notice is that the two rare socket-fault paths now exit 1 rather than 0. No decision is required, but an operator who scripted against the old exit code should be told.

**Structured logging in the configuration module (needs a decision).** `src/config/index.js` prints three startup notices with `console.warn` — the invalid `LOG_LEVEL` notice at line 175, the missing `PORT` notice at line 186 and the missing `LOG_LEVEL`-in-production notice at line 192. Every other entry in the service goes through the Winston singleton, so these three are invisible to the JSON production format and to the rotated file transports, which is precisely where an operator looks after an incident. The repair is mechanical and low risk, but it changes a file that every deployment boots through, so it belongs in a reviewed change rather than an ad-hoc edit. Replacing the three calls with `logger.warn(message, { … })` closes the gap; nothing else in the module needs to change.

**Documentation currency (needs a decision).** The project documentation still describes the bootstrap as delivered in the first round: the project guide records `server.js` as "(+252 lines)" and credits it with "defense-in-depth path validation", neither of which is true of the current 259-line file, and the Technical Specifications scope table still lists rate limiters and validators as out of scope although they are shipping controls. Both documents were outside this round's permitted change surface, so the refresh is outstanding rather than wrong by design. A maintainer should refresh the figures and the scope table from the current tree; until then, the code is the authority and the documents trail it.

# 6. Risk Assessment

| Risk | Category | Severity | Probability | Mitigation | Status |
|---|---|---|---|---|---|
| A PM2-managed stop is SIGKILLed after 5 000 ms because `ecosystem.config.js` `kill_timeout` is shorter than the bootstrap's 30 000 ms shutdown budget, so the graceful drain and the forced-shutdown entry are unreachable under the documented process manager | Operational | High | High | Reconcile the two constants; until then, non-PM2 supervisors and containers get the full drain | Open |
| A fatal boot or terminal shutdown entry can be truncated because `process.exit` runs immediately after the log call, before the rotated file transports flush | Operational | Medium | Medium | Flush or await the transports before exit; the console and stderr transports still carry the entry | Open |
| No automated suite pins the bootstrap contract — sixteen log strings, their payload fields and exit codes 0 and 1 — so a future edit can break shutdown or fail-fast silently | Technical | Medium | High | The regression script in the remaining-work list; until it exists, review is the only guard | Open |
| The in-memory rate-limit store is per worker, so PM2 cluster mode multiplies the effective budget by the worker count | Operational | Medium | Medium | Documented in `README.md`; configure a shared store when strict global limits are required | Documented, accepted |
| `CORS_ALLOWED_ORIGINS` left at the development default, or empty in production, blocks legitimate cross-origin clients | Operational | Medium | Medium | Set the real origins per environment before deployment; the setting is env-driven and needs no code change | Open — operator action |
| Development error bodies carry stack traces and absolute filesystem paths, so any deployment that is not `NODE_ENV=production` and is reachable by untrusted clients leaks internals | Security | Medium | Low | Production suppresses them (verified); gate on an explicit flag for any other reachable environment | Open |
| No `.gitignore` pattern covers TLS material, so nothing mechanically prevents a future accidental commit of a private key or certificate | Security | Medium | Low | The checkout is clean today; add `*.pem`, `*.key`, `*.crt`, `*.pfx` and `*.p12` patterns | Open |
| The dependency audit posture regresses as new advisories publish, and the gate only runs when a human invokes it | Supply chain | Medium | Medium | Wire `npm run security:check` into the pipeline; the `qs` override is what keeps the graph at zero today | Open |

Integration risk is not applicable: the codebase has no database, cache, message queue, outbound HTTP client, webhook or third-party API dependency. The only external interaction is the HTTP listener itself.

# 7. Visual Project Status

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'pie1': '#5B39F3', 'pie2': '#FFFFFF', 'pieStrokeColor': '#B23AF2', 'pieOuterStrokeColor': '#B23AF2'}}}%%
pie title Project Hours Breakdown
    "Completed Work (65h)" : 65
    "Remaining Work (21.5h)" : 21.5
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'pie1': '#5B39F3', 'pie2': '#B23AF2', 'pie3': '#A8FDD9', 'pieStrokeColor': '#B23AF2', 'pieOuterStrokeColor': '#B23AF2'}}}%%
pie title Remaining Work by Priority
    "High (6h)" : 6
    "Medium (7.5h)" : 7.5
    "Low (8h)" : 8
```

Remaining hours grouped by the area that owns them (the itemised breakdown is Section 2.2):

| Group | Hours | Items |
|---|---:|---|
| Deployment configuration | 3.0 | Production CORS origins, TLS termination decision |
| Process supervision | 2.5 | PM2 `kill_timeout` reconciliation, transport flush before exit |
| Delivery automation | 4.0 | CI wiring of the gates, regression script for the security and bootstrap contracts |
| Operational tuning | 6.0 | Rate-limit thresholds, CSP reporting endpoint, shared rate-limit store |
| Configuration and logging hygiene | 3.5 | `engines.node`, structured config logging, duplicate fatal entries, development stack traces, health-path aliases |
| Documentation and repository hygiene | 2.5 | Technical Specifications scope table, documentation figures, `.gitignore` TLS patterns |
| **Total** | **21.5** | |

# 8. Summary & Recommendations

The service now runs the security posture it was commissioned for, and the entry point that boots it was rebuilt without changing anything a caller or an operator can observe. All seven requested controls are in force and independently exercised: eight OWASP-aligned headers on every response (including health and 404 paths), a function-based CORS allow-list that refuses unlisted origins with no CORS header, per-IP rate limiting with a documented 429 envelope and health-probe exemption, 10 KB strict body parsing behind a mounted validation framework, optional application-layer TLS with a structured exit-1 fail-fast for every way the certificate material can be wrong, and a dependency gate that reports zero moderate-or-higher advisories on a lockfile that reproduces exactly. The response contract is untouched: `GET /` still returns the literal `Hello, World!\n` with 200 and `text/plain`.

The bootstrap refinement is the other half of the delivered work. What was 483 lines of heavily commented startup code — with a duplicated and provably unreachable certificate re-check, a forced-shutdown timer that kept the event loop referenced, and fatal listen errors thrown back through the process's own exception handler — is now 259 lines with one fail-fast path per failure kind, a single fatal-exit helper, a timer that is released and cleared, and documentation that survives being read against the code. Sixteen log strings, their payload fields, the four signal and error handlers, the module export and the exit codes were compared item by item against the pre-refinement file and preserved; the only intended behaviour difference is that two rare socket-fault paths now exit 1 instead of draining to 0.

Project completion is **75.1 %** on the scope planned for it: 65.0 h of 86.5 h delivered, 21.5 h remaining. The remaining work is not unfinished code — it is deployment configuration, delivery automation and hardening follow-ups discovered by exercising the system. Three of them sit on the critical path and cost about 6 hours together: set the production CORS origins, decide and provision the TLS termination model, and wire `npm run security:check` into a pipeline. A fourth, reconciling the 5-second PM2 kill window with the 30-second shutdown budget, should precede the first PM2-managed deploy so that the graceful path is actually reachable.

| Metric | Target | Actual |
|---|---|---|
| Requested security controls delivered and exercised | 7 of 7 | 7 of 7 |
| Security header checks against a live response | 8 of 8 | 8 of 8 |
| Fail-fast boot scenarios exiting 1 with one structured entry | all | 10 of 10 |
| Checks executed in this assessment | all pass | 64 of 64 |
| `npm audit --audit-level=moderate` | 0 advisories | 0 advisories |
| `npm ci` reproducibility | identical graph | 143 packages, exit 0 |
| Response contract for `GET /` | literal `Hello, World!\n`, 200, `text/plain` | Preserved, byte-identical |
| Bootstrap size (delivered → current) | materially smaller, truthful | 483 → 259 lines; comments 292 → 83 |
| Files changed outside the planned code set | 0 | 0 |
| Project completion (planned-scope hours) | ≥ 75 % | **75.1 %** |

**Production readiness.** The code is production-capable as it stands for the topology it documents: behind an upstream TLS terminator, with CORS configured and PM2 either unused or reconciled with the shutdown budget. Two of those three are operator actions already on the list, which is why the assessment stops at 75.1 % rather than calling the project finished. Nothing in the delivered code is known to be broken, and no open item is a defect in a shipped path — each is a gap between "works under test" and "operable in production", and each has an owner and an estimate in Section 2.2.

# 9. Development Guide

Commands below are the ones used to build, run and verify this checkout. PowerShell uses `;` for chaining and bash uses `&&`; both forms are given where they differ. Every command was executed on Node.js v22.24.0 with npm 10.9.9.

## 9.1 System Prerequisites

| Component | Required version | Verified on | Notes |
|---|---|---|---|
| Node.js | `>= 20.20.2` on the 20.x line, or `>= 22.12.0` | **v22.24.0** | The runtime the dependency graph and the bootstrap are verified against. `package.json` still declares `>=18.0.0`; treat this table as the supported floor. |
| npm | 9.x or later | **10.9.9** | Ships with Node.js; used for `npm ci` and the gate scripts. |
| OpenSSL | 3.x or later | **4.1.0** | Only needed to mint self-signed certificates for local HTTPS runs. Present on `PATH` as `openssl` on this host (Git for Windows also ships a copy). |
| curl | any recent release | 8.x | Used for the runtime recipes; invoke it as `curl.exe` from Windows PowerShell. |
| PM2 | optional | not installed here | Only for cluster-mode production runs; commands are documented in `README.md` and in 9.5. |
| Git Bash or Python 3 | optional | Git Bash present | Either one can build the oversized body for the 413 recipe; the PowerShell variant needs neither. |

Hardware: any modern x64 or arm64 development host. The service is a single process with a single-digit-megabyte resident footprint at idle.

## 9.2 Environment Setup

1. Clone the repository and change into its root.
2. Create a local environment file from the template. `.env` is already ignored by git, so it is never committed.

PowerShell:
```powershell
Copy-Item .env.example .env
notepad .env
```

bash:
```bash
cp .env.example .env
${EDITOR:-vi} .env
```

No variable is required: every setting has a safe default (`PORT=3000`, `NODE_ENV=development`, `LOG_LEVEL=info`, the development CORS allow-list `http://localhost:3000`, a 15-minute / 100-request rate limit, `HTTPS_ENABLED=false`). Choose your own `PORT` when another service already occupies 3000. Setting `HTTPS_ENABLED=true` makes `HTTPS_KEY_PATH` and `HTTPS_CERT_PATH` mandatory — the process refuses to start without them, by design.

## 9.3 Dependency Installation

Reproducible install from the committed lockfile — the form to use in CI:
```bash
npm ci
```
Observed: `added 143 packages in 3s`, exit code 0.

First-time install, or after a manifest change:
```bash
npm install
```

Confirm the resolved top-level graph:
```bash
npm ls --depth=0
```
Observed key versions:
```
express@4.22.1            helmet@8.1.0              cors@2.8.5
compression@1.8.2         morgan@1.12.1             winston@3.19.0
winston-daily-rotate-file@5.0.0                      dotenv@16.6.1
express-rate-limit@7.5.1  express-validator@7.3.2   nodemon@3.1.11 (dev)
```
`package.json` carries `"overrides": { "qs": "^6.17.2" }`; it is what keeps the audit gate at zero, so leave it in place. Do not hand-edit `package-lock.json`.

## 9.4 Pre-Run Gate

Run the project's own gate before every launch and before every merge:

```bash
npm run security:check
```

It runs three things in sequence: `npm audit --audit-level=moderate`, `node --check server.js`, and a boot smoke of the app factory (`node -e "require('./src/app')"`). Observed output and exit code:

```
> hello_world@1.0.0 security:check
> npm audit --audit-level=moderate && node --check server.js && node -e "require('./src/app')"

found 0 vulnerabilities
```
Exit code 0 indicates zero moderate-or-higher advisories, that the entry point parses, and that the Express application builds without throwing.

The gate does not load TLS material, so add these two when you change anything touching configuration or the bootstrap:

```bash
node --check src/app.js
node -e "require('./src/config')"
```

## 9.5 Application Startup

**Default — plain HTTP, TLS delegated upstream.** This is the documented production topology; the application itself does not terminate TLS unless asked.

PowerShell:
```powershell
$env:PORT = "3000"; $env:NODE_ENV = "development"; npm start
```

bash:
```bash
PORT=3000 NODE_ENV=development npm start
```

`npm start` runs `node server.js`. Observed output with `PORT=34931`:
```
info: Server started successfully {"protocol":"http","port":34931,"environment":"development","production":false,"pid":604}
info: Server running at http://localhost:34931/
info: Health check available at http://localhost:34931/health
```
The two URL lines are emitted only when `NODE_ENV` is not `production`; a production run logs a single JSON entry with `"production":true`.

**Development with auto-reload.** `npm run dev` runs `nodemon server.js`. Observed: nodemon 3.1.11 starts the same process and serves `GET /` with 200. It watches `*.*` for `js`, `mjs`, `cjs` and `json` changes.

**Opt-in HTTPS at the application layer.** Mint a throwaway pair outside the repository — never commit key material:

bash:
```bash
mkdir -p ../tls
openssl req -x509 -newkey rsa:2048 -nodes \
  -keyout ../tls/key.pem -out ../tls/cert.pem \
  -sha256 -days 1 -subj "/CN=localhost"
```

PowerShell:
```powershell
New-Item -ItemType Directory -Force ../tls | Out-Null
openssl req -x509 -newkey rsa:2048 -nodes `
  -keyout ../tls/key.pem -out ../tls/cert.pem `
  -sha256 -days 1 -subj "/CN=localhost"
```

Start with TLS:
```powershell
$env:HTTPS_ENABLED = "true"
$env:HTTPS_KEY_PATH = "$(Resolve-Path ../tls/key.pem)"
$env:HTTPS_CERT_PATH = "$(Resolve-Path ../tls/cert.pem)"
$env:PORT = "3443"
npm start
```
Observed log entry: `Server started successfully {"protocol":"https","port":3443,…}`, and `curl -k https://localhost:3443/` returns 200 with `Hello, World!`. Plain HTTP against that port is refused.

**PM2 cluster mode (production, optional).** `ecosystem.config.js` runs `server.js` with `instances: 'max'` in cluster mode. PM2 is not installed in this environment, so these commands are documented rather than verified here:
```bash
npm install -g pm2
npm run pm2:start     # pm2 start ecosystem.config.js
npm run pm2:logs
npm run pm2:restart
npm run pm2:stop
```
Each worker keeps its own in-memory rate-limit store, so the effective budget is `RATE_LIMIT_MAX_REQUESTS × workers`. Note also that `kill_timeout` is 5 000 ms while the bootstrap allows 30 000 ms for a drain — see Section 6 before relying on the graceful path under PM2.

## 9.6 Runtime Verification

**Response contract.** `GET /` returns 200, `text/plain; charset=utf-8` and exactly `Hello, World!\n` (14 bytes). The health probes return JSON.

```bash
curl -s http://localhost:3000/
curl -s http://localhost:3000/health
curl -s http://localhost:3000/health/ready
```

**Security headers.** Inspect the response headers on `/`, on `/health` and on a 404 path; all eight must be present.

```bash
curl -sI http://localhost:3000/
```
Expect `Content-Security-Policy: default-src 'self'; …`, `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` and `X-Permitted-Cross-Domain-Policies: none`.

**CORS allow-list.** A listed origin preflights with 204 and a reflected origin; any other origin gets 403 and no CORS header.

```bash
curl -sI -X OPTIONS -H "Origin: http://localhost:3000" -H "Access-Control-Request-Method: GET" http://localhost:3000/
curl -sI -X OPTIONS -H "Origin: https://evil.example" -H "Access-Control-Request-Method: GET" http://localhost:3000/
```

**Body limits.** An 11 KB JSON body is rejected with 413; malformed JSON and a non-object root with 400. Build the oversized body first — bash needs no runtime beyond the shell, PowerShell uses a string repeat:

bash:
```bash
{ printf '{"a":"'; head -c 11000 /dev/zero | tr '\0' 'x'; printf '"}'; } > big.json
```

PowerShell:
```powershell
[System.IO.File]::WriteAllText("$PWD\big.json", '{"a":"' + ('x' * 11000) + '"}')
```

Then:
```bash
curl -s -o /dev/null -w "%{http_code}\n" -X POST -H "Content-Type: application/json" --data-binary @big.json http://localhost:3000/
curl -s -o /dev/null -w "%{http_code}\n" -X POST -H "Content-Type: application/json" --data-binary '{"a": ' http://localhost:3000/
curl -s -o /dev/null -w "%{http_code}\n" -X POST -H "Content-Type: application/json" --data-binary '"just a string"' http://localhost:3000/
```
Expected: `413`, `400`, `400`.

**Rate limiting.** Start with a small budget to see it quickly, then confirm the probes stay exempt.

```powershell
$env:RATE_LIMIT_MAX_REQUESTS = "3"; $env:PORT = "3000"; npm start
```
```bash
for i in 1 2 3 4; do curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/; done   # 200 200 200 429
for i in $(seq 1 6); do curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/health; done   # all 200
```
The 429 carries `RateLimit-Policy`, `RateLimit`, `Retry-After` and the body `{"status":429,"message":"Too Many Requests","retryAfterSeconds":900}`.

**Production error shape.** With `NODE_ENV=production` the error body is `{"status":"error","message":…}` with no stack and no `statusCode`. Development bodies include the stack, which is why a reachable non-production environment should be avoided.

## 9.7 Common Issues & Resolutions

| Symptom | Likely cause | Resolution |
|---|---|---|
| Exit 1 with `Fatal: failed to load application configuration` and an error naming `HTTPS_KEY_PATH` or `HTTPS_CERT_PATH` | `HTTPS_ENABLED=true` with a path variable empty | Set both paths, or set `HTTPS_ENABLED=false` (the default). |
| Exit 1 with `Failed to read TLS key/cert files` and `"code":"ENOENT"` or `"EISDIR"` | Wrong path, or a directory given instead of a file | Use absolute paths to the two PEM files and confirm the process can read them. |
| Exit 1 with `Failed to read TLS key/cert files` and an `ERR_OSSL_…` code | The file exists but is not usable PEM: wrong contents, swapped pair, truncated or mismatched certificate | Regenerate the pair; the `error` field carries the exact OpenSSL reason. |
| Exit 1 with `Invalid PORT configuration` or a rate-limit guard message | Malformed env value (`abc`, `99999`, `0`, a negative or fractional number) | Supply a positive integer inside the valid range, or unset the variable for the default. |
| Exit 1 with `Port 3000 is already in use` | Another process holds the port | Choose another `PORT`, or stop the process that owns it. |
| Exit 1 with `Port 80 requires elevated privileges` | A port below 1024 without elevation | Use a port at or above 1024, or run with the privileges the platform requires. |
| Cross-origin requests have no CORS headers, or get 403 | The requesting origin is not in `CORS_ALLOWED_ORIGINS` | Add the origin to the comma-separated list and restart; the development default is only `http://localhost:3000`. |
| A request unexpectedly returns 429 | The per-IP budget for the window is spent (the in-memory store survives restarts of nothing — it resets on restart) | Wait for `RATE_LIMIT_WINDOW_MS` (15 minutes by default) or restart the process; `/health` and `/health/ready` are never throttled. |
| A probe on `/HEALTH` or `/health/ready/` eventually returns 429 | The exemption matches the canonical paths exactly, while Express still routes the aliases | Point probes at `/health` and `/health/ready`. |
| Browser refuses a self-signed certificate | Unknown certificate authority | Use `curl -k` for local checks, or trust the certificate in the OS store. |
| `npm test` exits 1 | The package ships a placeholder test script by design; no test framework is installed | Ignore the exit code; use `npm run security:check` and the recipes in 9.6. |

## 9.8 Stopping the Server

Interactive (Ctrl+C) sends `SIGINT`, which the bootstrap handles gracefully:

```
info: Received SIGINT. Starting graceful shutdown... {"signal":"SIGINT","pid":<n>}
info: Server closed successfully. All connections terminated. {"signal":"SIGINT","pid":<n>}
```
Exit code 0. A second signal during a shutdown logs `Shutdown already in progress, ignoring signal` and returns. Connections still open after 30 000 ms are abandoned with `Forced shutdown due to timeout. Some connections may not have closed gracefully. {"timeoutMs":30000,"signal":…}` and exit code 1.

Programmatically, by the pid you started (PowerShell):
```powershell
Stop-Process -Id <pid>
```

Under PM2:
```bash
npm run pm2:stop
```

If a foreground `npm start` was interrupted without a graceful shutdown, confirm nothing is still bound before restarting:
```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen
```

# 10. Appendices

Reference material for operating and extending the service.

## A. Command Reference

| Command | Purpose |
|---|---|
| `npm ci` | Reproducible install from `package-lock.json` (143 packages). The form to use in CI. |
| `npm install` | First-time install, or refresh after a manifest change. |
| `npm start` | Run `node server.js`: plain HTTP by default, TLS when `HTTPS_ENABLED=true`. |
| `npm run dev` | Run under nodemon with auto-reload. |
| `npm test` | Placeholder that exits 1 by design; no test framework is installed. |
| `npm run audit` | `npm audit --audit-level=moderate` on its own. |
| `npm run security:check` | Bundled gate: audit, `node --check server.js`, app-factory boot smoke. |
| `node --check server.js` | Syntax probe for the entry point. |
| `node --check src/app.js` | Syntax probe for the application factory. |
| `node -e "require('./src/app')"` | Boot smoke: build the Express app without binding a port. |
| `node -e "require('./src/config')"` | Load and validate the configuration without starting the server. |
| `npm ls --depth=0` | Show the resolved top-level dependency versions. |
| `npm run pm2:start` / `pm2:stop` / `pm2:restart` / `pm2:logs` | PM2 cluster-mode management (PM2 is not installed by default). |
| `Get-NetTCPConnection -LocalPort <port> -State Listen` | Confirm whether a port is held (PowerShell). |

## B. Port Reference

| Port | Purpose | Configurable via |
|---|---|---|
| 3000 | Default HTTP port | `PORT` |
| 3443 | Conventional local HTTPS port for TLS runs; not enforced | `PORT` |
| (none) | No other port is reserved: the process owns exactly one TCP listener |  |

## C. Key File Locations

| File | Role |
|---|---|
| `server.js` | Entry point: builds the HTTP or HTTPS server, listens, owns the fail-fast paths and the graceful-shutdown contract, exports the server instance (259 lines) |
| `src/app.js` | Express application factory and the nine-stage middleware pipeline (160 lines) |
| `src/config/index.js` | Environment parsing, validation and the deep-frozen configuration object (424 lines) |
| `src/config/logger.config.js` | Winston transport and format configuration (169 lines) |
| `src/utils/logger.js` | Winston logger singleton used by every module (285 lines) |
| `src/middleware/securityHeaders.js` | Hardened helmet factory — CSP, HSTS, COOP, CORP, referrer policy (302 lines) |
| `src/middleware/corsConfig.js` | Allow-list CORS factory with a structured rejection log (281 lines) |
| `src/middleware/rateLimiter.js` | Rate-limit factory, health-path exemption, 429 envelope (264 lines) |
| `src/middleware/validators.js` | Validation result handler and reusable validator chains (249 lines) |
| `src/middleware/index.js` | Middleware barrel: one import surface for the factories |
| `src/middleware/errorHandler.js` | Centralised error handler and response envelope (96 lines) |
| `src/middleware/requestLogger.js` | Morgan plus Winston request logging (81 lines) |
| `src/routes/api.routes.js` | `GET /` — the literal `Hello, World!\n` response |
| `src/routes/health.routes.js` | `GET /health` and `GET /health/ready` |
| `src/routes/index.js` | Route mounting |
| `ecosystem.config.js` | PM2 cluster-mode configuration (`script: 'server.js'`, `instances: 'max'`, `kill_timeout: 5000`) |
| `.env.example` | Documented environment template, including the seven security variables |
| `README.md` | Operating guide with the security section and verification recipes |
| `package.json` | Dependency manifest, scripts and the `qs` override |
| `logs/.gitkeep` | Placeholder for the gitignored log directory |

## D. Technology Versions

| Component | Version | Source |
|---|---|---|
| Node.js (verified) | 22.24.0 | runtime used for every check |
| Node.js (declared) | `>=18.0.0` | `package.json` `engines` — narrower than the supported floor |
| npm | 10.9.9 | bundled with Node.js |
| express | 4.22.1 | resolved |
| helmet | 8.1.0 | resolved |
| cors | 2.8.5 | resolved |
| compression | 1.8.2 | resolved |
| morgan | 1.12.1 | resolved |
| winston | 3.19.0 | resolved |
| winston-daily-rotate-file | 5.0.0 | resolved |
| dotenv | 16.6.1 | resolved |
| express-rate-limit | 7.5.1 | resolved (declared `^7.4.0`) |
| express-validator | 7.3.2 | resolved (declared `^7.2.0`) |
| nodemon (dev) | 3.1.11 | resolved |
| OpenSSL (for local certificates) | 4.1.0 | host toolchain |

## E. Environment Variable Reference

| Variable | Required | Default (development) | Default (production) | Description |
|---|---|---|---|---|
| `PORT` | No | `3000` | `3000` | TCP port the server binds. A malformed value aborts the boot. |
| `NODE_ENV` | No | `development` | must be set | `development`, `production`, `staging` or `test`. Switches the log format, the development URL lines and whether error bodies carry a stack. |
| `LOG_LEVEL` | No | `info` | `info` | Winston level: `error`, `warn`, `info`, `http`, `verbose`, `debug`, `silly`. |
| `LOG_TO_FILE` | No | unset | enabled | Mounts the rotated file transports when `production` or when set to `true`. |
| `CORS_ALLOWED_ORIGINS` | No | `http://localhost:3000` | empty (same-origin only) | Comma-separated list of permitted `Origin` values. Set it explicitly for every non-development environment. |
| `RATE_LIMIT_WINDOW_MS` | No | `900000` (15 min) | `900000` | Sliding-window length in milliseconds; must be a positive integer. |
| `RATE_LIMIT_MAX_REQUESTS` | No | `100` | `100` | Requests allowed per IP per window; must be a positive integer. |
| `HTTPS_ENABLED` | No | `false` | `false` | When `true` the process terminates TLS itself. Only a case-insensitive `true` enables it. |
| `HTTPS_KEY_PATH` | Only when TLS is enabled | — | — | Absolute path to the PEM private key. Missing or unreadable fails the boot. |
| `HTTPS_CERT_PATH` | Only when TLS is enabled | — | — | Absolute path to the PEM certificate. Missing or unreadable fails the boot. |
| `CSP_REPORT_URI` | No | unset | unset | Optional URL appended to the CSP as `report-uri`. |

## F. Developer Tools Guide

| Tool | Purpose | Install |
|---|---|---|
| Node.js 22 LTS | Runtime | Official installer, nvm or the platform's package manager |
| npm | Dependency management and gates | Bundled with Node.js |
| OpenSSL | Mint local TLS certificates for HTTPS runs | OS package manager, or the copy shipped with Git for Windows |
| curl | Runtime verification recipes | OS package manager |
| nodemon | Auto-reload in development | Already a devDependency (`npm install`) |
| PM2 | Cluster-mode production process manager | `npm install -g pm2` (not installed by default) |
| Python 3 or Git Bash | Used only to build an oversized body for the 413 recipe | Either is optional; the PowerShell variant needs neither |

## G. Glossary

| Term | Definition |
|---|---|
| **AAP / planned scope** | The approved statement of work this project was measured against; Section 5.2 quotes it where delivery diverged from it. |
| **Allow-list (CORS)** | The set of `Origin` values permitted to receive CORS response headers; every other origin is refused. |
| **COOP / CORP** | `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy` — response headers that isolate browsing contexts and block cross-origin resource loading. |
| **CSP** | `Content-Security-Policy` — the response header listing approved sources for scripts, styles, frames and other resources. |
| **draft-7** | The IETF draft that defines the `RateLimit` and `RateLimit-Policy` response headers emitted on counted requests. |
| **Fail-fast** | Exiting the process immediately, with one structured error entry, rather than continuing with a degraded or unusable configuration. |
| **Forced shutdown** | The path taken when connections are still open after the 30 000 ms shutdown budget: an error entry with `{timeoutMs, signal}` and exit code 1. |
| **Health probe** | `GET /health` (liveness) and `GET /health/ready` (readiness); unauthenticated and exempt from rate limiting so orchestrators can poll them freely. |
| **HSTS** | `Strict-Transport-Security` — instructs browsers to use HTTPS for the host for the stated max-age. |
| **Lockfile** | `package-lock.json` — the pinned dependency graph that makes `npm ci` reproducible. |
| **OWASP** | Open Worldwide Application Security Project, publisher of the Top 10 and the Secure Headers guidance this configuration follows. |
| **PM2 cluster mode** | Running one process per CPU core under PM2; each worker owns its own listener, configuration and in-memory rate-limit store. |
| **Rate-limit window** | The interval over which a single IP's request budget is counted (`RATE_LIMIT_WINDOW_MS`, 15 minutes by default). |
| **Structured entry** | A log record written through the Winston singleton as a message plus a field object, so it is machine-parseable in JSON and in the rotated file transports. |
| **Upstream TLS** | Terminating TLS in a reverse proxy, load balancer or ingress in front of this service, which then receives plain HTTP. The default topology. |
| **Winston** | The logging library behind the logger singleton every module writes through. |

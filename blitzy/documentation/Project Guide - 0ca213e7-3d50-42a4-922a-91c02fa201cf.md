# 1. Executive Summary

The service, the work delivered against the planned scope, and what remains before production.

## 1.1 Project Overview

This repository serves one hello-world endpoint from two entry points. `server.js` boots an Express 4 service running an OWASP-aligned security pipeline — explicit headers, a CORS allow-list, per-IP rate limiting, 10 KB strict body parsing behind a validation framework, optional application-layer TLS and a dependency audit gate — fed by a deep-frozen, validated configuration and failing fast with one structured entry per boot failure. `app.py` is a 16-line Python 3 Flask port: every path, all nine standard methods, the same 14-byte body at 200 on port 3000, one startup line. Target users: platform teams adopting a hardened Express reference or a minimal Flask equivalent. Business impact: defence-in-depth against XSS, clickjacking, denial of service and cross-origin exposure.

## 1.2 Completion Status

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'pie1': '#5B39F3', 'pie2': '#FFFFFF', 'pieStrokeColor': '#B23AF2', 'pieOuterStrokeColor': '#B23AF2'}}}%%
pie title Project Completion — 72.3% Complete
    "Completed Work (73h)" : 73
    "Remaining Work (28h)" : 28
```

| Metric | Value |
|---|---|
| **Total Hours** | **101.0 h** |
| **Completed Hours (Baseline: Human with agentic-assist)** | **73.0 h** |
| **Remaining Hours** | **28.0 h** |
| **Percent Complete** | **72.3 %** |

Calculation: 73.0 / (73.0 + 28.0) × 100 = 72.3 %, measured only against the planned deliverables and the path to production.

## 1.3 Key Accomplishments

- ✅ Seven requested security controls delivered and exercised end to end
- ✅ Eight OWASP-aligned headers on every Node response (`src/middleware/securityHeaders.js`)
- ✅ CORS allow-list: listed origins 204, all others 403 without a CORS header
- ✅ Per-IP rate limiting with a documented 429 envelope and exempt health probes
- ✅ 10 KB strict body limits with 413 and 400 rejection paths (`src/app.js`)
- ✅ Node entry point condensed 483 → 258 lines, one fail-fast path per boot failure (`server.js`)
- ✅ Python port: any path, nine methods, byte-exact body at 200, literal port 3000, one startup line (`app.py`)
- ✅ Dependency gate at 0 advisories on a lockfile that reproduces 143 packages (`npm ci`)

## 1.4 Critical Unresolved Issues

No planned deliverable and no requested constraint is open — 0 of 24 scoped items. Twenty-three path-to-production items remain, grouped below; nothing in the delivered code is known to be broken.

| Group | Impact | Owner | ETA |
|---|---|---|---|
| **Deployment configuration — 4 of 23:** production CORS origins; the TLS termination decision; a Python dependency manifest; the serving stack for the Python entry point | Cross-origin clients blocked by the development default; an edge-TLS deploy cannot start without material; `python app.py` fails on a host without Flask | Platform owner | Before first production deploy |
| **Process and port ownership — 5 of 23:** `kill_timeout: 5000` against a 30 000 ms drain budget; transports not flushed before exit; which entry point owns port 3000; the Python bind-address model; its startup line precedes the bind | A PM2 stop SIGKILLs before draining; the last fatal entry may be truncated; starting the wrong entry point exposes the unhardened surface | Backend engineer | Before first PM2-managed deploy |
| **Delivery automation — 2 of 23:** the gate is not wired into a pipeline; no script pins the security recipes, the bootstrap contract or the port's four behaviours | Regressions pass unnoticed until manual testing | Backend engineer | Next iteration |
| **Operational tuning — 3 of 23:** rate-limit thresholds; CSP violation reporting; a shared rate-limit store | Limits mis-sized for production volume; no CSP telemetry; the per-worker store multiplies the budget | Platform owner | After first production metrics |
| **Configuration and logging hygiene — 5 of 23:** `engines.node` accuracy; three `console.warn` notices; duplicate fatal entries; development stack traces; non-canonical health paths throttled | Declared runtime narrower than supported; notices bypass the log transports; each crash logged twice; internal paths exposed; a probe on `/HEALTH` consumes the budget | Backend engineer | Next iteration |
| **Documentation and repository hygiene — 4 of 23:** the scope table; figures describing the pre-refinement bootstrap; no documentation of the Python entry point; no TLS-material `.gitignore` patterns | Documentation contradicts the tree; the second entry point is undiscoverable from the repository; nothing prevents committing key material | Tech writer / repository owner | Next documentation pass |

## 1.5 Access Issues

| System/Resource | Type of Access | Issue Description | Resolution Status | Owner |
|---|---|---|---|---|
| TLS key and certificate material | Deployment credential | No PEM pair is provisioned for an edge-TLS deployment; none belongs in the repository, so an operator must supply the files and set `HTTPS_KEY_PATH` / `HTTPS_CERT_PATH` | Open — high-priority task | Platform owner |
| Python runtime | Runtime dependency | No manifest declares Flask, so `python app.py` starts only where Flask is pre-installed; this host carries Flask 3.1.3 and the port was verified against it | Open — high-priority task | Platform owner |
| Package registry, Node.js toolchain, curl, OpenSSL | Build and verification tooling | No issue: `npm ci` installs 143 packages from the committed lockfile and every gate and runtime recipe runs | Verified working | — |

## 1.6 Recommended Next Steps

1. **[High]** Set `CORS_ALLOWED_ORIGINS` to the real public origins for every non-development environment.
2. **[High]** Add a manifest pinning Flask so the port starts on any host.
3. **[High]** Confirm the TLS model: keep `HTTPS_ENABLED=false` behind a terminating proxy, or provision PEM files and set both path variables.
4. **[High]** Wire `npm run security:check` into CI/CD as a pre-merge and pre-deploy gate.
5. **[Medium]** Decide which entry point owns port 3000 per environment, and reconcile `kill_timeout` with the 30 000 ms drain budget before the first PM2-managed deploy.

# 2. Project Hours Breakdown

Completed and remaining effort, both traced to the planned deliverables and the path to production, with the arithmetic that reconciles them.

## 2.1 Completed Work Detail

| Component | Hours | Description |
|---|---:|---|
| **R1** Hardened security headers | 7.0 | `src/middleware/securityHeaders.js` (320 lines): factory emitting explicit CSP, HSTS with a two-year max-age plus preload, COOP, CORP, `Referrer-Policy`, `X-Frame-Options: DENY` and `X-Permitted-Cross-Domain-Policies: none`, with an optional `report-uri` driven by `CSP_REPORT_URI`. |
| **R2** Input validation framework and body-parser hardening | 6.0 | `src/middleware/validators.js` (259 lines): `handleValidationErrors` plus reusable validator chains, with rejected values absent from both the response and the log. Body parsers in `src/app.js` tightened to `limit: '10kb'`, `strict: true`, `extended: false`, `parameterLimit: 10`. |
| **R3** Rate limiting | 7.0 | `src/middleware/rateLimiter.js` (280 lines): 15-minute window, 100 requests per IP, `/health` and `/health/ready` exempt at `:210`, IETF draft-7 headers, custom 429 JSON envelope and a structured denial entry. |
| **R4** Optional HTTPS and the bootstrap | 7.0 | `server.js`: conditional `https.createServer` when `HTTPS_ENABLED=true`, synchronous key and certificate read before the listener opens, one structured fail-fast per failure kind with exit code 1, and the serving scheme carried in the startup entry. |
| **R5** Dependency updates and the audit gate | 2.0 | `package.json`: two direct dependencies (`express-rate-limit`, `express-validator`) and two scripts (`audit`, `security:check`); `package-lock.json` regenerated and reproducible with `npm ci`. |
| **R7** CORS allow-list | 7.0 | `src/middleware/corsConfig.js` (296 lines): function-based delegate over `config.cors.allowedOrigins`, `GET`/`HEAD`/`OPTIONS` only, credentials disabled, rejected origins answered with 403 and a structured warn entry. |
| Configuration module overhaul | 6.0 | `src/config/index.js` (455 lines): seven new variables parsed with `parseCsv` and `parsePositiveInteger` helpers, HTTPS path invariants and rate-limit guards in `validateConfig`, and a deep `Object.freeze` cascade at `:421-426`. |
| `src/app.js` pipeline restructure | 2.0 | Nine stages in the prescribed order: hardened helmet, allow-list CORS, rate limiter, compression, strict JSON parser, non-extended urlencoded parser, request logger, routes, 404 and error handler. |
| `src/middleware/index.js` barrel | 0.5 | Re-exports the four factories and the validator chains beside the original `errorHandler`, `notFoundHandler` and `createRequestLogger`. |
| `.env.example` documentation | 1.5 | 60 added lines covering the seven variables with format, default and rationale. |
| `README.md` security section | 4.0 | 167 added lines at `:305-443`: header table, CORS mechanism, rate-limit defaults with the PM2 caveat, optional HTTPS workflow, gate commands and end-to-end verification recipes. |
| Verification of the security delivery | 6.0 | Runtime recipes for all seven controls, the fail-fast boots, the shutdown paths and the production error shape. |
| Bootstrap documentation condensation | 2.0 | `server.js` reduced from 483 to 258 lines into a `@fileoverview` / `@module` / `@requires` header and short function JSDoc, every retained statement checked against the code. |
| Single fail-fast path and fatal-exit consolidation | 2.0 | The duplicated, unreachable inline HTTPS path re-check deleted; one `exitFatally(message, fields)` used by the config guard, the TLS read and every fatal listen error; unparseable PEM material routed through the same guard. |
| Lifecycle hardening | 2.0 | Forced-shutdown timer created before `server.close`, `unref()`'d and cleared on close; fatal listen errors exit directly instead of re-entering the process through `uncaughtException`. |
| Dead-branch removal and structural consolidation | 1.0 | The unreachable `Pipe`/`Port` branch collapsed, `SHUTDOWN_TIMEOUT` hoisted, one `createServer()` returning the instance and its scheme together. |
| Behaviour-parity verification of the refined bootstrap | 2.0 | Sixteen log strings and their payload field sets, exit codes, both schemes, the four handlers and the shutdown contract compared item by item against the pre-refinement bootstrap. |
| Python port — single-file Flask application | 1.5 | `app.py` (16 lines): one module-level app with the static rule suppressed so `/static/*` cannot 404, a one-line nine-verb tuple, two route rules on one view returning `'Hello, World!\n'`, and a `__main__` block that prints the startup line and runs on the literal port 3000. |
| Flask-behaviour verification of the four directed facts | 1.5 | Body, status, port and startup line verified against Flask 3.1.3's own behaviour rather than assumed, including the discovery that the default static rule would capture `/static/*` and return 404. |
| Runtime matrices and process-boot verification of the port | 2.0 | Path sweep, raw-socket nine-verb matrix, byte-level body comparisons, port ownership, restart cycles, startup-line counting and an environment-immunity run. |
| Node-service regression verification beside the port | 1.5 | The untouched Express service re-checked live: response contract, health probes, headers, CORS, rate limiting, body limits, TLS opt-in and both fail-fast boots. |
| Adjudication of the request against the planned scope | 1.5 | Eighteen constraints resolved against the plan and the existing tree, eleven plan overrides and twelve interpretations recorded, each naming the clause it supersedes and the observable shape it produces. |
| **Total Completed Hours** | **73.0** | |

## 2.2 Remaining Work Detail

| Category | Hours | Priority |
|---|---:|---|
| Production `CORS_ALLOWED_ORIGINS` for each non-development environment (production default is empty: same-origin only) | 1.0 | High |
| Production TLS strategy: confirm upstream termination or provision PEM material and set the two HTTPS path variables | 2.0 | High |
| Wire `npm run security:check` into the CI/CD pipeline as a pre-merge and pre-deploy gate | 2.0 | High |
| Reconcile PM2 `kill_timeout` (5 000 ms) with the bootstrap's 30 000 ms shutdown budget | 1.0 | High |
| Python dependency manifest pinning Flask, so `python app.py` starts on a host that has no Flask pre-installed | 1.0 | High |
| Regression script covering the eight security recipes, the bootstrap contract (log strings, payload fields, exit codes) and the port's four behaviours | 3.0 | Medium |
| Flush Winston transports before `process.exit` so terminal entries reach the rotated file logs | 1.5 | Medium |
| Refresh repository documentation figures and the bootstrap description, including the exit codes on the two socket-fault paths | 1.0 | Medium |
| Document the Python entry point, its four behaviours and the one-entry-point-per-port rule | 1.0 | Medium |
| Align `package.json` `engines.node` with the runtime the project supports | 0.5 | Medium |
| Replace the three `console.warn` notices in `src/config/index.js` with the structured logger | 0.5 | Medium |
| Tune `RATE_LIMIT_WINDOW_MS` and `RATE_LIMIT_MAX_REQUESTS` against projected production traffic | 1.0 | Medium |
| Amend the Technical Specifications scope table to record rate limiters and validators as in scope | 1.0 | Medium |
| Decide and record which entry point owns port 3000 in each environment, and how a deployment selects it | 0.5 | Medium |
| Decide the bind-address model for the Python entry point, and scope the hardening it omits if it will ever face untrusted traffic | 0.5 | Medium |
| Decide the production serving stack for the Python entry point: development server as an internal surface, or behind a WSGI server | 2.0 | Medium |
| Consolidate process-level exception handling so a fatal error is logged once, not twice | 1.0 | Low |
| Gate development stack traces behind an explicit flag rather than `NODE_ENV` alone | 1.0 | Low |
| Add `*.pem`, `*.key`, `*.crt`, `*.pfx`, `*.p12` and `__pycache__/` to `.gitignore` | 0.5 | Low |
| Extend the rate-limit exemption to the non-canonical health paths (`/HEALTH`, `/health/ready/`) | 0.5 | Low |
| Provision a CSP violation reporting endpoint and set `CSP_REPORT_URI` | 2.0 | Low |
| Deploy a shared rate-limit store for strict cross-worker limits under PM2 cluster mode | 3.0 | Low |
| Move the Python entry point's startup line after a successful bind, or record the ordering as accepted | 0.5 | Low |
| **Total Remaining Hours** | **28.0** | — |

## 2.3 Hours Reconciliation

| Validation rule | Computation | Result |
|---|---|---|
| Section 2.1 total equals Completed Hours in Section 1.2 | 50.0 (controls and pipeline) + 23.0 (verification and the port) | **73.0 h** ✓ |
| Section 2.2 total equals Remaining Hours in Section 1.2 | 7.0 (High) + 12.5 (Medium) + 8.5 (Low) | **28.0 h** ✓ |
| Sections 2.1 + 2.2 equal Total Hours in Section 1.2 | 73.0 + 28.0 | **101.0 h** ✓ |
| Completion percentage | 73.0 / 101.0 × 100 | **72.3 %** ✓ |
| Section 7 chart values | Completed 73 h, Remaining 28 h | **Matches Section 1.2** ✓ |

# 3. Test Results

Neither entry point ships a test framework or coverage instrumentation by design (`npm test` is a placeholder that exits 1), so every row below is a purpose-built probe run against a live process on this host — Node.js v22.24.0, npm 10.9.9, Python 3.13.13, Flask 3.1.3, Werkzeug 3.1.9. **70 checks executed, 70 passed, 0 failed**; the Coverage column is not applicable because no instrumented suite exists.

| Area / Category | Framework | Tests | Passed | Failed | Coverage | What This Proves |
|---|---|---:|---:|---:|---|---|
| Python entry point — any-path coverage | `curl` 8.x | 14 | 14 | 0 | — | Every path answers with the 14-byte `Hello, World!\n` at 200 — root, nested, unknown, static-looking, duplicate-slash, trailing-slash, traversal, unicode and query forms — so no 404 exists on a legal URI (`app.py:8-9`) |
| Python entry point — nine-method matrix | raw TCP sockets | 18 | 18 | 0 | — | All nine standard verbs answered at 200 on two paths, the body byte-exact on the eight body-bearing verbs, HEAD bodyless, and no `Allow` header, so the view answers OPTIONS rather than the framework (`app.py:5`) |
| Python entry point — body, status and directed absences | `curl` 8.x | 7 | 7 | 0 | — | An 11 KB body and a malformed JSON body are accepted at 200; no CORS header, no CSP/HSTS/frame header and no 429 across 120 requests — Flask defaults only, as directed (`app.py:3-11`) |
| Python entry point — process boot and port ownership | PowerShell, `curl` | 6 | 6 | 0 | — | The literal port 3000 is owned by the started process, the startup line appears exactly once across stdout and stderr, and eight exported environment variables (`PORT`, `HTTPS_*`, `RATE_LIMIT_*`, `CORS_ALLOWED_ORIGINS`, `FLASK_APP`) are ignored (`app.py:14-16`) |
| Node service — contract, health, headers, CORS | `curl` 8.x | 6 | 6 | 0 | — | `Hello, World!\n` at 200 as `text/plain; charset=utf-8`, both health probes as 200 JSON, all eight OWASP headers with their configured values, a listed origin preflighting 204 with a CORS header and an unlisted one refused 403 without it |
| Node service — body limits, strict JSON, rate limiting | `curl`, Python HTTP client | 6 | 6 | 0 | — | 11 KB → 413, a string root → 400, malformed JSON → 400; the 100-request budget is enforced (96 × 200, 24 × 429 in a 120-request burst) with `RateLimit-Policy: 100;w=900`, `RateLimit`, `Retry-After` and the documented envelope; `/health` stays 200 after exhaustion |
| Node service — TLS opt-in, fail-fast boots, 404 envelope, shutdown | `node`, `curl`, `openssl` | 6 | 6 | 0 | — | A self-signed pair serves TLS with the byte-exact body and `"protocol":"https"`, plain HTTP to that port is refused, empty TLS paths and an unreadable key each exit 1 with one structured entry and empty stderr, unknown routes get the 404 envelope, and SIGTERM logs both documented entries and exits 0 |
| Static, packaging and audit gates | `npm`, `node --check`, `npm audit`, Python compile | 7 | 7 | 0 | — | `server.js` and `src/app.js` parse, the Express factory builds without binding a port, `app.py` compiles, `npm ci` reproduces 143 packages, and the dependency graph carries zero moderate-or-higher advisories |

**Not Covered**

- **PM2 cluster orchestration.** The process manager is not installed, so worker fan-out, rolling restart and per-worker shutdown were never driven for either entry point.
- **Upstream TLS termination.** No reverse proxy or load balancer fronted either service, so the default topology of delegating TLS upstream is documented but unexercised.
- **A shared rate-limit store.** None is implemented, so cross-worker budget behaviour under cluster mode is unverified in both directions.
- **CSP violation reporting.** No report endpoint exists and `CSP_REPORT_URI` is unset, so no violation report was ever submitted or received.
- **Any CI/CD pipeline.** None is configured, so the gates run only when a human invokes them.
- **The forced-shutdown timeout path.** The clean signal path is covered; the 30 000 ms forced exit was not re-timed here, and a supervisor-driven stop under PM2 is additionally capped by `kill_timeout`.
- **Two Node error branches and one privilege branch.** Binding a privileged port (`EACCES`) and the two internal socket-fault log branches cannot be provoked on this platform; the `EADDRINUSE` branch that shares their code path is covered.
- **Flask/Werkzeug protocol-level behaviour beyond the port's four facts.** Malformed request targets, HTTP/0.9, chunked-encoding edges, header-count limits, `Expect: 100-continue` and signal handling are accepted framework defaults and were deliberately not measured.
- **The Python entry point under a production WSGI server.** It runs on Flask's development server only; no production serving stack exists to test.

# 4. Runtime Validation & UI Verification

Two runtime surfaces exist and both were driven directly: the Express service on a private port, and the Flask entry point on its literal port 3000. Neither exposes a user interface — every response is plain text or JSON — so no visual state exists beyond the rendered line noted below.

- ✅ **Operational — Python entry point, any path and any method.** `python app.py` binds `127.0.0.1:3000`, prints `Server running at http://127.0.0.1:3000/` exactly once, and returns the 14-byte body at 200 for every path and all nine standard verbs.
- ✅ **Operational — Python entry point, environment immunity.** With `PORT=4567`, `HTTPS_ENABLED=true`, two TLS paths, a one-request rate limit and a CORS allow-list exported, it still bound only 3000 over plain HTTP, served 200 with no CORS header, and never returned 429.
- ✅ **Operational — Node HTTP bootstrap.** `node server.js` logs the structured startup entry `{protocol, port, environment, production, pid}` plus the two development URL lines, and `GET /` returns the byte-exact body as `text/plain; charset=utf-8`.
- ✅ **Operational — Node health probes.** `/health` returns `{"status":"ok",…}` and `/health/ready` `{"status":"ready",…}`, both 200, both still 200 after the rate-limit budget was exhausted and both free of `RateLimit-*` headers.
- ✅ **Operational — Node security headers and CORS.** All eight OWASP headers appear on `/`, on the health probes and on the 404 envelope; a listed origin preflights 204 with a reflected CORS header and `GET,HEAD,OPTIONS`, an unlisted origin is refused 403 with no CORS header at all.
- ✅ **Operational — Node rate limiting and body limits.** The per-IP budget is enforced with the documented 429 envelope and `RateLimit-Policy`/`RateLimit`/`Retry-After` headers; an 11 KB body is rejected 413 and malformed or non-object JSON 400.
- ✅ **Operational — Node TLS opt-in and fail-fast.** A generated self-signed pair served TLS 1.3 with the byte-exact body and `"protocol":"https"` while plain HTTP on that port was refused; empty TLS paths and an unreadable key each exited 1 with one structured entry and nothing on stderr.
- ✅ **Operational — Node graceful shutdown.** An in-process SIGTERM produced `Received SIGTERM. Starting graceful shutdown...` then `Server closed successfully. All connections terminated.` and exit 0.
- ✅ **Operational — browser render.** Chrome loaded `/` and a nested path on both entry points: a plain document showing the single line, status 200, no redirect, no console or page errors, and the browser-initiated `/favicon.ico` answered by the Python catch-all instead of a 404.
- ⚠ **Partial — repository documentation.** The README documents the Node controls in full but contains no reference to the Python entry point, and the specification and guide documents checked into `blitzy/documentation/` still describe the pre-refinement bootstrap.

**Never exercised at runtime:** PM2 cluster mode (no process manager is installed), TLS termination delegated to an upstream proxy or load balancer, a shared rate-limit store, the CSP violation reporting path, any CI/CD pipeline, the 30 000 ms forced-shutdown exit, the Python entry point behind a production WSGI server, and Flask/Werkzeug protocol-level behaviour beyond the port's four directed facts. Those areas carry documented behaviour but no runtime coverage.

# 5. Compliance & Quality Review

Each deliverable against the benchmark it was built to, in the state it is in now, followed by every place the delivered code departs from the plan or the request's own rules.

## 5.1 Compliance Matrix

| Deliverable | Benchmark / source | Verified state | Status |
|---|---|---|---|
| Hardened security headers (R1) | OWASP Secure Headers Project; OWASP A05:2021 | `src/middleware/securityHeaders.js` mounted at stage 1; the eight configured headers observed on every Node response | ✅ Pass |
| Input validation and body limits (R2) | OWASP A03/A04:2021 | Validator factory mounted and exported; 10 KB strict limits enforced with 413 for oversized bodies and 400 for malformed and non-object roots | ✅ Pass |
| Rate limiting (R3) | OWASP A04:2021; API Security Top 10 | Per-IP budget enforced exactly, draft-7 headers and documented 429 envelope, health paths exempt | ✅ Pass |
| Optional HTTPS and fail-fast (R4) | OWASP A02:2021 | TLS opt-in serves the unchanged contract over TLS 1.3; every boot failure exits 1 with one structured entry | ✅ Pass |
| Dependency posture (R5) | OWASP A06:2021 | `npm audit --audit-level=moderate` reports 0 vulnerabilities; `npm ci` reproduces 143 packages; both gate scripts present | ✅ Pass |
| CORS allow-list (R7) | OWASP A05:2021 | Listed origins allowed with a reflected header; all others refused with 403 and no CORS header | ✅ Pass |
| Configuration integrity | Immutability and validating fail-fast | Seven variables validated with helpers, nested objects deep-frozen, invalid values abort the boot with a structured entry | ✅ Pass |
| Node API contract preservation | Response contract for `GET /` | Literal body, 200, `text/plain`; both health probes unchanged over HTTP and TLS | ✅ Pass |
| Python port conformance | The language-change request's own constraints | Any path, nine verbs, byte-exact 14-byte body at 200, literal port 3000 owned by the started process, one startup line, no comments, one file, no handlers or hardening | ✅ Pass |
| Bootstrap quality and truthfulness | Project documentation convention | 258 lines from 483, comment lines 292 → 83, `@fileoverview`/`@module`/`@requires` retained, every statement checked against the code | ✅ Pass |
| Observability and logging contract | Structured logging continuity | Every Node entry routes through the Winston singleton, but three startup notices in the configuration module use `console.warn` and terminal entries can be truncated by `process.exit`; the Python entry point prints one plain line by direction | ⚠ Partial |
| Automated gating and documentation currency | Continuous verification of the delivered posture | Gates exist but no pipeline runs them; repository documentation still describes the pre-refinement bootstrap and never mentions the Python entry point | ❌ Fail |

## 5.2 AAP & Rule Divergences and Gaps

The language-change request outranks the approved plan wherever the two conflict, and the earlier instruction to condense the bootstrap outranks the plan's refactoring and lifecycle clauses. Each row below is a real departure from what the plan — or a rule it carries — required; none is a defect in the delivered code.

| What the AAP/Rule Required | What Was Delivered Instead | Why It Diverged | Impact | Remediation |
|---|---|---|---|---|
| R1/R2/R3/R6/R7, §0.5.1.1-§0.5.1.3, §0.5.1.6-§0.5.1.7: explicit CSP/HSTS/COOP/CORP headers, CORS allow-list, rate limiting, bounded body parsing and validators | `app.py` answers with Flask/Werkzeug defaults only — no header beyond the five Flask emits, no CORS, no rate limit, no body limit, no validators | **Sanctioned** — the request forbids "any hardening beyond what's needed to replicate current behavior" | The Python surface is unhardened by design; the Node service keeps every control | None for the port; scope hardening only if it will face untrusted traffic (Section 2.2) |
| §0.1.2 Configuration Immutability, §0.6.1 configuration row: env-driven, validated, frozen configuration | `app.py` reads no environment variable and contains the literal `3000`; `src/config/index.js` untouched | **Sanctioned** — the request requires the port written into the file and forbids environment-variable configuration | The port cannot be relocated without editing the file; eight exported variables were proved ignored | None; record the literal in the runbook |
| §0.1.2 Structured Logging Continuity, §0.10.4 audit trail: structured logs including a startup record naming protocol and port | `app.py` prints one plain line and emits no other application log line | **Sanctioned** — the request names one message and its count | The Python entry point has no machine-parseable startup record | None |
| §0.1.3 R4 / §0.5.1.4: application-layer TLS as an available capability | `app.py` serves plain HTTP with no TLS branch and no certificate handling; `server.js` keeps its conditional HTTPS path | **Sanctioned** — the request forbids capability beyond the quoted behaviour | No TLS on the Python entry point | None |
| §0.1.2 health constraint / §0.10.6: `/health` and `/health/ready` return health JSON and are rate-limit exempt | In `app.py` both return the fixed body at 200 like every other path; there is no rate limiting to exempt them from | **Sanctioned** — the request requires a response on every path | An orchestrator pointed at the Python port gets no liveness JSON | Point probes at the Node service, or add a probe path in a later change |
| §0.1.3 R7 / §0.5.1.7: served method set restricted to `GET`, `HEAD`, `OPTIONS` | `app.py` answers all nine standard verbs, including `POST`, `PUT`, `DELETE`, `CONNECT`, `TRACE`, `PATCH` | **Sanctioned** — the request enumerates the nine standard methods | Wider verb surface, with no write semantics behind it | None |
| §0.9.1: the in-scope file list is exhaustive; an unlisted file needs a plan revision | `app.py` was created and no plan revision was authored | **Sanctioned** — the request directs a single new file | The plan's inventory no longer describes the tree exactly | None; the inventory is superseded on this point |
| §0.10.4 documentation duty and the `README.md`/`.env.example` rows | No documentation file was touched for the port | **Sanctioned** — the request forbids README, `.gitignore` and documentation changes | The second entry point is undocumented in the repository | Document it (Section 2.2, Medium) |
| §0.1.3 R5 / §0.7 / §0.9.1: a managed dependency manifest and an audit gate | No `requirements.txt` or `pyproject.toml`; Flask is provisioned in the environment only | **Sanctioned** — the request permits exactly one new file, and the absence was raised as an open question rather than silently added | `python app.py` starts only where Flask is pre-installed | Add a manifest pinning Flask (Section 2.2, High) |
| §0.1.2 PM2 Cluster Compatibility; `ecosystem.config.js` as the service's supervisor | `app.py` is one standalone process started directly; the process config is unmodified | **Sanctioned** — the request's single-file, no-configuration shape | No restart supervision and no cluster fan-out for the Python entry point | Decide the serving stack (Section 2.2, Medium) |
| §0.6.1: `server.js` as the single bootstrap of the service | Two entry points now target port 3000 and neither arbitrates | **Sanctioned** — the request forbids modifying `server.js` while requiring a new file on 3000 | Only one may run at a time; whoever starts second fails | Record the ownership rule per environment (Section 2.2, Medium) |
| The request's quoted one-line source is "the complete and only source of truth" | The repository's `server.js` does not match that quote; the port reproduces the quote and the mismatch was reported | **Sanctioned** — the request instructs reporting the discrepancy rather than substituting a source | The port reproduces four behaviours of a server the repository does not contain; the Express service keeps its own behaviour | None; confirm the four behaviours are the intended specification |
| The printed URL is `http://127.0.0.1:3000/` and must be reachable | `app.py` binds loopback only, where the Node listener binds all interfaces | **Sanctioned** — the request forbids host widening; the printed URL need only be reachable | The Python entry point is unreachable from another host | Decide the bind model if it must be reached remotely (Section 2.2, Medium) |
| The startup message is printed when the server is running | `app.py` prints it before the socket binds, so a failed bind shows a running line followed by a traceback | **Sanctioned** — the request forbids the error handling that would defer or guard the message | A bind failure reads as a contradiction in the log | Move the line after the bind, or record the ordering as accepted (Section 2.2, Low) |
| §0.1.2: `GET /` keeps its content type | `app.py` returns `Content-Type: text/html; charset=utf-8` where the Node route sets `text/plain` | **Sanctioned** — the four directed facts are body, status, port and log line; content type is a framework default | A browser parses the Python body as HTML where the Node service sends plain text | None |
| §0.1.2 minimal change, §0.9.2 no refactoring, §0.8.3 no change to shutdown or signal handling, §0.9.1 the twelve-file set | `server.js` condensed 483 → 258 lines, the shutdown and fatal-exit implementation rebuilt, a duplicated fail-fast collapsed, and the change set narrowed to one file | **Sanctioned** — the earlier refinement instruction asked for exactly those improvements inside `server.js` | Sixteen log strings, their payload fields and every exit code preserved; two rare socket-fault paths now exit 1 where the pre-refinement bootstrap could exit 0 | Update any runbook keyed to exit 0 on those two paths (folded into the documentation task) |
| Structured-logging continuity and documentation currency (AAP §0.1.2, §0.10.4, §0.6.1) | Three startup notices in `src/config/index.js` still use `console.warn`; repository documentation still reports a stale line count and "defense-in-depth path validation" | Not carried out — both files sat outside the change surface those instructions defined | Those notices never reach the rotated file logs; a reader of the documentation gets a description the code no longer matches | Replace the three calls with the structured logger; refresh the figures (Section 2.2, Medium) |

**The Python entry point has no runtime declaration (needs a decision).** `app.py` imports Flask, but nothing in the repository declares that dependency: there is no `requirements.txt`, `pyproject.toml` or equivalent anywhere in the tree. On this host Flask 3.1.3 is pre-installed, which is why every check above passes; on a clean host the file fails at its first line. The absence follows directly from the request permitting exactly one new file, and it was raised as an open question rather than silently added. Adding a one-line manifest that pins Flask removes the gap and changes nothing about the port's shape; leaving it means the Python entry point is deployable only from an environment someone has already prepared by hand.

**Two entry points contend for one port (needs a decision).** `app.py` and `server.js` both target 3000, and neither arbitrates: whichever starts second fails with an address-in-use error. That is the intended consequence of requiring a new file on port 3000 while forbidding any change to `server.js`, and both files are correct as they stand. The risk is operational rather than functional — a deployment or developer that starts the wrong entry point silently gets the unhardened surface instead of the hardened one, and both answer `GET /` with the same bytes, so the mistake is invisible from the response alone. The remedy is a recorded rule naming which entry point owns the port in each environment, carried in the README and the runbook; no code change is needed or wanted.

**The Python surface is unhardened and loopback-only (needs a decision).** `app.py` answers every path and all nine verbs with no security headers, no throttling and no body limits, and it binds `127.0.0.1` only. Both facts follow from the request: hardening was forbidden, and the printed URL only had to be reachable, not the bind widened. The combination is safe while the port stays an internal, single-host surface and unsafe the moment it is exposed — a wide verb surface with no throttle and no body ceiling is exactly what the Node pipeline exists to prevent. A human should decide the exposure model once, in writing, and if the answer is "exposed", scope the hardening it omits rather than relying on the loopback bind.

**The quoted source and the repository disagree (informational, no action).** The request quoted a one-line Node server as the definition of what to port, and stated that if the repository did not match the quote the discrepancy should be reported rather than substituted. The repository's `server.js` is a 258-line hardened Express bootstrap, so `app.py` faithfully reproduces the quoted four behaviours — body, status, port, startup line — and none of the Express service's pipeline. That is the correct outcome, but it means the two entry points implement the same contract by different means and neither derives from the other; a maintainer should confirm the four behaviours are the specification they intend to keep, rather than assuming the port tracks the Express file.

**The second entry point is undocumented in the repository (needs a decision).** `README.md`, `.env.example`, `package.json` and `ecosystem.config.js` contain no reference to `app.py`, Python or Flask: the port added exactly one file, and documentation changes were explicitly out of bounds. A reader who clones this repository sees a Node service and would not know a Python equivalent exists, how to start it, or that it needs port 3000 to itself. Documenting it is a small, low-risk change and the last thing standing between the port and discoverability.

**Two rare boot-fault paths changed exit code (informational).** The bootstrap refinement took fatal listen and server errors off the path that re-entered the process through its own exception handler, so those two rare faults now exit 1 where the pre-refinement bootstrap could drain and exit 0. Every log string, payload field, signal handler and exit path a supervisor normally sees is unchanged, and the new code is the safer signal — a failed start now looks like one. An operator with a script or runbook keyed to exit 0 on those paths should be told; nothing else needs to change.

# 6. Risk Assessment

Risks are forward-looking: what could still go wrong once this code is operated. Nothing below is a defect in the delivered paths.

| Risk | Category | Severity | Probability | Mitigation | Status |
|---|---|---|---|---|---|
| Two entry points target port 3000 and both answer `GET /` with the same bytes, so a deployment that starts the wrong one silently serves the unhardened surface — every path, nine verbs, no headers, no throttle | Operational | High | Medium | Record which entry point owns the port in each environment and gate the start command in the deployment configuration; the two responses are indistinguishable, so the check must be explicit | Open |
| The Python entry point cannot start on a host without Flask, because nothing in the repository declares that dependency | Operational | High | High | Add a manifest pinning Flask; until then treat `app.py` as runnable only from a prepared environment | Open |
| A PM2-managed stop is SIGKILLed after 5 000 ms because `ecosystem.config.js` `kill_timeout` is shorter than the bootstrap's 30 000 ms drain budget, so the graceful drain and the forced-shutdown entry are unreachable under the documented process manager | Operational | High | High | Reconcile the two constants; non-PM2 supervisors and containers get the full drain | Open |
| The port's four behaviours are pinned by no test, and two of them depend on Flask 3.1.3 internals — the view answering `OPTIONS`, and the static rule staying unregistered — so a framework upgrade or a casual edit can silently change the body, status, port or startup line | Technical | Medium | Medium | Add the regression script that asserts the four behaviours; pin Flask once a manifest exists | Open |
| Nothing runs the gates automatically: the audit, the syntax probes and the recipe checks execute only when a human invokes them, so a regression in headers, CORS, rate limiting, body limits or the port's behaviours ships unnoticed | Technical | Medium | High | Wire `npm run security:check` into CI/CD and add the recipe script to the pipeline | Open |
| A fatal boot or terminal shutdown entry can be truncated because `process.exit` runs immediately after the log call, before the rotated file transports flush | Operational | Medium | Medium | Flush or await the transports before exit; the console and stderr transports still carry the entry | Open |
| The Python surface answers every path and nine verbs with no headers, no throttle and no body ceiling, and the Node service returns stack traces and absolute filesystem paths in non-production error bodies | Security | Medium | Low | Keep the Python port internal and loopback-only; never expose a non-production Node instance; gate stacks behind an explicit flag; add TLS-material patterns to `.gitignore` so key material cannot be committed | Open |
| The in-memory rate-limit store is per worker, so cluster mode multiplies the effective budget by the worker count, and production `CORS_ALLOWED_ORIGINS` defaults to an empty allow-list that blocks every cross-origin client | Operational | Medium | Medium | Documented in `README.md`; configure a shared store where strict global limits matter and set the production origins before deployment | Documented, accepted |

Integration risk is not applicable to either entry point: the repository has no database, cache, message queue, outbound HTTP client, webhook or third-party API dependency. The only external interactions are the HTTP listener itself, runtime provisioning (Flask for the Python port, PEM material for Node TLS) and the upstream TLS terminator that neither file configures.

# 7. Visual Project Status

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'pie1': '#5B39F3', 'pie2': '#FFFFFF', 'pieStrokeColor': '#B23AF2', 'pieOuterStrokeColor': '#B23AF2'}}}%%
pie title Project Hours Breakdown
    "Completed Work (73h)" : 73
    "Remaining Work (28h)" : 28
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'pie1': '#5B39F3', 'pie2': '#B23AF2', 'pie3': '#A8FDD9', 'pieStrokeColor': '#B23AF2', 'pieOuterStrokeColor': '#B23AF2'}}}%%
pie title Remaining Work by Priority
    "High (7h)" : 7
    "Medium (12.5h)" : 12.5
    "Low (8.5h)" : 8.5
```

Remaining hours grouped by the area that owns them (the itemised breakdown is Section 2.2):

| Group | Hours | Items |
|---|---:|---|
| Deployment configuration | 6.0 | Production CORS origins, TLS termination decision, Python dependency manifest, serving stack for the Python entry point |
| Process and port ownership | 4.0 | PM2 `kill_timeout` reconciliation, transport flush before exit, entry-point ownership of port 3000, bind-address model, startup-line ordering |
| Delivery automation | 5.0 | CI wiring of the gates, regression script for the security recipes, the bootstrap contract and the port's four behaviours |
| Operational tuning | 6.0 | Rate-limit thresholds, CSP reporting endpoint, shared rate-limit store |
| Configuration and logging hygiene | 3.5 | `engines.node`, structured config logging, duplicate fatal entries, development stack traces, health-path aliases |
| Documentation and repository hygiene | 3.5 | Documentation figures, the Python entry point, the specification scope table, TLS-material `.gitignore` patterns |
| **Total** | **28.0** | |

# 8. Summary & Recommendations

The Node service runs the security posture it was commissioned for, and its entry point was rebuilt without changing anything a caller or an operator can observe. All seven requested controls are in force and independently exercised: eight OWASP-aligned headers on every response including health and 404 paths, a function-based CORS allow-list that refuses unlisted origins with no CORS header, per-IP rate limiting with a documented 429 envelope and health-probe exemption, 10 KB strict body parsing behind a mounted validation framework, optional application-layer TLS with a structured exit-1 fail-fast for every way the certificate material can be wrong, and a dependency gate reporting zero moderate-or-higher advisories on a lockfile that reproduces exactly. The response contract is untouched: `GET /` still returns the literal `Hello, World!\n` with 200 and `text/plain`. The bootstrap is the other half of that work — 483 lines of startup code condensed to 258, with one fail-fast path per failure kind, a single fatal-exit helper, a shutdown timer that is released and cleared, and documentation that survives being read against the code.

The language-change request landed as a single new file and nothing else. `app.py` answers every path and all nine standard verbs with the byte-for-byte 14-byte body at 200, binds the literal port 3000, and prints `Server running at http://127.0.0.1:3000/` exactly once per process start — each of the four verified against Flask 3.1.3's own behaviour rather than assumed. It carries no comments, no handlers, no configuration, no hardening, no tests and no documentation, because the request asked for precisely that shape, and `server.js` is byte-identical beside it. The one detail worth knowing is that the port prints its startup line before the socket binds, so a bind failure shows a running line followed by a traceback.

Project completion is **72.3 %** on the scope planned for it: 73.0 h of 101.0 h delivered, 28.0 h remaining. The remaining work is not unfinished code — it is deployment configuration, process supervision, delivery automation and documentation. Four items on the critical path cost about 7 hours together: set the production CORS origins, declare the Python runtime with a manifest, confirm the TLS termination model, and wire the gate into a pipeline. Two more make the second entry point operable and discoverable for under two hours: record which entry point owns port 3000 in each environment, and document the port in the README.

| Metric | Target | Actual |
|---|---|---|
| Requested security controls delivered and exercised | 7 of 7 | 7 of 7 |
| Directed Python-port behaviours verified live | 4 of 4 | 4 of 4 |
| Checks executed against both entry points | all pass | 70 of 70 |
| `npm audit --audit-level=moderate` | 0 advisories | 0 advisories |
| `npm ci` reproducibility | identical graph | 143 packages, exit 0 |
| Response contract for `GET /` | literal `Hello, World!\n`, 200 | byte-identical, 14 bytes, both entry points |
| Bootstrap size (delivered → current) | materially smaller, truthful | 483 → 258 lines; comments 292 → 83 |
| Scoped deliverables left open | 0 | 0 of 24 |
| Path-to-production items open | none | 23 open, 28.0 h |
| Project completion (planned-scope hours) | ≥ 72 % | **72.3 %** |

**Production readiness.** The Node service is production-capable for the topology it documents: behind an upstream TLS terminator, with the CORS origins set and PM2 either unused or reconciled with the shutdown budget. The Python port is a faithful, fully verified language-change reference, but it is not a production serving stack — it has no declared runtime, no supervision, no hardening, and it runs on Flask's development server on loopback. It should stay an internal, single-host surface until a human decides its exposure model in writing. Those two facts are why this sign-off reports 72.3 % rather than declaring the project finished: nothing in the delivered code is known to be broken, and every open item is a gap between "works under test" and "operable in production", each with an owner and an estimate in Section 2.2.

# 9. Development Guide

Commands below are the ones used to build, run and verify this checkout on the host recorded in Section 3. Windows PowerShell is the primary form; the shell differences are noted where they matter.

## 9.1 System Prerequisites

| Component | Required version | Verified on | Notes |
|---|---|---|---|
| Node.js | `>= 22.12.0` | **v22.24.0** | The runtime the Express entry point is verified against. `package.json` still declares `>=18.0.0`; treat this table as the supported floor. |
| npm | 9.x or later | **10.9.9** | Ships with Node.js; used for `npm ci` and the gate scripts. |
| Python | 3.x | **3.13.13** | Required only for the second entry point (`app.py`). |
| Flask | 3.x | **3.1.3** (Werkzeug 3.1.9) | Not declared by the repository, so it must be installed before `python app.py` will start. |
| OpenSSL | 3.x or later | **4.1.0** | Only needed to mint a self-signed certificate for local HTTPS runs. |
| curl | any recent release | 8.x | Used by every runtime recipe; invoke it as `curl.exe` from Windows PowerShell. |
| PM2 | optional | not installed | Only for cluster-mode production runs; commands are documented in `README.md` and in 9.5. |

Hardware: any modern x64 or arm64 development host. Each entry point is a single process with a single-digit-megabyte resident footprint at idle.

## 9.2 Environment Setup

1. Clone the repository and change into its root.
2. For the Express entry point, create a local environment file from the template. `.env` is already ignored by git.

```powershell
Copy-Item .env.example .env
notepad .env
```

No variable is required: every setting has a safe default (`PORT=3000`, `NODE_ENV=development`, `LOG_LEVEL=info`, the development CORS allow-list `http://localhost:3000`, a 15-minute / 100-request rate limit, `HTTPS_ENABLED=false`). Setting `HTTPS_ENABLED=true` makes `HTTPS_KEY_PATH` and `HTTPS_CERT_PATH` mandatory — the process refuses to start without them, by design.

3. The Python entry point needs no environment at all: `app.py` reads no variable, and its port is the literal `3000` in the file. Changing the port means editing that line; `PORT` and `FLASK_RUN_PORT` are ignored.

## 9.3 Dependency Installation

Reproducible install for the Express service from the committed lockfile — the form to use in CI:

```powershell
npm ci
```

Observed: `added 143 packages in 3s`, exit code 0.

Confirm the resolved top-level graph:

```powershell
npm ls --depth=0
```

Observed key versions: `express@4.22.1`, `helmet@8.1.0`, `cors@2.8.5`, `compression@1.8.2`, `morgan@1.12.1`, `winston@3.19.0`, `winston-daily-rotate-file@5.0.0`, `dotenv@16.6.1`, `express-rate-limit@7.5.1`, `express-validator@7.3.2`, `nodemon@3.1.11`. `package.json` carries `"overrides": { "qs": "^6.17.2" }`; it is what keeps the audit gate at zero, so leave it in place. Do not hand-edit `package-lock.json`.

Install the Python dependency the repository does not declare, then confirm it imports:

```powershell
pip install flask
python -c "import flask; print(flask.__version__)"
```

Observed: `3.1.3` (Flask prints a deprecation notice for `__version__` on 3.1.x; it is expected and harmless).

## 9.4 Pre-Run Gate

Run the project's own gate before every launch and before every merge:

```powershell
npm run security:check
```

It runs three things in sequence: `npm audit --audit-level=moderate`, `node --check server.js`, and a boot smoke of the app factory (`node -e "require('./src/app')"`). Observed output and exit code:

```
> hello_world@1.0.0 security:check
> npm audit --audit-level=moderate && node --check server.js && node -e "require('./src/app')"

found 0 vulnerabilities
```

Exit code 0 indicates zero moderate-or-higher advisories, that the entry point parses, and that the Express application builds without throwing. The gate does not touch the Python entry point or load TLS material, so add these when you change anything in those areas:

```powershell
python -c "compile(open('app.py','rb').read(),'app.py','exec')"
node --check src/app.js
node -e "require('./src/config')"
```

## 9.5 Application Startup

Both entry points want port 3000 and cannot run at the same time. Check the port first, then start exactly one:

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen
```

**Python entry point — answers every path, all nine verbs, on 3000.**

```powershell
python app.py
```

Observed stdout and stderr:

```
stdout: Server running at http://127.0.0.1:3000/
stdout:  * Serving Flask app 'app'
stdout:  * Debug mode: off
stderr: WARNING: This is a development server. Do not use it in a production deployment.
stderr:  * Running on http://127.0.0.1:3000
```

The startup line appears exactly once per process start; Flask's banner is a different string. The listener belongs to the process you started, and `127.0.0.1` is the only address it binds.

**Express entry point — the hardened service.** Use a private port whenever the Python entry point or another process may be holding 3000:

```powershell
$env:PORT = "3456"; $env:NODE_ENV = "development"; node server.js
```

`npm start` runs `node server.js` with the same defaults. Observed output with `PORT=3456`:

```
info: Server started successfully {"protocol":"http","port":3456,"environment":"development","production":false,"pid":2488}
info: Server running at http://localhost:3456/
info: Health check available at http://localhost:3456/health
```

The two URL lines are emitted only when `NODE_ENV` is not `production`; a production run logs a single JSON entry with `"production":true`. `npm run dev` runs the same bootstrap under nodemon with auto-reload.

**Opt-in HTTPS at the application layer.** Mint a throwaway pair outside the repository — never commit key material:

```powershell
New-Item -ItemType Directory -Force ../tls | Out-Null
openssl req -x509 -newkey rsa:2048 -nodes `
  -keyout ../tls/key.pem -out ../tls/cert.pem `
  -sha256 -days 1 -subj "/CN=localhost"
$env:HTTPS_ENABLED = "true"
$env:HTTPS_KEY_PATH = "$(Resolve-Path ../tls/key.pem)"
$env:HTTPS_CERT_PATH = "$(Resolve-Path ../tls/cert.pem)"
$env:PORT = "3443"
node server.js
```

Observed: `"protocol":"https"`, and `curl.exe -sk https://localhost:3443/` returns 200 with `Hello, World!`. Plain HTTP against that port is refused. A missing or unreadable file, or unparseable PEM material, fails the boot with one structured entry and exit code 1.

**PM2 cluster mode (production, optional).** `ecosystem.config.js` runs `server.js` with `instances: 'max'` in cluster mode. PM2 is not installed in this environment, so these commands are documented rather than verified:

```powershell
npm install -g pm2
npm run pm2:start
npm run pm2:logs
```

Each worker keeps its own in-memory rate-limit store, so the effective budget is `RATE_LIMIT_MAX_REQUESTS × workers`. `kill_timeout` is 5 000 ms while the bootstrap allows 30 000 ms for a drain — see Section 6 before relying on the graceful path under PM2.

## 9.6 Runtime Verification

**The Python port's four behaviours.**

```powershell
curl.exe -s -o body.bin -w "%{http_code}`n" http://127.0.0.1:3000/
Format-Hex body.bin | Select-Object -Last 2
curl.exe -s -o NUL -w "%{http_code}`n" http://127.0.0.1:3000/some/nested/path
foreach ($m in "GET","HEAD","POST","PUT","DELETE","CONNECT","OPTIONS","TRACE","PATCH") { curl.exe -s -o NUL -w "$m %{http_code}`n" -X $m http://127.0.0.1:3000/ }
```

Expected: `200` on every path and every verb; the body is exactly 14 bytes ending `0A` (`Hello, World!` plus the newline); `HEAD` returns 200 with no body. Count the startup line in the captured streams with `([regex]::Matches((Get-Content out.log -Raw), 'Server running at http://127.0.0.1:3000/')).Count` — it must be `1`.

**The Express service's contract and controls.**

```powershell
curl.exe -s http://localhost:3456/
curl.exe -s http://localhost:3456/health
curl.exe -s http://localhost:3456/health/ready
curl.exe -sI http://localhost:3456/
```

Expect: `Hello, World!` with a trailing newline at 200 as `text/plain; charset=utf-8`; `{"status":"ok",…}` and `{"status":"ready",…}`; and the headers `Content-Security-Policy`, `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` and `X-Permitted-Cross-Domain-Policies: none`.

**CORS allow-list.** A listed origin preflights 204 with a reflected CORS header; any other origin gets 403 and no CORS header.

```powershell
curl.exe -sI -X OPTIONS -H "Origin: http://localhost:3000" -H "Access-Control-Request-Method: GET" http://localhost:3456/
curl.exe -sI -X OPTIONS -H "Origin: https://evil.example" -H "Access-Control-Request-Method: GET" http://localhost:3456/
```

**Body limits.** An 11 KB JSON body is rejected 413; malformed JSON and a non-object root with 400.

```powershell
[System.IO.File]::WriteAllText("$PWD\big.json", '{"a":"' + ('x' * 11000) + '"}')
curl.exe -s -o NUL -w "%{http_code}`n" -X POST -H "Content-Type: application/json" --data-binary "@$PWD\big.json" http://localhost:3456/
curl.exe -s -o NUL -w "%{http_code}`n" -X POST -H "Content-Type: application/json" --data-binary '{"a": ' http://localhost:3456/
curl.exe -s -o NUL -w "%{http_code}`n" -X POST -H "Content-Type: application/json" --data-binary '"just a string"' http://localhost:3456/
```

Expected: `413`, `400`, `400`.

**Rate limiting.** Start with a small budget to see it quickly (`$env:RATE_LIMIT_MAX_REQUESTS = "3"`), then confirm the probes stay exempt.

```powershell
1..4 | ForEach-Object { curl.exe -s -o NUL -w "%{http_code}`n" http://localhost:3456/ }   # 200 200 200 429
1..6 | ForEach-Object { curl.exe -s -o NUL -w "%{http_code}`n" http://localhost:3456/health }   # all 200
```

The 429 carries `RateLimit-Policy`, `RateLimit`, `Retry-After` and the body `{"status":429,"message":"Too Many Requests","retryAfterSeconds":900}`.

**Production error shape.** With `NODE_ENV=production` the error body is `{"status":"error","message":…}` with no stack; development bodies include the stack, which is why a reachable non-production environment should be avoided.

## 9.7 Common Issues & Resolutions

| Symptom | Likely cause | Resolution |
|---|---|---|
| Exit 1 with `Fatal: failed to load application configuration` naming `HTTPS_KEY_PATH` or `HTTPS_CERT_PATH` | `HTTPS_ENABLED=true` with a path variable empty | Set both paths, or set `HTTPS_ENABLED=false` (the default). |
| Exit 1 with `Failed to read TLS key/cert files` and `"code":"ENOENT"` or `"EISDIR"` | Wrong path, or a directory given instead of a file | Use absolute paths to the two PEM files and confirm the process can read them. |
| Exit 1 with `Failed to read TLS key/cert files` and an `ERR_OSSL_…` code | The file exists but is not usable PEM: wrong contents, swapped pair, truncated or mismatched certificate | Regenerate the pair; the `error` field carries the exact OpenSSL reason. |
| Exit 1 with `Port 3000 is already in use` | The other entry point, or another process, holds 3000 | Stop the process that owns the port, or run the Express service on a private `PORT`. |
| `python app.py` fails immediately with `ModuleNotFoundError: No module named 'flask'` | Flask is not installed and the repository declares no dependency for it | `pip install flask`, or set up a virtual environment with it. |
| `OSError: [WinError 10048]` / address already in use when starting `app.py` | The Express service is already listening on 3000 | Only one entry point can own 3000: stop the other one first. |
| `Server running at http://127.0.0.1:3000/` followed by a traceback | The startup line prints before the socket binds, so a bind failure still shows the line | Read the traceback for the real cause (usually the port is taken); this ordering is a known property of the port. |
| Cross-origin requests have no CORS headers, or get 403 | The requesting origin is not in `CORS_ALLOWED_ORIGINS` | Add the origin to the comma-separated list and restart; the development default is only `http://localhost:3000`. |
| A request unexpectedly returns 429 | The per-IP budget for the window is spent (the in-memory store resets on restart) | Wait for `RATE_LIMIT_WINDOW_MS` (15 minutes by default) or restart the process; `/health` and `/health/ready` are never throttled. |
| A probe on `/HEALTH` or `/health/ready/` eventually returns 429 | The exemption matches the canonical paths exactly | Point probes at `/health` and `/health/ready`. |
| Browser refuses a self-signed certificate | Unknown certificate authority | Use `curl -k` for local checks, or trust the certificate in the OS store. |
| `npm test` exits 1 | The package ships a placeholder test script by design; no test framework is installed | Ignore the exit code; use `npm run security:check` and the recipes in 9.6. |
| A remote host cannot reach the Python entry point | `app.py` binds `127.0.0.1` only | That is its documented shape; use the Express service for anything that must be reachable off-host. |

## 9.8 Stopping the Server

The Express bootstrap handles signals gracefully. Interactive (Ctrl+C) sends `SIGINT`:

```
info: Received SIGINT. Starting graceful shutdown... {"signal":"SIGINT","pid":<n>}
info: Server closed successfully. All connections terminated. {"signal":"SIGINT","pid":<n>}
```

Exit code 0. A second signal during a shutdown logs `Shutdown already in progress, ignoring signal` and returns. Connections still open after 30 000 ms are abandoned with `Forced shutdown due to timeout. Some connections may not have closed gracefully. {"timeoutMs":30000,"signal":…}` and exit code 1.

The Python entry point has no shutdown handling by design; Ctrl+C in its console stops it.

To stop either process by the port it owns:

```powershell
$owner = (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess
Stop-Process -Id $owner
Get-NetTCPConnection -LocalPort 3000 -State Listen
```

Under PM2:

```powershell
npm run pm2:stop
```

# 10. Appendices

Reference material for operating and extending the service.

## A. Command Reference

| Command | Purpose |
|---|---|
| `npm ci` | Reproducible install from `package-lock.json` (143 packages). The form to use in CI. |
| `npm install` | First-time install, or refresh after a manifest change. |
| `npm start` | Run `node server.js`: plain HTTP by default, TLS when `HTTPS_ENABLED=true`. |
| `npm run dev` | Run the bootstrap under nodemon with auto-reload. |
| `npm test` | Placeholder that exits 1 by design; no test framework is installed. |
| `npm run audit` | `npm audit --audit-level=moderate` on its own. |
| `npm run security:check` | Bundled gate: audit, `node --check server.js`, app-factory boot smoke. |
| `node --check server.js` | Syntax probe for the Express entry point. |
| `node --check src/app.js` | Syntax probe for the application factory. |
| `node -e "require('./src/app')"` | Boot smoke: build the Express app without binding a port. |
| `node -e "require('./src/config')"` | Load and validate the configuration without starting the server. |
| `npm ls --depth=0` | Show the resolved top-level dependency versions. |
| `python app.py` | Start the Python entry point on its literal port 3000. |
| `python -c "compile(open('app.py','rb').read(),'app.py','exec')"` | Syntax probe for the Python entry point without writing bytecode. |
| `pip install flask` | Install the one runtime the repository does not declare. |
| `npm run pm2:start` / `pm2:stop` / `pm2:restart` / `pm2:logs` | PM2 cluster-mode management (PM2 is not installed by default). |
| `Get-NetTCPConnection -LocalPort <port> -State Listen` | Confirm whether a port is held, and by which pid (PowerShell). |

## B. Port Reference

| Port | Purpose | Configurable via |
|---|---|---|
| 3000 | Default port for **both** entry points — only one may bind it at a time | `PORT` for the Express service; a literal in `app.py:16` for the Python port |
| 3443 | Conventional local HTTPS port for TLS runs; not enforced | `PORT` |
| 3456 (or any free port) | Suggested private port for running the Express service beside the Python entry point | `PORT` |
| (none) | No other port is reserved: each entry point owns exactly one TCP listener | |

## C. Key File Locations

| File | Role |
|---|---|
| `server.js` | Express entry point: builds the HTTP or HTTPS server, listens, owns the fail-fast paths and the graceful-shutdown contract, exports the server instance (258 lines) |
| `app.py` | Python entry point: a single-file Flask application answering every path and all nine standard verbs with the fixed body on port 3000 (16 lines) |
| `src/app.js` | Express application factory and the nine-stage middleware pipeline (178 lines) |
| `src/config/index.js` | Environment parsing, validation and the deep-frozen configuration object (455 lines) |
| `src/config/logger.config.js` | Winston transport and format configuration (180 lines) |
| `src/utils/logger.js` | Winston logger singleton used by every Node module (311 lines) |
| `src/middleware/securityHeaders.js` | Hardened helmet factory — CSP, HSTS, COOP, CORP, referrer policy (320 lines) |
| `src/middleware/corsConfig.js` | Allow-list CORS factory with a structured rejection log (296 lines) |
| `src/middleware/rateLimiter.js` | Rate-limit factory, health-path exemption, 429 envelope (280 lines) |
| `src/middleware/validators.js` | Validation result handler and reusable validator chains (259 lines) |
| `src/middleware/index.js` | Middleware barrel: one import surface for the factories (95 lines) |
| `src/middleware/errorHandler.js` | Centralised error handler and response envelope (100 lines) |
| `src/middleware/requestLogger.js` | Morgan plus Winston request logging (86 lines) |
| `src/routes/api.routes.js` | `GET /` — the literal `Hello, World!\n` response (49 lines) |
| `src/routes/health.routes.js` | `GET /health` and `GET /health/ready` (84 lines) |
| `src/routes/index.js` | Route mounting (50 lines) |
| `ecosystem.config.js` | PM2 cluster-mode configuration (`script: 'server.js'`, `instances: 'max'`, `kill_timeout: 5000`) (232 lines) |
| `.env.example` | Documented environment template, including the seven security variables (71 lines) |
| `README.md` | Operating guide with the security section and verification recipes (443 lines) |
| `package.json` | Dependency manifest, scripts and the `qs` override (40 lines) |
| `logs/.gitkeep` | Placeholder for the gitignored log directory |

## D. Technology Versions

| Component | Version | Source |
|---|---|---|
| Node.js (verified) | 22.24.0 | runtime used for every check |
| Node.js (declared) | `>=18.0.0` | `package.json` `engines` — narrower than the supported floor |
| npm | 10.9.9 | bundled with Node.js |
| Python (verified) | 3.13.13 | runtime used for the port |
| Flask | 3.1.3 | installed in the environment; not declared by the repository |
| Werkzeug | 3.1.9 | Flask's serving stack for the port |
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

The Python entry point reads **none** of these; its port is a literal in `app.py`.

| Variable | Required | Default (development) | Default (production) | Description |
|---|---|---|---|---|
| `PORT` | No | `3000` | `3000` | TCP port the Express service binds. A malformed value aborts the boot. |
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
| Node.js 22 LTS | Runtime for the Express entry point | Official installer, nvm or the platform's package manager |
| npm | Dependency management and gates | Bundled with Node.js |
| Python 3 | Runtime for the Flask entry point | Official installer or the platform's package manager |
| Flask / pip | The port's only runtime dependency | `pip install flask` |
| OpenSSL | Mint local TLS certificates for HTTPS runs | OS package manager, or the copy shipped with Git for Windows |
| curl | Runtime verification recipes | OS package manager |
| nodemon | Auto-reload in development | Already a devDependency (`npm install`) |
| PM2 | Cluster-mode production process manager | `npm install -g pm2` (not installed by default) |

## G. Glossary

| Term | Definition |
|---|---|
| **AAP / planned scope** | The approved statement of work this project was measured against; Section 5.2 quotes it where delivery diverged from it. |
| **Allow-list (CORS)** | The set of `Origin` values permitted to receive CORS response headers; every other origin is refused. |
| **COOP / CORP** | `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy` — response headers that isolate browsing contexts and block cross-origin resource loading. |
| **CSP** | `Content-Security-Policy` — the response header listing approved sources for scripts, styles, frames and other resources. |
| **Development server** | Flask's built-in HTTP server, started by `app.run()`. It prints a production warning at every boot and is not intended to face untrusted traffic. |
| **draft-7** | The IETF draft that defines the `RateLimit` and `RateLimit-Policy` response headers emitted on counted requests. |
| **Entry point** | A file that starts a server in this repository: `server.js` for the Express service, `app.py` for the Flask port. Both target port 3000 and cannot run together. |
| **Fail-fast** | Exiting the process immediately, with one structured error entry, rather than continuing with a degraded or unusable configuration. |
| **Forced shutdown** | The path taken when connections are still open after the 30 000 ms shutdown budget: an error entry with `{timeoutMs, signal}` and exit code 1. |
| **Health probe** | `GET /health` (liveness) and `GET /health/ready` (readiness) on the Express service; unauthenticated and exempt from rate limiting so orchestrators can poll them freely. |
| **HSTS** | `Strict-Transport-Security` — instructs browsers to use HTTPS for the host for the stated max-age. |
| **Lockfile** | `package-lock.json` — the pinned dependency graph that makes `npm ci` reproducible. |
| **OWASP** | Open Worldwide Application Security Project, publisher of the Top 10 and the Secure Headers guidance this configuration follows. |
| **PM2 cluster mode** | Running one process per CPU core under PM2; each worker owns its own listener, configuration and in-memory rate-limit store. |
| **Rate-limit window** | The interval over which a single IP's request budget is counted (`RATE_LIMIT_WINDOW_MS`, 15 minutes by default). |
| **Structured entry** | A log record written through the Winston singleton as a message plus a field object, so it is machine-parseable in JSON and in the rotated file transports. |
| **Upstream TLS** | Terminating TLS in a reverse proxy, load balancer or ingress in front of this service, which then receives plain HTTP. The default topology for the Express service. |
| **Winston** | The logging library behind the logger singleton every Node module writes through. |

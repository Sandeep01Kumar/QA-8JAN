# Technical Specification

# 0. Agent Action Plan

## 0.1 Intent Clarification

### 0.1.1 Core Objective

Based on the provided requirements, the Blitzy platform understands that the objective is to produce a **written analytical deliverable** with two complementary parts:

- **Part 1 — Architectural analysis of Crashlytics NDK crash handling**: enumerate and describe the native crash-trap layer (signal handlers), the boundary that lifts native crash artifacts back into the managed runtime (JNI bridges), and the on-device crash artifact construction pipeline (minidump generation).
- **Part 2 — Test coverage report for the crash report upload and retry mechanisms**: measure and report the level of automated test coverage protecting the code paths that (a) upload a captured crash report from the device to the Crashlytics backend, and (b) retry that upload when the first attempt fails (backoff strategy, max-attempt cap, jitter, terminal error handling, persistence across process restarts).

Implicit requirements surfaced from the request:

- The report is **read-only and evidence-based**. The verbs "Analyze" and "Report on" denote a written deliverable, not a behavioral change to any running system.
- Both parts must be **grounded in citable evidence**. Architectural claims must reference specific source artifacts or canonical public documentation; coverage claims must reference test files, coverage outputs, or their absence.
- The two parts are **related but independent**: the test-coverage assessment is scoped to the upload and retry subsystems only, not to the broader NDK crash handler.
- The report should make explicit any **gaps, blind spots, or non-applicability** it discovers during execution, rather than silently omitting them.

Dependencies and prerequisites detected:

- Access to a codebase that contains the Crashlytics NDK module, the upload subsystem, and a unit/integration test suite. **This prerequisite is not satisfied by the assigned repository** — see Section 0.1.4 for the technical interpretation.
- Public reference documentation for the Crashlytics NDK architecture, available at `https://firebase.google.com/docs/crashlytics/ndk-reports` and in the open-source `https://github.com/firebase/firebase-android-sdk` repository under the `firebase-crashlytics-ndk/` module.

### 0.1.2 Task Categorization

- **Primary task type**: **Documentation / Analysis** — production of a self-contained Markdown report
- **Secondary aspects**: **Cross-cutting investigation** (the analysis spans native code, JVM bindings, persistence, and HTTP upload subsystems) and **Test-coverage measurement** (a metrics-driven sub-deliverable)
- **Scope classification**: **Repository-wide read-only analysis**. No source files are modified; no dependencies are added, updated, or removed; no runtime behavior of the deployed system is altered.

### 0.1.3 Special Instructions and Constraints

The user input contains **no `User Example:` blocks**, **no explicit methodological directives** (no "use TDD", no "follow existing patterns in file X"), **no explicit exclusions**, and **no explicit deadline**. The directives that must therefore be honored are inferred from the prompt envelope, the technical specification, and standard documentation practice:

- **Cite every architectural claim** about Crashlytics NDK to the public Firebase documentation or the public `firebase/firebase-android-sdk` GitHub repository by URL; never reproduce verbatim code from those sources.
- **Cite every claim about the assigned repository** to a specific file path (and where natural, a line range, heading, or key path) per the citation discipline mandated by the Agent Action Plan References sub-section.
- **Surface the scope-mismatch finding immediately** in the deliverable rather than burying it inside a long preamble; this is the most actionable insight produced by the investigation.
- **Do not fabricate** file paths, function signatures, code excerpts, or coverage percentages for assets that do not exist in the assigned repository.
- **Honor the architectural invariants** of the assigned repository: never propose adding outbound HTTP clients (would violate §5.1.1.3), retry logic (would violate ADR-009), databases (would violate ADR-010), or test frameworks (would violate §1.3.2 / §6.6).
- **Web search requirements**: external research was attempted on canonical Crashlytics NDK architecture topics; the search environment returned no results, so the report's architectural narrative must cite public documentation pages by URL only.

### 0.1.4 Technical Interpretation

These requirements translate to the following technical implementation strategy:

The assigned repository is the `hello_world` Node.js Express application — a single-language JavaScript/CommonJS codebase consisting of twelve source files plus configuration, with no native code, no Android module, no Firebase integration, no outbound HTTP egress, no retry logic, and no testing infrastructure. None of the subject matter the user is asking about can be analyzed in this repository because **none of it exists here**. The technical interpretation is therefore three-fold:

- To **honor the user's request**, produce a single new Markdown analysis report under `blitzy/documentation/` named `crashlytics-ndk-analysis.md` that (a) opens with the verified scope mismatch, (b) enumerates the absence with file-path and tech-spec citations, (c) provides a brief reference architecture for Crashlytics NDK citing public Firebase documentation by URL, (d) provides a brief reference methodology for upload/retry coverage measurement, and (e) records the formal test-coverage measurement for the assigned repository (0% by design, with citations to `package.json` and tech spec §6.6.2.2/§6.6.2.3).
- To **honor the architectural invariants**, leave every existing source file unmodified. The report is a CREATE-only deliverable.
- To **honor the citation discipline**, ground every claim in either a repository file path or a canonical Firebase documentation URL. No claim should be left as a bare assertion.

The technical actions mapped to each requirement are:

| Requirement | Technical Action | Target |
|-------------|------------------|--------|
| Analyze NDK signal handlers | Cite canonical signal-trap architecture from public Firebase docs | Section in `crashlytics-ndk-analysis.md`; URL `https://firebase.google.com/docs/crashlytics/ndk-reports` |
| Analyze JNI bridges | Cite canonical JNI bridge architecture from public `firebase/firebase-android-sdk` | Section in `crashlytics-ndk-analysis.md`; URL `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics-ndk` |
| Analyze minidump generation | Cite canonical minidump pipeline from public Firebase docs | Section in `crashlytics-ndk-analysis.md`; URL `https://firebase.google.com/docs/crashlytics/ndk-reports` |
| Report test coverage for upload | Measure against the assigned repository; record 0% with cited absence | Section in `crashlytics-ndk-analysis.md`; citations `package.json:scripts.test`, tech spec §6.6.2.2 |
| Report test coverage for retry | Measure against the assigned repository; record 0% with cited absence; note ADR-009 prohibition | Section in `crashlytics-ndk-analysis.md`; citations `package.json`, tech spec §5.3.6 ADR-009, §6.6.2.2 |
| Scope-mismatch disclosure | Lead the report with the mismatch summary | First section of `crashlytics-ndk-analysis.md` |

## 0.2 Repository Scope Discovery

### 0.2.1 Comprehensive File Analysis

The Blitzy platform conducted an exhaustive enumeration of every file in the assigned repository to determine the full set of artifacts touched by the user's analysis request. The investigation followed the search patterns relevant to the task type (native source, Android module, JNI, minidump, signal trap, upload client, retry logic, test suite, coverage tooling) and recorded the result of each scan.

**Complete repository inventory** (`find . -type f -not -path './node_modules/*' -not -path './.git/*'`):

| Path | Type | Disposition |
|------|------|-------------|
| `server.js` | JS source — HTTP server bootstrap | REFERENCE (read-only) |
| `src/app.js` | JS source — Express application factory | REFERENCE (read-only) |
| `src/config/index.js` | JS source — environment configuration loader | REFERENCE (read-only) |
| `src/config/logger.config.js` | JS source — static Winston configuration | REFERENCE (read-only) |
| `src/middleware/index.js` | JS source — middleware barrel re-export | REFERENCE (read-only) |
| `src/middleware/errorHandler.js` | JS source — centralized 4-arg Express error handler | REFERENCE (read-only) |
| `src/middleware/requestLogger.js` | JS source — Morgan-to-Winston adapter | REFERENCE (read-only) |
| `src/routes/index.js` | JS source — route aggregator (`/health` then `/`) | REFERENCE (read-only) |
| `src/routes/api.routes.js` | JS source — `GET /` returns `Hello, World!\n` | REFERENCE (read-only) |
| `src/routes/health.routes.js` | JS source — `GET /health`, `GET /health/ready` | REFERENCE (read-only) |
| `src/utils/logger.js` | JS source — Winston singleton with daily rotation | REFERENCE (read-only) |
| `ecosystem.config.js` | PM2 config — cluster mode, restart policy | REFERENCE (read-only) |
| `package.json` | npm manifest — `hello_world` v1.0.0; failing `test` script | REFERENCE (read-only) |
| `package-lock.json` | Lockfile (141 transitive deps; 0 vulns) | REFERENCE (read-only) |
| `.env.example` | Env-var template — `PORT`, `NODE_ENV`, `LOG_LEVEL` | REFERENCE (read-only) |
| `.gitignore` | VCS ignore patterns | REFERENCE (read-only) |
| `README.md` | Primary user guide | REFERENCE (read-only) |
| `blitzy/documentation/Project Guide.md` | Project narrative | REFERENCE (read-only) |
| `blitzy/documentation/Technical Specifications.md` | Authoritative tech spec (this document) | REFERENCE (read-only) |
| `logs/.gitkeep` | Placeholder so `logs/` ships empty | REFERENCE (read-only) |

**Search patterns and their results**:

| Search Pattern | Purpose | Result |
|----------------|---------|--------|
| `find . -name '.blitzyignore'` | Identify ignore rules | **Zero matches** |
| `find . \( -name '*.c' -o -name '*.cpp' -o -name '*.h' -o -name '*.java' -o -name '*.kt' -o -name '*.gradle' -o -name 'CMakeLists.txt' -o -name 'AndroidManifest.xml' -o -name '*.aar' -o -name '*.so' \)` | Native / Android source | **Zero matches** — there is no native code to analyze for signal handlers, JNI, or minidump generation |
| `find . -type d \( -name '__tests__' -o -name 'tests' -o -name 'test' -o -name 'spec' -o -name 'specs' \)` | Test directories | **Zero matches** |
| `find . -type f \( -name '*.test.js' -o -name '*.spec.js' -o -name 'jest.config*' -o -name 'vitest.config*' -o -name '.mocharc*' \)` | Test artifacts and runner configs | **Zero matches** |
| `grep -rE 'firebase\|crashlytics\|crashpad\|breakpad\|libunwind\|sigaction\|sigsegv\|sigabrt\|JNIEXPORT' . --include='*.js' --include='*.json' --include='*.md' --exclude-dir=node_modules --exclude=package-lock.json` | Crashlytics / NDK / signal-handler tokens | **Zero matches outside `blitzy/documentation/Technical Specifications.md`** (which only references them through tech-spec narrative, not via implementation) |
| `find . \( -name '.github' -o -name '.gitlab-ci.yml' -o -name 'Jenkinsfile' \)` | CI/CD pipelines | **Zero matches** |

**Related-file discovery** for the analysis target — files that would normally need attention in a true Crashlytics NDK / upload coverage task:

- **Files importing or depending on a Crashlytics NDK module**: **none** — `package.json:dependencies` lists only `express`, `helmet`, `cors`, `compression`, `dotenv`, `morgan`, `winston`, `winston-daily-rotate-file`; no Firebase package is present
- **Files that would be updated due to an upload-client interface change**: **none** — `grep` confirms zero outbound HTTP/HTTPS client code exists anywhere in the repository, consistent with §5.1.1.3 (excluded outbound interfaces)
- **Configuration files referencing crash reporting**: **none** — `.env.example` exposes only `PORT`, `NODE_ENV`, `LOG_LEVEL`; `ecosystem.config.js` exposes only PM2 cluster mode and restart policy
- **Documentation requiring updates for crash reporting**: **none** — `README.md` and `Project Guide.md` describe only HTTP server behavior and operations

### 0.2.2 Web Search Research Conducted

The Blitzy platform attempted external research on Crashlytics NDK canonical architecture to ground the report's reference-architecture sections. Five distinct queries were executed:

| # | Query | Result |
|---|-------|--------|
| 1 | "Firebase Crashlytics NDK signal handler minidump architecture" | No results returned by the search environment |
| 2 | "firebase crashlytics ndk crashpad signal handler" | No results returned |
| 3 | "firebase-android-sdk crashlytics ndk github" | No results returned |
| 4 | "Crashlytics Android NDK native crash reporting how it works" | No results returned |
| 5 | "firebase crashlytics ndk documentation" | No results returned |

**Disposition**: because the search environment returned no results, the report (`blitzy/documentation/crashlytics-ndk-analysis.md`) will cite the canonical public sources by URL — `https://firebase.google.com/docs/crashlytics/ndk-reports` for the Firebase Crashlytics NDK documentation hub, and `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics-ndk` for the open-source SDK module — and will explicitly direct the reader to those pages for architectural detail rather than reproducing them.

### 0.2.3 Existing Infrastructure Assessment

- **Project structure and organization**: Four-tier layered monolith (Bootstrap → Application → Middleware → Support) with Application Factory separation between `server.js` (listener and signal handling for Node.js process lifecycle) and `src/app.js` (Express composition). Twelve source files arranged under `src/{config, middleware, routes, utils}/` and root-level `server.js` and `ecosystem.config.js`.
- **Existing patterns and conventions to follow**: CommonJS (`require`/`module.exports`) per §3.1; barrel re-exports (`src/middleware/index.js`, `src/routes/index.js`); singleton modules (Winston logger); strict 8-stage middleware ordering as an architectural constraint (ADR-002); frozen runtime configuration (ADR-003); single graceful-shutdown funnel (ADR-004).
- **Build and deployment configuration**: PM2 cluster mode via `ecosystem.config.js` with `instances: 'max'`, `kill_timeout: 5000`, `listen_timeout: 8000`, `min_uptime: '10s'`, `max_restarts: 10`, `max_memory_restart: '1G'`, `restart_delay: 4000`. No container, no orchestrator, no CI/CD pipeline.
- **Testing infrastructure present**: **None.** Tech spec §6.6.2.2 verifies the absence of `*.test.js`, `*.spec.js`, `__tests__/`, `tests/`, `test/`, `spec/`, `jest.config.*`, and coverage outputs. `package.json:scripts.test` is the intentional placeholder `echo "Error: no test specified" && exit 1` per §6.6.2.3. All testing frameworks (Jest, Mocha, Vitest, Jasmine, Supertest, Istanbul, c8, nyc, Cypress, Playwright, k6) are explicitly excluded by §6.6.2.1.
- **Documentation system in use**: Plain Markdown files under `blitzy/documentation/` and at the repository root (`README.md`). No documentation generator, no docs site, no MkDocs/Docusaurus/JSDoc configuration. The new analysis report will follow this existing Markdown convention.
- **External crash-reporting integrations present**: **None.** Per §5.1.4, the system has no vendor-specific external service integrations; the only "crash"-related behavior is PM2's auto-restart on Node.js process exit, governed by `autorestart`, `max_restarts`, and `restart_delay` in `ecosystem.config.js`.

## 0.3 Implementation Design

### 0.3.1 Technical Approach

**Primary objective with implementation approach**: Produce a single new Markdown deliverable, `blitzy/documentation/crashlytics-ndk-analysis.md`, that satisfies the user's two-part request through honest documentation of (a) the verified absence of Crashlytics NDK and upload/retry assets in the assigned repository, (b) a brief, citation-anchored reference architecture for the canonical Crashlytics NDK pipeline, and (c) a formal test-coverage measurement for the actual repository that the user can apply to inform downstream decisions.

**Rationale**: Three concurrent constraints drive this approach:

- The assigned repository does not contain the subject matter the user requested, so the report cannot fabricate findings (rule R2).
- The user's directive ("Analyze… Report on…") establishes a written deliverable as the only valid output, so producing nothing — or producing a refusal — would fail the request (rule R3).
- The architectural invariants of the existing system (ADR-009 no retry, ADR-010 no DB, §5.1.1.3 no outbound HTTP, §6.6 no testing) preclude any "make the repository match the request" remediation; proposing such changes would violate the tech spec.

**Logical implementation flow** (this is the sequence the downstream code-generation agents will follow when producing the report; it is **not** a timeline):

- First, **establish the scope reconciliation** by writing the opening section of `crashlytics-ndk-analysis.md` that states the request, summarizes the verified absence in the repository, and cites the search evidence from Section 0.2.1.
- Next, **enumerate the repository evidence** by writing a section that records every search pattern executed and its zero-result outcome, with citations to file paths and tech spec sections (§1.3.2, §5.1.1.3, §5.3.6 ADR-009/010, §6.6.2.1, §6.6.2.2, §6.6.2.3).
- Next, **provide the reference architecture** by writing a citation-anchored section that names the canonical Crashlytics NDK components (signal handlers for `SIGSEGV`/`SIGABRT`/`SIGBUS`/`SIGFPE`/`SIGILL`/`SIGSTKFLT`/`SIGTRAP`, JNI bridge from native to JVM, minidump generation pipeline, on-device persistence, upload subsystem, retry subsystem) and points the reader at `https://firebase.google.com/docs/crashlytics/ndk-reports` and the open-source `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics-ndk` for implementation detail. No file paths, function names, or code excerpts are reproduced.
- Next, **describe the coverage methodology** by writing a section explaining how upload-and-retry test coverage is typically measured (branch coverage on retry policy, mock upload server fixtures, terminal-error simulation, persistence-across-restart simulation) so the reader can apply that methodology against a different repository if needed.
- Finally, **ensure quality** by writing a closing section that records the formal coverage measurement for the assigned repository (0% across all files because no tests exist), citing `package.json:scripts.test` and §6.6.2.2/§6.6.2.3, and listing the architectural reasons (ADR-009 no retry to test; §5.1.1.3 no upload client to test).

### 0.3.2 Component Impact Analysis

**Direct modifications required**: **None.** The user's request is fulfilled entirely by creating one new documentation artifact. No existing component in the assigned repository is the subject of, or contains code related to, the requested analysis target, so there is no existing component that requires modification.

**Indirect impacts and dependencies**: **None.** Because no existing component is modified and no new dependency is introduced, no downstream component requires updates. The 8-stage middleware pipeline (ADR-002), the Application Factory boundary (ADR-001), the graceful-shutdown funnel (ADR-004), the frozen configuration object (ADR-003), the Winston singleton, the Morgan-to-Winston stream adapter, and the PM2 ecosystem configuration are all left bit-for-bit identical.

**New components introduction**:

- `blitzy/documentation/crashlytics-ndk-analysis.md` — a Markdown analysis report
- **Rationale**: this is the sole deliverable that satisfies the user's request without violating the architectural invariants or the citation discipline. Placing it under `blitzy/documentation/` aligns with the existing documentation convention (the directory already houses `Project Guide.md` and `Technical Specifications.md`).

### 0.3.3 User Interface Design

**Not applicable.** The deliverable is a written documentation artifact, not a user interface change. The assigned repository has no front-end (only `GET /`, `GET /health`, `GET /health/ready` returning plain text or JSON), and the user's request does not target the user interface.

### 0.3.4 User-Provided Examples Integration

**Not applicable.** The user input is a two-bullet plain-text request with **no `User Example:` blocks**, no code excerpts, no UI mockups, and no exemplar artifacts to preserve verbatim. The report should therefore be written in its own neutral, citation-anchored voice rather than echoing user-supplied prose.

### 0.3.5 Critical Implementation Details

- **Design pattern employed**: **Honest documentation** — open with the most actionable insight (scope mismatch), enumerate evidence before drawing conclusions, separate "what was requested" from "what exists" from "what is canonical elsewhere."
- **Key algorithms or approaches used**: **Evidence-first writing** — every paragraph begins from a citation (a file path, a tech spec section, or a canonical URL) and explains what that citation establishes; no paragraph asserts a fact without first naming its source.
- **Integration strategies between components**: **None required** — the report is a standalone Markdown file that does not import, link to, or depend on any executable component in the repository.
- **Data flow modifications required**: **None.** Per §5.1.3, the assigned system has three data flows (request/response, logging, configuration hydration). The report does not modify any of them.
- **Error handling and edge case considerations**:
  - If the report is read by a stakeholder expecting a Crashlytics NDK analysis of *this* codebase, the opening section must make clear that no such analysis is possible because the subject matter does not exist here, and direct the reader to a Crashlytics-containing repository if they need such an analysis.
  - If the report is read by a stakeholder expecting to apply its conclusions to a different (Crashlytics-bearing) repository, the methodology section must be self-contained enough to enable that.
  - The report must avoid reproducing copyrighted source code from `firebase/firebase-android-sdk`; only architectural names (e.g., "the signal handler installs a `sigaction` for `SIGSEGV`") and public URLs are appropriate.
- **Performance and security considerations**: irrelevant for a static Markdown document. The deliverable adds zero runtime cost, zero security surface, zero attack vectors, and zero log noise.

## 0.4 File Transformation Mapping

### 0.4.1 File-by-File Execution Plan

The table below maps every file in the assigned repository (plus the one new file to be created) to a transformation mode. **CREATE** denotes a new file produced as the deliverable; **REFERENCE** denotes a file the analysis must read in order to verify the absence of the requested subject matter and to cite as evidence; **UPDATE** and **DELETE** are not used because the deliverable is documentation-only and the architectural invariants forbid modifications.

| Target File | Transformation | Source File / Reference | Purpose / Changes |
|-------------|----------------|--------------------------|--------------------|
| `blitzy/documentation/crashlytics-ndk-analysis.md` | CREATE | `blitzy/documentation/Project Guide.md`, `blitzy/documentation/Technical Specifications.md` | New Markdown deliverable. Document the verified scope mismatch, enumerate repository evidence for the absence of Crashlytics NDK / JNI / minidump / upload / retry / test assets, provide citation-anchored reference architecture for canonical Crashlytics NDK (URL-only, no reproduced code), describe upload/retry test-coverage measurement methodology, record formal 0% coverage for the assigned repository with citations |
| `server.js` | REFERENCE | `server.js` | Read-only. Confirms Node.js process bootstrap, four-trigger graceful-shutdown funnel (SIGTERM, SIGINT, `uncaughtException`, `unhandledRejection`), 30-second `SHUTDOWN_TIMEOUT`. Establishes that the only "crash"-adjacent code in the repository is Node.js process-lifecycle handling, not native crash capture |
| `src/app.js` | REFERENCE | `src/app.js` | Read-only. Confirms Express Application Factory (ADR-001) with strict 8-stage middleware pipeline; no Crashlytics middleware, no upload middleware, no retry middleware |
| `src/config/index.js` | REFERENCE | `src/config/index.js` | Read-only. Confirms only `PORT`, `NODE_ENV`, `LOG_LEVEL`, `LOG_TO_FILE` are loaded; no Firebase API keys, no Crashlytics tokens, no upload endpoint configuration |
| `src/config/logger.config.js` | REFERENCE | `src/config/logger.config.js` | Read-only. Confirms Winston configuration with 5 custom log levels; no error-reporting integration |
| `src/middleware/index.js` | REFERENCE | `src/middleware/index.js` | Read-only. Confirms middleware barrel re-exports only `errorHandler` and `requestLogger`; no crash-capture middleware |
| `src/middleware/errorHandler.js` | REFERENCE | `src/middleware/errorHandler.js` | Read-only. Confirms centralized 4-arg Express error handler emits Winston log + JSON response; no outbound upload of error details |
| `src/middleware/requestLogger.js` | REFERENCE | `src/middleware/requestLogger.js` | Read-only. Confirms Morgan→Winston adapter for HTTP access logs; unrelated to crash reporting |
| `src/routes/index.js` | REFERENCE | `src/routes/index.js` | Read-only. Confirms route aggregator mounts `/health` then root; no `/crashlytics`, `/reports`, `/upload`, or `/retry` routes exist |
| `src/routes/api.routes.js` | REFERENCE | `src/routes/api.routes.js` | Read-only. Confirms the sole API endpoint is `GET /` returning `Hello, World!\n`; no upload endpoint |
| `src/routes/health.routes.js` | REFERENCE | `src/routes/health.routes.js` | Read-only. Confirms only `GET /health` and `GET /health/ready` exist; no crash-status endpoint |
| `src/utils/logger.js` | REFERENCE | `src/utils/logger.js` | Read-only. Confirms Winston singleton with daily file rotation; logs are written to local `logs/` directory, never uploaded to a remote service |
| `ecosystem.config.js` | REFERENCE | `ecosystem.config.js` | Read-only. Confirms PM2 cluster mode with `autorestart`, `max_restarts: 10`, `restart_delay: 4000`, `max_memory_restart: '1G'`; these govern Node.js process recovery, **not** crash report capture/upload/retry |
| `package.json` | REFERENCE | `package.json:dependencies`, `package.json:scripts` | Read-only. Confirms 8 production dependencies (no Firebase/Crashlytics package); `scripts.test` is the placeholder `echo "Error: no test specified" && exit 1` |
| `package-lock.json` | REFERENCE | `package-lock.json` | Read-only. Confirms 141 resolved transitive dependencies; none are Firebase/Crashlytics/Crashpad/Breakpad |
| `.env.example` | REFERENCE | `.env.example` | Read-only. Confirms documented env vars are only `PORT`, `NODE_ENV`, `LOG_LEVEL` |
| `.gitignore` | REFERENCE | `.gitignore` | Read-only. Confirms `.env` and `logs/*.log` are ignored; no Crashlytics build artifacts referenced |
| `README.md` | REFERENCE | `README.md` | Read-only. Confirms primary user guide describes only HTTP server behavior, three endpoints, PM2 operation, and Winston logging; no Crashlytics narrative |
| `blitzy/documentation/Project Guide.md` | REFERENCE | `blitzy/documentation/Project Guide.md` | Read-only. Provides project narrative; corroborates the scope of the codebase |
| `blitzy/documentation/Technical Specifications.md` | REFERENCE | §1.1, §1.2, §1.3, §2.1, §3.1, §5.1, §5.3 (ADR-009/010), §6.6 | Read-only. Authoritative source for the architectural invariants that preclude the requested subject matter from existing in this codebase |
| `logs/.gitkeep` | REFERENCE | `logs/.gitkeep` | Read-only. Placeholder; confirms `logs/` is part of the project structure |

### 0.4.2 New Files Detail

- **`blitzy/documentation/crashlytics-ndk-analysis.md`** — the analytical deliverable
    - Content type: **documentation** (Markdown narrative)
    - Based on: the existing Markdown convention of `blitzy/documentation/Project Guide.md` and `blitzy/documentation/Technical Specifications.md`
    - Key sections:
        - **§1 Scope Reconciliation** — restates the user request, summarizes the verified absence in the assigned repository, and identifies the report's two-part response (reference architecture + coverage measurement)
        - **§2 Repository Evidence** — enumerates every search pattern run during discovery (with command lines), records the zero-result outcomes, and cites file paths and tech spec sections that establish the absence
        - **§3 Reference Architecture for Crashlytics NDK** — names the canonical components (native signal handlers for `SIGSEGV`, `SIGABRT`, `SIGBUS`, `SIGFPE`, `SIGILL`, `SIGSTKFLT`, `SIGTRAP`; JNI bridge between native and JVM layers; minidump generation pipeline) and points the reader at `https://firebase.google.com/docs/crashlytics/ndk-reports` for the authoritative description; no implementation specifics are reproduced
        - **§4 Upload and Retry Test-Coverage Methodology** — explains how such coverage is typically measured (branch coverage on retry policy, mock upload servers, terminal-error simulation, persistence-across-restart simulation, fault injection on transient HTTP failures), citing canonical sources by URL
        - **§5 Coverage Measurement for the Assigned Repository** — records the formal measurement: 0% test coverage across all code paths because no test files exist; cites `package.json:scripts.test`, tech spec §6.6.2.2 (verified absence of test artifacts), §6.6.2.3 (intentional `exit 1`), §5.3.6 ADR-009 (no retry logic exists to test), §5.1.1.3 (no outbound HTTP client exists to test); concludes with the architectural reasons no such tests are appropriate for this codebase
        - **§6 Citations** — full list of cited file paths, tech spec sections, and public URLs

### 0.4.3 Files to Modify Detail

**None.** No existing file in the assigned repository is modified, refactored, renamed, or deleted. The deliverable is exclusively the new file in §0.4.2.

### 0.4.4 Configuration and Documentation Updates

- **Configuration changes**: **none**. `.env.example`, `ecosystem.config.js`, `package.json`, `package-lock.json`, and `.gitignore` are unchanged.
- **Documentation updates**: **none to existing documentation**. `README.md`, `blitzy/documentation/Project Guide.md`, and `blitzy/documentation/Technical Specifications.md` are unchanged. Only the new `blitzy/documentation/crashlytics-ndk-analysis.md` is added.

### 0.4.5 Cross-File Dependencies

- **Import/reference updates required**: **none**. The new Markdown report is not imported, required, or referenced by any executable code; the existing 12 source files do not change and therefore have no new dependencies.
- **Configuration sync requirements**: **none**.
- **Documentation consistency needs**: **the new report should link to (cite) the existing `blitzy/documentation/Technical Specifications.md`** sections that establish the architectural invariants (§1.3, §5.1.1.3, §5.3.6, §6.6.2.2, §6.6.2.3). No reciprocal back-link from `Technical Specifications.md` to `crashlytics-ndk-analysis.md` is required because the latter is an analysis-output artifact, not a tech-spec section.

## 0.5 Scope Boundaries

### 0.5.1 Exhaustively In Scope

- **Documentation deliverable**:
    - `blitzy/documentation/crashlytics-ndk-analysis.md` (CREATE) — the sole new artifact produced by this task
- **Read-only inspections** (all 12 JavaScript source files + root configuration + existing documentation):
    - `server.js`, `src/app.js`, `src/config/index.js`, `src/config/logger.config.js`, `src/middleware/index.js`, `src/middleware/errorHandler.js`, `src/middleware/requestLogger.js`, `src/routes/index.js`, `src/routes/api.routes.js`, `src/routes/health.routes.js`, `src/utils/logger.js`, `ecosystem.config.js`
    - `package.json`, `package-lock.json`, `.env.example`, `.gitignore`
    - `README.md`, `blitzy/documentation/Project Guide.md`
- **Authoritative reference inspections** (read-only) of the existing technical specification:
    - `blitzy/documentation/Technical Specifications.md` §1.1, §1.2, §1.3, §2.1, §3.1, §5.1, §5.3 (ADR-009 and ADR-010 specifically), §6.6 (the entire Testing Strategy non-applicability section)
- **External documentation citations** in the new report:
    - `https://firebase.google.com/docs/crashlytics/ndk-reports` — Firebase Crashlytics NDK official documentation hub
    - `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics-ndk` — open-source SDK module, cited by URL only (no code reproduced)
- **Repository evidence-gathering commands** executed during the task:
    - `find` searches for `.blitzyignore`, native/Android source files, test directories, test artifacts, CI/CD pipelines
    - `grep` searches for Crashlytics/NDK/JNI/minidump/signal-handler tokens
    - `cat` reads of `README.md`, `package.json`, `.env.example`, `ecosystem.config.js`
    - `get_source_folder_contents` on the repository root
    - `get_tech_spec_section` calls for the authoritative sections listed above

### 0.5.2 Explicitly Out of Scope

- **Any modification to existing source files** in `src/` or root. Every existing JS file remains bit-for-bit unchanged.
- **Any addition of testing infrastructure or test files**. Jest, Mocha, Vitest, Jasmine, Supertest, Istanbul, c8, nyc, Cypress, Playwright, k6, autocannon, and all CI/CD platforms (GitHub Actions, Jenkins, GitLab CI, CircleCI, Travis CI, Buildkite, Azure DevOps) are explicitly excluded by tech spec §6.6.2.1 and the §1.3.2 out-of-scope declaration; introducing any of them would violate the spec.
- **Any modification to the intentionally-failing `npm test` script** at `package.json:scripts.test`. Per tech spec §6.6.2.3, the `echo "Error: no test specified" && exit 1` placeholder is itself a documented signaling device that test infrastructure is not present.
- **Any addition of Firebase, Crashlytics, Android, NDK, JNI, Crashpad, Breakpad, libunwindstack, or protobuf packages**. None of `firebase`, `firebase-admin`, `@firebase/*`, `@react-native-firebase/*`, `google-services`, `crashpad`, `breakpad`, `libunwindstack`, or `protobufjs` is a current dependency, and none should be introduced.
- **Any addition of a native build toolchain** (CMake, Android NDK, JNI, Gradle, Android SDK). The runtime is JavaScript on Node.js ≥18.0.0 per §3.1; no native compilation step exists or should be added.
- **Any addition of an outbound HTTP/HTTPS client** (e.g., `axios`, `node-fetch`, `got`, `undici`). Tech spec §5.1.1.3 explicitly excludes outbound HTTP/HTTPS calls and §5.1.4 states the system has no vendor-specific external service integrations; adding an upload client would violate this invariant.
- **Any addition of retry logic** in any form (exponential backoff, jitter, persistent retry queue, scheduled re-upload). Tech spec §5.3.6 ADR-009 explicitly records: "No in-application retry logic — Recovery delegated to PM2 supervisor; no transient dependency to retry."
- **Any addition of database or persistent storage** for crash artifacts, retry queues, or upload metadata. Tech spec §5.3.6 ADR-010 explicitly records: "No database, cache, or session store — Linear horizontal scaling; statelessness is a positive architectural property."
- **Any modification to PM2 process management** (`ecosystem.config.js`). PM2's `autorestart` and `max_restarts` already cover Node.js process-level crash recovery (feature F-016); they are not a substitute for Crashlytics NDK and should not be extended to imitate one.
- **Performance optimizations** unrelated to the documentation deliverable.
- **Refactoring** of any existing JavaScript file.
- **Additional tooling** (linters, formatters, type checkers, transpilers) not mentioned in the request.
- **Future enhancements** (e.g., introducing Sentry, Bugsnag, Rollbar, or any other crash-reporting service) beyond the current analysis request.
- **Reproduction of copyrighted source code** from `firebase/firebase-android-sdk` or any other public repository in the new report. Only architectural names, component roles, and public URLs are appropriate.

## 0.6 Dependency Inventory

### 0.6.1 Key Private and Public Packages

The exact dependency manifest from `package.json` is reproduced below. Versions are taken **verbatim** from the manifest (semver-prefix preserved) and are confirmed to be unchanged by this task. Because the deliverable is a documentation-only artifact under `blitzy/documentation/`, no Node.js code-path imports any of these dependencies anew, and no new package is introduced.

| Registry | Package Name | Version | Purpose |
|----------|--------------|---------|---------|
| npm | express | ^4.21.0 | Web framework — provides the HTTP application factory and middleware chain (F-001) |
| npm | helmet | ^8.0.0 | Security headers middleware — stage 1 of the 8-stage pipeline (F-004) |
| npm | cors | ^2.8.5 | Cross-origin resource sharing middleware — stage 2 of the pipeline (F-005) |
| npm | compression | ^1.7.5 | gzip/deflate response compression — stage 3 of the pipeline (F-006) |
| npm | dotenv | ^16.4.5 | Environment-variable loader from `.env` file (F-014) |
| npm | morgan | ^1.10.0 | HTTP access logger; adapted to Winston via `logger.stream.write` (F-008) |
| npm | winston | ^3.17.0 | Structured logger with 5 custom levels; singleton in `src/utils/logger.js` (F-015) |
| npm | winston-daily-rotate-file | ^5.0.0 | Daily-rotating file transports for Winston (F-015) |
| npm | nodemon | ^3.1.7 | Development-only auto-reload (devDependencies) (F-017) |

Runtime constraint per `package.json:engines.node`: **Node.js ≥ 18.0.0** (CommonJS modules).

Crashlytics / NDK / Firebase / Android related packages present in the repository: **none**. The following packages are explicitly **not** present (verified by reading `package.json` and `package-lock.json`):

- `firebase`, `firebase-admin`, `@firebase/*`, `@react-native-firebase/*` — Firebase SDKs
- `google-services` — Google Services plugin
- `crashpad`, `breakpad`, `libunwindstack` — native crash-capture libraries
- `protobufjs`, `google-protobuf` — protobuf encoders typically used for crash payload serialization
- `axios`, `node-fetch`, `got`, `undici`, `superagent` — outbound HTTP clients (any of which would be required to perform a crash report upload)
- `jest`, `mocha`, `vitest`, `jasmine`, `supertest`, `istanbul`, `c8`, `nyc`, `cypress`, `playwright`, `k6`, `autocannon` — testing or coverage frameworks (any of which would be required to measure test coverage)

### 0.6.2 Dependency Updates

- **New dependencies to add**: **None.** The documentation-only deliverable requires no new npm package.
- **Dependencies to update**: **None.** Existing semver-prefixed versions remain unchanged: `express ^4.21.0`, `helmet ^8.0.0`, `cors ^2.8.5`, `compression ^1.7.5`, `dotenv ^16.4.5`, `morgan ^1.10.0`, `winston ^3.17.0`, `winston-daily-rotate-file ^5.0.0`, `nodemon ^3.1.7`.
- **Dependencies to remove**: **None.**
- **Import/Reference updates**:
    - Files requiring import updates: **none**. The new Markdown report is not imported by any JavaScript file; no existing JavaScript file is modified.
    - Import transformation rules: **not applicable** — there are no transformations.

In summary, this task introduces **zero dependency changes**. The 9 declared packages (8 production + 1 development) plus the 141 transitive packages resolved in `package-lock.json` are preserved exactly as-is. The intentional zero-vulnerability baseline reported in tech spec §1.2 (validated KPI: 0 vulnerabilities per `npm audit`) is preserved by definition.

## 0.7 Rules

### 0.7.1 User-Specified Project Rules

The user input explicitly provided an empty list of implementation rules: `[]`. There are therefore **no explicit project-level rules** supplied by the user.

### 0.7.2 Implicit Rules Derived from Prompt and Specification

In the absence of explicit user rules, the following implicit rules govern the deliverable and the downstream code-generation work. Each is grounded either in the section prompt, the user's stated request, or a cited tech-spec invariant.

- **R1 — Citation Discipline**: Every architectural claim about Firebase Crashlytics NDK in the deliverable must cite `https://firebase.google.com/docs/crashlytics/ndk-reports` or `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics-ndk` by URL. Every claim about the assigned repository must cite a specific file path (and, where natural, a line range, heading, or key path).
- **R2 — No Fabrication**: The new analysis report must not invent file paths, function signatures, code excerpts, coverage percentages, or behavioral details for assets that do not exist in the assigned repository. Statements about canonical Crashlytics NDK behavior must be limited to component names and roles that are publicly documented.
- **R3 — Scope-Mismatch Transparency**: The new report must lead with the verified scope-mismatch finding (the user requested an analysis of subject matter that does not exist in this repository). The mismatch must not be obscured inside a long preamble or appendix.
- **R4 — No Source-Code Changes**: This task is documentation-only. No existing file in `src/`, the repository root, or `blitzy/documentation/` may be modified, renamed, or deleted. The only file system mutation is the creation of `blitzy/documentation/crashlytics-ndk-analysis.md`.
- **R5 — Honor `.blitzyignore`**: A repository-wide search confirmed zero `.blitzyignore` files exist, so no path patterns must be skipped during evidence gathering. If a `.blitzyignore` is added to the repository in the future, its patterns must be honored on subsequent passes.
- **R6 — Honor Architectural Invariants**: The deliverable must never propose changes that violate the following invariants, all of which are foundational to the existing system:
    - Tech spec §5.1.1.3 — no outbound HTTP/HTTPS calls; no third-party API clients
    - Tech spec §5.3.6 ADR-009 — no in-application retry logic (recovery delegated to PM2)
    - Tech spec §5.3.6 ADR-010 — no database, cache, or session store
    - Tech spec §1.3.2 / §6.6 — testing infrastructure (Jest, Mocha, Vitest, etc.) is out of scope
    - Tech spec §3.1 — single language is JavaScript; ESM, TypeScript, Babel, Deno, Bun are excluded
- **R7 — CommonJS Modules Only**: Any supporting script that would be added in connection with this task (none expected) must use CommonJS (`require`/`module.exports`) per §3.1. ECMAScript Modules (`import`/`export`) and TypeScript syntax are not permitted.
- **R8 — Preserve Architectural Boundaries**: The 8-stage middleware ordering (ADR-002), the Application Factory boundary (ADR-001), the four-trigger graceful-shutdown funnel (ADR-004), the frozen configuration object (ADR-003), and the Winston singleton must remain unmodified. This task neither extends nor reorders them.
- **R9 — Match Existing Markdown Conventions**: The new report should follow the same Markdown style as the two existing files in `blitzy/documentation/` — H1 for the document title, H2 for major sections, H3 for subsections, fenced code blocks for commands, Markdown tables for tabular data.
- **R10 — No Copyrighted Code Reproduction**: Only architectural names, component roles, and public URLs may be drawn from `firebase/firebase-android-sdk`. Verbatim function bodies, header definitions, or substantial code excerpts must not be reproduced in the deliverable.

## 0.8 Special Instructions

### 0.8.1 Special Execution Instructions

- **Documentation-only execution**: this task produces exactly **one** new file (`blitzy/documentation/crashlytics-ndk-analysis.md`) and modifies **zero** existing files. No build step, no deployment step, no service restart is required to land the deliverable.
- **No testing required and none should be added**: per tech spec §6.6 and the §1.3.2 out-of-scope declaration, automated testing is excluded from this codebase. The deliverable explicitly **must not** introduce Jest, Mocha, Vitest, Supertest, or any test runner. The intentionally-failing `npm test` script at `package.json:scripts.test` must remain as-is.
- **No deployment or release**: the deliverable is a Markdown documentation artifact. There is no version bump (`package.json:version` stays at `1.0.0`), no CHANGELOG update (no CHANGELOG exists), no PM2 reload, and no production rollout step.
- **No external service activation**: the report **describes** what a Crashlytics NDK integration would entail, but it does **not** activate one. No Firebase project, no Google Service Account, no NDK build, and no Android Gradle plugin is provisioned by this task.
- **Tools and platforms specifically excluded**: Firebase CLI, Google Cloud SDK, Android Studio, Gradle, CMake, Android NDK, JDK, Kotlin, Java — none of these is needed for the deliverable and none should be introduced. The toolchain used is exclusively the environment's existing Node.js ≥ 18.0.0 (only for reading the existing repository state) plus Markdown authoring.
- **Quality and style requirements**:
    - Match the existing Markdown style of `blitzy/documentation/Project Guide.md` and `blitzy/documentation/Technical Specifications.md` (heading hierarchy, table formatting, code-fence usage).
    - Every paragraph anchored in evidence must begin with or contain a citation (`[path:locator]` or canonical URL).
    - The opening section of the report must surface the scope mismatch within the first paragraph.
- **Code review and approval requirements**: no automated CI exists in this repository (verified — no `.github/workflows/`, no `.gitlab-ci.yml`, no `Jenkinsfile`), so the deliverable is subject only to human review of the Markdown content. The reviewer should verify that every architectural claim is URL-cited and every repository claim is path-cited.

### 0.8.2 Constraints and Boundaries

- **Technical constraints**:
    - Single language: **JavaScript only** (§3.1). The deliverable being Markdown is unaffected, but downstream agents must not write supporting code in TypeScript, Python, Java, Kotlin, C, or C++.
    - Module system: **CommonJS only** (§3.1). The deliverable does not include code, so this constraint is informational for any subsequent task.
    - Runtime: **Node.js ≥ 18.0.0** per `package.json:engines.node`.
    - Operating system: per tech spec §1.2 the system targets POSIX-style environments where SIGTERM/SIGINT are deliverable; the deliverable does not touch this.
- **Process constraints**:
    - Do **not** open a PR that modifies any file other than `blitzy/documentation/crashlytics-ndk-analysis.md`.
    - Do **not** modify `.gitignore` or the `logs/` directory layout.
    - Do **not** introduce a `package.json` version bump.
    - Do **not** invoke `npm install`, `npm update`, `npm audit fix`, or any package-altering command as part of producing the deliverable.
    - Do **not** start the server (`npm start`, `pm2 start`, `nodemon`) as part of producing the deliverable — there is no runtime behavior to verify.
- **Output constraints**:
    - The deliverable must be a **single Markdown file** at the exact path `blitzy/documentation/crashlytics-ndk-analysis.md`.
    - The deliverable must be **self-contained**: any reader should be able to act on it without needing to read the entire tech spec, though it must cite the tech spec for authoritative grounding.
    - The deliverable must **never reproduce copyrighted source code** from `firebase/firebase-android-sdk` or other public projects; only names, roles, and URLs.
    - The deliverable **must not** make claims about specific coverage percentages, file counts, or function counts in canonical Crashlytics NDK; those numbers vary by SDK version and any fixed claim risks inaccuracy. The report should instead direct the reader to the cited URLs for current detail.
- **Timeline or dependency constraints**: none. There is no deadline expressed in the user input, and the deliverable has no upstream blocker (it depends only on access to the assigned repository, which is already established).
- **Compatibility requirements**:
    - The deliverable must be readable by any standard Markdown renderer (CommonMark / GitHub Flavored Markdown).
    - The deliverable must not require any external Markdown extension (no Mermaid plugin is required, though Mermaid blocks are permissible since GitHub renders them natively).
    - The deliverable must not break any existing rendering of `blitzy/documentation/` files (it is additive, not modificatory).

## 0.9 References

### 0.9.1 Citation Discipline

Every claim in this Agent Action Plan about the existing system has been grounded by inline reference to either a repository file path or an authoritative Technical Specifications section heading. Claims about canonical Crashlytics NDK architecture (made only by way of forward reference, since none of that subject matter exists in this codebase) are explicitly directed to public Firebase documentation URLs and are not asserted from any local source. No claim in this AAP has been left as `[inferred — no direct source]`; every fact is either path-cited or URL-cited.

### 0.9.2 Repository Files Inspected

The following twenty files comprise the complete inventory of the assigned repository (excluding `.git/` and `node_modules/`). Each was inspected read-only during the discovery phases. Their roles and citation-relevant findings are summarized in Section 0.4.1.

| File | Disposition |
|------|-------------|
| `server.js` | Read-only; HTTP bootstrap and Node.js process lifecycle |
| `src/app.js` | Read-only; Express Application Factory and 8-stage middleware pipeline |
| `src/config/index.js` | Read-only; environment-variable loader |
| `src/config/logger.config.js` | Read-only; Winston configuration |
| `src/middleware/index.js` | Read-only; middleware barrel |
| `src/middleware/errorHandler.js` | Read-only; centralized Express error handler |
| `src/middleware/requestLogger.js` | Read-only; Morgan-to-Winston adapter |
| `src/routes/index.js` | Read-only; route aggregator |
| `src/routes/api.routes.js` | Read-only; `GET /` Hello World route |
| `src/routes/health.routes.js` | Read-only; health check routes |
| `src/utils/logger.js` | Read-only; Winston singleton with daily rotation |
| `ecosystem.config.js` | Read-only; PM2 cluster mode and restart policy |
| `package.json` | Read-only; npm manifest and intentional `test` placeholder |
| `package-lock.json` | Read-only; resolved dependency lockfile |
| `.env.example` | Read-only; documented env-var template |
| `.gitignore` | Read-only; VCS ignore patterns |
| `README.md` | Read-only; primary user guide |
| `blitzy/documentation/Project Guide.md` | Read-only; project narrative |
| `blitzy/documentation/Technical Specifications.md` | Read-only; authoritative tech spec |
| `logs/.gitkeep` | Read-only; placeholder for log directory |

### 0.9.3 Technical Specification Sections Consulted

The following sections of `blitzy/documentation/Technical Specifications.md` were retrieved and consulted via the `get_tech_spec_section` tool to ground the AAP's claims about the codebase's architectural invariants.

| Section | Authoritative Use in This AAP |
|---------|--------------------------------|
| §1.1 Executive Summary | Establishes the project as `hello_world` v1.0.0, an Express.js migration with no external service dependencies |
| §1.2 System Overview | Enumerates the 12 components and the 8-stage middleware pipeline; documents zero-vulnerability and 100%-compile validated KPIs |
| §1.3 Scope | Defines in-scope and out-of-scope; **§1.3.2** explicitly excludes Testing, API Documentation, Containerization, Reverse Proxy, Rate Limiting, Caching, WebSockets, TypeScript, APM, persistence, and authentication |
| §2.1 Feature Catalog | Enumerates 18 features F-001 through F-018; confirms no Crashlytics, NDK, or upload feature exists |
| §3.1 Programming Languages | Confirms JavaScript-only / Node.js ≥18.0.0 / CommonJS; excludes ESM, TypeScript, Babel, Deno, Bun |
| §5.1 High-Level Architecture | **§5.1.1.3** explicitly excludes "Outbound HTTP/HTTPS calls (no third-party API clients)"; **§5.1.4** confirms no vendor-specific external service integrations |
| §5.3 Technical Decisions | **§5.3.6 ADR-009** "No in-application retry logic — Recovery delegated to PM2 supervisor; no transient dependency to retry"; **§5.3.6 ADR-010** "No database, cache, or session store" |
| §6.6 Testing Strategy | **§6.6.2.1** excludes all testing frameworks and CI/CD platforms; **§6.6.2.2** verifies absence of test artifacts; **§6.6.2.3** confirms `npm test` is intentionally `exit 1`; **§6.6.4** identifies the Application Factory (ADR-001) as the future testing seam; **§6.6.5** lists Load Testing (1.5h, Task #5) and Security Audit (1.0h, Task #6) as future tasks |

### 0.9.4 Repository Search Log

A complete record of every search command executed during discovery. The zero-result outcomes are themselves evidence that the requested subject matter does not exist in the assigned repository.

| # | Tool | Target | Purpose | Result |
|---|------|--------|---------|--------|
| 1 | `bash` (`find -name '.blitzyignore'`) | repository tree | Confirm there are no ignore patterns to honor | 0 matches |
| 2 | `bash` (`ls -la`) | repository root | Inventory top-level entries | 6 files + 3 dirs (`blitzy/`, `src/`, `logs/`); `.git/` ignored |
| 3 | `bash` (`find` for native/Android files) | repository tree | Search for `*.c`, `*.cpp`, `*.h`, `*.hpp`, `*.java`, `*.kt`, `*.gradle`, `CMakeLists.txt`, `AndroidManifest.xml`, `*.aar`, `*.so`, `Android.bp`, `Android.mk` | 0 matches |
| 4 | `bash` (`find` for test directories) | repository tree | Search for `__tests__/`, `tests/`, `test/`, `spec/`, `specs/` | 0 matches |
| 5 | `bash` (`find` for test artifacts) | repository tree | Search for `*.test.js`, `*.spec.js`, `jest.config.*`, `vitest.config.*`, `.mocharc*` | 0 matches |
| 6 | `bash` (`grep` for Crashlytics tokens) | all `*.js`, `*.json`, `*.md` outside `node_modules/`, `.git/`, `package-lock.json` | Search for `firebase`, `crashlytics`, `crashpad`, `breakpad`, `libunwind`, `sigaction`, `sigsegv`, `sigabrt`, `JNIEXPORT` | 0 matches outside `blitzy/documentation/Technical Specifications.md` (which only references them in tech-spec narrative, not implementation) |
| 7 | `bash` (`find` for CI/CD) | repository tree | Search for `.github/`, `.gitlab-ci.yml`, `Jenkinsfile` | 0 matches |
| 8 | `bash` (`find` by extension) | repository tree | Inventory by extension | 12 `.js`, 3 `.md`, 2 `.json`, 1 `.gitkeep`, 1 `.gitignore`, 1 `.example` |
| 9 | `bash` (`cat` + `python3 -c`) | `package.json` | Extract name, version, engines, scripts, dependencies, devDependencies | `hello_world` v1.0.0, Node ≥18.0.0, 7 scripts (incl. failing `test`), 8 prod deps, 1 dev dep |
| 10 | `bash` (`cat`) | `.env.example`, `ecosystem.config.js` | Confirm documented env vars and PM2 configuration | Only `PORT`, `NODE_ENV`, `LOG_LEVEL`; PM2 cluster mode |
| 11 | `get_source_folder_contents` | repository root (`""`) | List direct children and summaries | Confirms inventory above |
| 12 | `get_tech_spec_section` | §1.1 Executive Summary | Authoritative project summary | Retrieved |
| 13 | `get_tech_spec_section` | §1.2 System Overview | Component inventory and 8-stage pipeline | Retrieved |
| 14 | `get_tech_spec_section` | §1.3 Scope | In-scope and out-of-scope boundaries | Retrieved |
| 15 | `get_tech_spec_section` | §2.1 Feature Catalog | All 18 features F-001 through F-018 | Retrieved |
| 16 | `get_tech_spec_section` | §3.1 Programming Languages | JavaScript-only / CommonJS constraints | Retrieved |
| 17 | `get_tech_spec_section` | §5.1 High-Level Architecture | Excluded outbound HTTP and external integrations | Retrieved |
| 18 | `get_tech_spec_section` | §5.3 Technical Decisions | ADR-001 through ADR-010, especially ADR-009 and ADR-010 | Retrieved |
| 19 | `get_tech_spec_section` | §6.6 Testing Strategy | Verified absence of test artifacts; non-applicability matrix | Retrieved |
| 20 | `web_search` | "Firebase Crashlytics NDK signal handler minidump architecture" | External research for canonical architecture | No results in environment |
| 21 | `web_search` | "firebase crashlytics ndk crashpad signal handler" | External research | No results |
| 22 | `web_search` | "firebase-android-sdk crashlytics ndk github" | External research | No results |
| 23 | `web_search` | "Crashlytics Android NDK native crash reporting how it works" | External research | No results |
| 24 | `web_search` | "firebase crashlytics ndk documentation" | External research | No results |

### 0.9.5 External Documentation Cited by the Forthcoming Deliverable

The new `blitzy/documentation/crashlytics-ndk-analysis.md` report — whose architectural content is sourced exclusively from public Firebase documentation rather than from the assigned codebase (which contains none of that subject matter) — will cite the following canonical URLs:

| URL | Role in the Deliverable |
|-----|--------------------------|
| `https://firebase.google.com/docs/crashlytics/ndk-reports` | Authoritative Firebase Crashlytics NDK documentation hub — signal handler installation, minidump generation pipeline, on-device persistence, symbolication |
| `https://github.com/firebase/firebase-android-sdk` | Open-source `firebase-android-sdk` mono-repo |
| `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics-ndk` | Open-source `firebase-crashlytics-ndk` module — referenced by URL only; no code reproduced |
| `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics` | Open-source `firebase-crashlytics` module containing the upload subsystem — referenced by URL only |

### 0.9.6 Attachments

**None.** The user input explicitly states "No attachments found for this project." No PDFs, spreadsheets, screenshots, or other binary artifacts accompanied the request.

### 0.9.7 Figma References

**None.** The user input contains no Figma URLs, no frame names, and no design references. The Design System Alignment Protocol is consequently **not applicable** to this task.


# Crashlytics NDK Analysis and Upload/Retry Test Coverage Report


## §1 Scope Reconciliation

This report responds to a two-part analytical request — (a) analyze the Crashlytics NDK crash-handling subsystem (signal handlers, JNI bridges, minidump generation), and (b) report on test coverage for the crash report upload and retry mechanisms. A scoped inspection of the assigned `hello_world` Node.js Express repository confirms that **none of the requested subject matter exists in this codebase**: there is no native code, no Android module, no JNI bindings, no Firebase or Crashlytics SDK, no outbound HTTP upload client, no retry logic, and no automated test suite. The verified absence is grounded in the in-scope and out-of-scope statements in `blitzy/documentation/Technical Specifications.md` §0.1 → "Core Objective" (Express.js migration only), §0.4 → "Production Dependencies" (eight Express-ecosystem packages — no Firebase, no Crashlytics, no HTTP-egress client, no retry library), §0.6 → "Exhaustively In Scope" (only `server.js`, `src/`, `ecosystem.config.js`, `package.json`, `.env*`, `.gitignore`, `README.md`) and "Explicitly Out of Scope" (which excludes database integration, testing infrastructure, and any caching layer), §0.7 → "Technical constraints" (CommonJS / Node.js ≥18 / no native compilation), and §0.8 → "Module System" and "Middleware Ordering (Mandatory)". It is corroborated by the exhaustive discovery log enumerated in §2 of this report.

The assigned repository, per `package.json:name` and `package.json:version`, is `hello_world` v1.0.0 — a single-language CommonJS application targeting Node.js ≥ 18.0.0 (`package.json:engines.node`) and built exclusively on the JavaScript runtime per `blitzy/documentation/Technical Specifications.md` §0.7 → "Technical constraints" (which mandates CommonJS) and §0.8 → "Module System" (which mandates `require`/`module.exports` throughout). By design it has no native (C/C++) compilation step, no Android Gradle project, no JNI bridge, and no outbound HTTP egress — the latter is independently verifiable from `package.json:dependencies`, which declares only the eight inbound or response-decoration packages enumerated in `blitzy/documentation/Technical Specifications.md` §0.4 → "Production Dependencies" (`express`, `dotenv`, `winston`, `winston-daily-rotate-file`, `morgan`, `helmet`, `cors`, `compression`) and none of `axios`, `node-fetch`, `got`, `undici`, or `superagent`. The Crashlytics NDK pipeline — which spans `SIGSEGV`-class signal handlers, JNI invocation, Breakpad-style minidump generation, and an HTTPS upload subsystem with retry — exists in an architectural domain (Android native crash reporting) that is conceptually orthogonal to the request/response HTTP server described by `README.md` and `blitzy/documentation/Project Guide.md`. The in-scope component inventory enumerated in `blitzy/documentation/Technical Specifications.md` §0.5 → "New components introduction" (Application Factory, Route Modules, Middleware Functions, Configuration Module, Logger Instance, PM2 Configuration) contains no Crashlytics, NDK, upload, or retry component.

Given the verified absence, this report responds in two parts:

- **(i) Reference architecture for canonical Crashlytics NDK** (§3) — a citation-anchored, conceptual sketch of the canonical Firebase Crashlytics NDK pipeline, sourced exclusively from the four public Firebase documentation URLs enumerated in §6.3. No source code, internal file paths, or function identifiers from the open-source `firebase/firebase-android-sdk` repository are reproduced; only architectural component names, publicly known POSIX signal names, and module-level URL citations are used.
- **(ii) Formal coverage measurement for the assigned repository** (§5) — the formal test-coverage measurement for the upload and retry mechanisms in this codebase is **0%**, because no upload code path, no retry code path, and no automated test exists to begin with. This is a verified architectural property, not a defect: introducing any of the components (outbound HTTP client, retry library, persistent retry queue, test runner) would violate one or more of the explicit architectural invariants cited above.

**How to read this report.** §2 enumerates the repository evidence for the absence; §3 sketches the canonical Crashlytics NDK pipeline by URL citation only; §4 explains how upload/retry test coverage is typically measured against a Crashlytics-bearing repository; §5 records the formal 0% measurement for the assigned repository and the architectural reasons it must remain 0%; §6 consolidates every citation used in the report.


## §2 Repository Evidence

This section records the evidence for the absence summarized in §1. The discovery phase executed six categories of search patterns over the tracked working tree (excluding `node_modules/` and `.git/`), each targeting a distinct facet of the requested subject matter, and the complete pre-existing repository inventory was enumerated; the absence of Crashlytics NDK and upload/retry assets is verified by the zero-result outcome of every targeted search and by the small, well-typed file count overall. The baseline file inventory of the codebase before this report was added is recorded in `blitzy/documentation/Technical Specifications.md` §0.2 → "Current Repository Structure" (the original four-file flat structure) and elaborated into the present 20-file modular structure by `blitzy/documentation/Technical Specifications.md` §0.6 → "Exhaustively In Scope" (which enumerates the directories `src/`, `src/routes/`, `src/middleware/`, `src/config/`, `src/utils/`, `logs/` and the root-level files `package.json`, `.env`, `.env.example`, `ecosystem.config.js`, `.gitignore`, `README.md`).

**Exact commands executed during discovery** (each scoped to the tracked working tree by excluding `node_modules/` and `.git/`, so that registry-installed packages do not pollute the result set):

```bash
# Row 1 — ignore rules
find . -type f -name '.blitzyignore' -not -path './node_modules/*' -not -path './.git/*'

# Row 2 — native / Android source files
find . -type f \( -name '*.c' -o -name '*.cpp' -o -name '*.h' \
  -o -name '*.java' -o -name '*.kt' -o -name '*.gradle' \
  -o -name 'CMakeLists.txt' -o -name 'AndroidManifest.xml' \
  -o -name '*.aar' -o -name '*.so' \) \
  -not -path './node_modules/*' -not -path './.git/*'

# Row 3 — test directories
find . -type d \( -name '__tests__' -o -name 'tests' -o -name 'test' \
  -o -name 'spec' -o -name 'specs' \) \
  -not -path './node_modules/*' -not -path './.git/*'

# Row 4 — test artifacts and runner configs
find . -type f \( -name '*.test.js' -o -name '*.spec.js' \
  -o -name 'jest.config*' -o -name 'vitest.config*' \
  -o -name '.mocharc*' \) \
  -not -path './node_modules/*' -not -path './.git/*'

# Row 5 — Crashlytics / NDK / signal-handler keyword tokens
#         (ERE alternation; the `|` characters below are literal alternation operators, not escapes)
grep -rE 'firebase|crashlytics|crashpad|breakpad|libunwind|sigaction|sigsegv|sigabrt|JNIEXPORT' . \
  --include='*.js' --include='*.json' --include='*.md' \
  --exclude-dir=node_modules --exclude-dir=.git \
  --exclude=package-lock.json

# Row 6 — CI/CD pipelines (both directory `.github/` and file Jenkinsfile/.gitlab-ci.yml)
find . \( -name '.github' -o -name '.gitlab-ci.yml' -o -name 'Jenkinsfile' \) \
  -not -path './node_modules/*' -not -path './.git/*'
```

**Summary of search results**:

| # | Purpose | Result |
|---|---------|--------|
| 1 | Identify ignore rules | 0 matches |
| 2 | Native / Android source files | 0 matches |
| 3 | Test directories | 0 matches |
| 4 | Test artifacts and runner configs | 0 matches |
| 5 | Crashlytics / NDK / signal-handler tokens | 0 matches outside `blitzy/documentation/Technical Specifications.md` itself (which only references such tokens in spec-narrative tables, never in implementation) |
| 6 | CI/CD pipelines | 0 matches |

The patterns above target the substrate that would be present if the requested subject matter existed: native or Android source files (row 2) would be required for signal-handler installation, JNI bridge implementation, and minidump serialization (the canonical architecture for these components is documented at `https://firebase.google.com/docs/crashlytics/ndk-reports` and `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics-ndk`); test directories and runner configurations (rows 3, 4) would be required to host any upload/retry coverage suite; the keyword pattern (row 5) catches all canonical identifiers of the Crashlytics NDK and Breakpad/Crashpad/libunwindstack stacks plus the POSIX signal names commonly named in handler-installation code; and CI/CD configuration (row 6) is where coverage thresholds and gating policies typically live. The zero-result outcome of every search is itself the primary evidence of absence; it is corroborated by the file inventory and dependency analysis below, and aligns with `blitzy/documentation/Technical Specifications.md` §0.2 → "Testing Infrastructure Present" (which records "Current: None") and §0.6 → "Explicitly Out of Scope" → "Testing infrastructure" (which excludes Jest, Mocha, integration test frameworks, test coverage configuration, and any CI/CD test pipeline).

**Pre-existing repository inventory** — the 20 reference files that existed in the repository before this report was created and that comprise the regression-scope of this analysis. This report itself, `blitzy/documentation/crashlytics-ndk-analysis.md`, is the only new file produced by the task and is therefore not listed in the inventory below:

| Path | Type | Disposition |
|------|------|-------------|
| `server.js` | JS source — HTTP server bootstrap | REFERENCE (read-only) |
| `src/app.js` | JS source — Express application factory | REFERENCE (read-only) |
| `src/config/index.js` | JS source — environment configuration loader | REFERENCE (read-only) |
| `src/config/logger.config.js` | JS source — static Winston configuration | REFERENCE (read-only) |
| `src/middleware/index.js` | JS source — middleware barrel re-export | REFERENCE (read-only) |
| `src/middleware/errorHandler.js` | JS source — centralized 4-arg Express error handler | REFERENCE (read-only) |
| `src/middleware/requestLogger.js` | JS source — Morgan-to-Winston adapter | REFERENCE (read-only) |
| `src/routes/index.js` | JS source — route aggregator | REFERENCE (read-only) |
| `src/routes/api.routes.js` | JS source — `GET /` returns `Hello, World!\n` | REFERENCE (read-only) |
| `src/routes/health.routes.js` | JS source — `GET /health`, `GET /health/ready` | REFERENCE (read-only) |
| `src/utils/logger.js` | JS source — Winston singleton with daily rotation | REFERENCE (read-only) |
| `ecosystem.config.js` | PM2 config — cluster mode, restart policy | REFERENCE (read-only) |
| `package.json` | npm manifest — `hello_world` v1.0.0; failing `test` script | REFERENCE (read-only) |
| `package-lock.json` | Lockfile (141 transitive package entries beneath one root) | REFERENCE (read-only) |
| `.env.example` | Env-var template — `PORT`, `NODE_ENV`, `LOG_LEVEL` | REFERENCE (read-only) |
| `.gitignore` | VCS ignore patterns | REFERENCE (read-only) |
| `README.md` | Primary user guide | REFERENCE (read-only) |
| `blitzy/documentation/Project Guide.md` | Project narrative | REFERENCE (read-only) |
| `blitzy/documentation/Technical Specifications.md` | Authoritative tech spec | REFERENCE (read-only) |
| `logs/.gitkeep` | Placeholder so `logs/` ships empty | REFERENCE (read-only) |

The pre-existing inventory is bounded at twenty files — twelve JavaScript source files plus three Markdown documents, three configuration manifests (`package.json`, `package-lock.json`, `.env.example`), and two infrastructural placeholders (`.gitignore`, `logs/.gitkeep`). No file in the inventory is native source (no `.c`, `.cpp`, `.h`, `.cc`); no file is Android source (no `.java`, `.kt`, `.gradle`, `AndroidManifest.xml`); no file is a test artifact; no file is a CI/CD configuration. The only POSIX signal handlers installed anywhere in the codebase are those registered in `server.js` (at lines 186 for `SIGTERM`, 194 for `SIGINT`, 203 for `uncaughtException`, and 219 for `unhandledRejection`) for the Node.js process lifecycle, which trigger graceful shutdown of the HTTP listener; these are conceptually distinct from the native-code signal traps installed by Crashlytics NDK at the C/C++ layer (see §3.1 of this report). The in-scope component inventory enumerated in `blitzy/documentation/Technical Specifications.md` §0.5 → "New components introduction" contains no Crashlytics, NDK, upload, or retry component; no file in the present inventory implements one either. Beyond the 20 pre-existing files listed above, the only other entries on disk are ignored runtime artifacts (the `node_modules/` directory installed by `npm ci`, the `.git/` directory used by version control, and any `logs/*.log` rotated by Winston at runtime), none of which is tracked by the repository.

**Dependency Confirmation.** The eight production dependencies declared in `package.json:dependencies` are `express ^4.21.0`, `helmet ^8.0.0`, `cors ^2.8.5`, `compression ^1.7.5`, `dotenv ^16.4.5`, `morgan ^1.10.0`, `winston ^3.17.0`, and `winston-daily-rotate-file ^5.0.0`, and the single development dependency declared in `package.json:devDependencies` is `nodemon ^3.1.7`. This exactly matches the dependency table in `blitzy/documentation/Technical Specifications.md` §0.4 → "Production Dependencies" and §0.4 → "Development Dependencies". None of these is a Firebase SDK, a Crashlytics SDK, an Android NDK toolchain component, an HTTP egress client, a retry library, a persistent queue, or a test framework. The minimal application surface they support is the eight-stage Express middleware pipeline (helmet, CORS, compression, body parsing, request logging, route mounting, 404 handling, centralized error handling) prescribed in `blitzy/documentation/Technical Specifications.md` §0.8 → "Middleware Ordering (Mandatory)", plus structured logging via Winston with daily file rotation per `blitzy/documentation/Technical Specifications.md` §0.8 → "Logging Standards" — none of which performs network egress, persists state across restarts, or executes tests.

**Absent Packages.** A targeted search of `package.json` and `package-lock.json` (141 transitive package entries beneath one root, confirmed by counting `packages` keys in the lockfile) shows the absence of every package class that would be required to host the requested subject matter. The absent packages, grouped by class, are: Firebase SDKs — `firebase`, `firebase-admin`, `@firebase/*`, `@react-native-firebase/*`, `google-services`; native crash-capture libraries — `crashpad`, `breakpad`, `libunwindstack`; protobuf encoders typically used for crash-payload serialization — `protobufjs`, `google-protobuf`; outbound HTTP clients (any of which would be required to upload a crash report) — `axios`, `node-fetch`, `got`, `undici`, `superagent`; retry libraries (any of which would be required to implement a retry policy) — `p-retry`, `async-retry`, `cockatiel`, `retry`; and test or coverage frameworks (any of which would be required to measure test coverage) — `jest`, `mocha`, `vitest`, `jasmine`, `supertest`, `istanbul`, `c8`, `nyc`, `cypress`, `playwright`, `k6`, `autocannon`. The exclusion of database, caching, and testing classes aligns with `blitzy/documentation/Technical Specifications.md` §0.6 → "Explicitly Out of Scope" (which lists "No database connection or ORM setup", "No data persistence layer", "No caching layer (Redis)", "No unit test setup (Jest, Mocha)", "No integration test framework", "No test coverage configuration", and "No CI/CD test pipeline"). A historical `npm audit` result of zero vulnerabilities is recorded in `blitzy/documentation/Project Guide.md` (lines 16 and 37) as a point-in-time observation at project-completion time; that report is not a substitute for a live `npm audit` against the current registry, and the latest project setup status records 5 transitive-dependency advisories which the AAP forbids remediating in this task. The absence of the package classes enumerated above is, however, an architectural property of `package.json:dependencies` and `package.json:devDependencies` and is independent of any audit result.


## §3 Reference Architecture for Crashlytics NDK

This section sketches the canonical Firebase Crashlytics NDK pipeline at the level of named architectural components, public POSIX signal names, and module-level URL citations only. No source code, internal file paths, function identifiers, struct field names, or version-pinned references from the open-source `firebase/firebase-android-sdk` repository are reproduced; the reader is directed to `https://firebase.google.com/docs/crashlytics/ndk-reports` and the open-source SDK module URLs enumerated in §6.3 for authoritative implementation detail.


### §3.1 Native Signal-Trap Layer

The native crash-trap layer of the Crashlytics NDK installs handlers for fatal POSIX signals so that crashes in C and C++ code can be observed and captured before the kernel terminates the Android process. The fatal signals routinely covered by such handlers are the publicly documented set: `SIGSEGV` (invalid memory access), `SIGABRT` (abort, typically from C-runtime assertions), `SIGBUS` (misaligned or invalid bus access), `SIGFPE` (floating-point exception or integer divide-by-zero), `SIGILL` (illegal instruction), `SIGSTKFLT` (stack fault), and `SIGTRAP` (debugger trap). Authoritative description of this layer's role in the Crashlytics product is available at `https://firebase.google.com/docs/crashlytics/ndk-reports`; the open-source NDK SDK module that implements this behavior is located at `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics-ndk` and is referenced here by URL only.

It is important to distinguish this native signal-trap layer from the Node.js process-lifecycle signal handlers present in the assigned repository at `server.js` (lines 186, 194, 203, 219), which install listeners for `SIGTERM`, `SIGINT`, `uncaughtException`, and `unhandledRejection` purely to coordinate graceful shutdown of the HTTP listener. The two domains are architecturally orthogonal: the assigned repository runs as a managed JavaScript process on Node.js ≥ 18.0.0 (`package.json:engines.node`) with no native code segment (`blitzy/documentation/Technical Specifications.md` §0.7 → "Technical constraints" which mandates CommonJS / Node.js 18+ and contains no provision for native compilation), so there is no native-code crash for it to trap. Conversely, the Crashlytics NDK exists precisely to bridge native-code crashes — which terminate the process from below the managed runtime and would otherwise be invisible to the JVM-side Crashlytics SDK — into the upload pipeline described at `https://firebase.google.com/docs/crashlytics/ndk-reports`.


### §3.2 JNI Bridge from Native to Managed Runtime

Once a native signal handler has captured the crash artifacts, those artifacts must be lifted across the Android Java Native Interface (JNI) boundary so the JVM-side Crashlytics SDK can queue them for upload alongside Java and Kotlin crashes captured at the managed-runtime layer. JNI is the standard Android interop layer between native code (C/C++) and managed code (Java/Kotlin) and is the only sanctioned mechanism by which the two runtimes can exchange typed data on the Android platform. The Crashlytics NDK module at `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics-ndk` houses both halves of this bridge by convention: the native shared library exposes JNI entry points, and the managed-runtime counterpart consumes them on the JVM side. Authoritative description of how NDK-captured crash data feeds into the same managed-runtime upload subsystem that handles JVM crashes is at `https://firebase.google.com/docs/crashlytics/ndk-reports`.

This bridge is conceptually absent from the assigned repository, which has no managed-runtime layer of any kind beyond the JavaScript runtime itself and which exposes no native binding surface (`blitzy/documentation/Technical Specifications.md` §0.5 → "New components introduction" enumerates only JavaScript components, and the absence of any `.c`, `.cpp`, `.h`, `.java`, `.kt`, or `.so` file is independently verified by row 2 of the search log in §2 of this report). In the canonical Crashlytics NDK architecture documented at `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics-ndk`, the JNI bridge is the single load-bearing seam that makes native-code crashes addressable by the same managed-runtime upload-and-retry plumbing used for JVM crashes — without such a seam, native crashes would be silently dropped by the kernel.


### §3.3 On-Device Minidump Generation Pipeline

The artifact serialized by the Crashlytics NDK on the device is conventionally a minidump — a structured binary record originally specified by the Breakpad project and carried forward by the Crashpad project, the two well-known open-source crash-reporting libraries that effectively define the minidump format on Linux, Windows, and macOS. A minidump captures the state needed to reconstruct the crash post-mortem: the register set of the crashing thread, the stack memory of every thread in the process, the list of loaded modules with their base addresses (for symbolication), and metadata such as the OS version and the signal that triggered the crash. The Crashlytics backend resolves the module addresses back into source-level frames using symbol files previously uploaded by the build pipeline, producing a stack trace in the Crashlytics dashboard. Authoritative description of the minidump pipeline within the Crashlytics product is at `https://firebase.google.com/docs/crashlytics/ndk-reports`.

This pipeline is absent from the assigned repository — there is no minidump producer, no symbol-upload step, no backend symbolication, and no on-device persistence of crash artifacts (verified by the zero-result outcomes of search rows 2 and 5 in §2 of this report, and corroborated by `blitzy/documentation/Technical Specifications.md` §0.6 → "Explicitly Out of Scope" → "Database integration" which excludes any data persistence layer) — and the kind of structured post-mortem record that a Crashlytics NDK minidump represents has no analog in the JavaScript stack-trace metadata that this codebase emits via Winston (`src/utils/logger.js`, `src/middleware/errorHandler.js`). The authoritative description of what a minidump contains, and what symbolication does to it server-side, remains at `https://firebase.google.com/docs/crashlytics/ndk-reports`.


### §3.4 On-Device Persistence, Upload, and Symbolication

After minidump serialization, the Crashlytics NDK persists the artifact in local on-device storage and defers transmission until conditions are appropriate — typically on the next app launch, when the process is healthy and the network is available. The Crashlytics managed-runtime SDK then batches pending artifacts and uploads them over HTTPS to the Crashlytics backend, where server-side symbolication converts module-relative addresses into source-level stack frames using the symbol files previously uploaded by the build pipeline. This is the boundary at which the **upload** and **retry** subsystems — the subject of Part 2 of the user's request — live; the upload client constructs the HTTPS request, serializes the payload, injects authentication headers, and classifies HTTP response codes, while the retry layer wraps the upload call with a backoff schedule, a max-attempt cap, jitter, terminal-error short-circuit logic, and persistence so that pending uploads survive process restarts. Authoritative description of the upload pipeline is at `https://firebase.google.com/docs/crashlytics/ndk-reports`; the open-source module that houses the JVM-side upload and retry subsystem is located at `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics` and is referenced here by URL only.

The assigned repository has no analog to either subsystem. The codebase contains no outbound HTTP client of any kind: the only HTTP-related packages in `package.json:dependencies` are inbound or response-decoration — `express` (the HTTP server itself), `helmet`, `cors`, `compression`, `morgan` — and none of `axios`, `node-fetch`, `got`, `undici`, or `superagent` is declared (matching `blitzy/documentation/Technical Specifications.md` §0.4 → "Production Dependencies" exactly). No retry library is declared either (no `p-retry`, no `async-retry`, no `cockatiel`, no `retry`), and a token search of `server.js`, `src/app.js`, `src/middleware/errorHandler.js`, and the route modules returns zero matches for retry-loop constructs. Process-level recovery in this codebase is provided exclusively by PM2 via `ecosystem.config.js` (`autorestart: true` on line 52, `max_restarts: 10` on line 88, `restart_delay: 4000` on line 94, `max_memory_restart: '1G'` on line 76, `min_uptime: '10s'` on line 82), which governs how PM2 itself relaunches a crashed Node.js worker — not how a crash report is uploaded anywhere. The kind of upload-and-retry plumbing described authoritatively at `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics` therefore has no counterpart in this repository.


## §4 Upload and Retry Test-Coverage Methodology

This section explains how the test coverage requested in Part 2 of the user's request is **typically** measured against a Crashlytics-bearing repository (for example, a fork of `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics`). It is **not** a prescription for the assigned repository, which has no upload code path, no retry code path, and no test runner; introducing any of the tools described below into this codebase would violate `blitzy/documentation/Technical Specifications.md` §0.6 → "Explicitly Out of Scope" → "Testing infrastructure" (which excludes Jest and Mocha by name and, by the same scope-out rationale, every other test runner and coverage tool).


### §4.1 What "upload coverage" means

Upload coverage, in the context of a Crashlytics-style crash-reporting client, denotes the branch coverage achieved by automated tests over the code paths of the upload client itself. The branches that matter are: HTTP request construction (URL composition, multipart-or-JSON body shape, header set); payload serialization (protobuf or JSON encoding of the minidump plus its metadata); authentication header injection (API key or credential token application); response code handling (success branches for 2xx, retryable branches for 5xx and select 4xx, terminal branches for the remaining 4xx codes); and the transient-versus-terminal error classifier that the retry layer consumes. High branch coverage in this subsystem is the only credible defense against an upload regression that silently drops crash reports. The open-source upload subsystem against which such coverage would be measured is at `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics`.


### §4.2 What "retry coverage" means

Retry coverage denotes the branch coverage achieved by automated tests over the retry policy's code paths. The branches that matter are: backoff schedule computation (typically exponential, parameterized by base delay and max delay); max-attempt cap (the boundary condition at which the retry layer surrenders and the artifact is treated as permanently failed); jitter computation (the randomization that prevents synchronized retry stampedes when many devices fail simultaneously); terminal-error short-circuit (the predicate under which retry is abandoned immediately rather than scheduled, typically for non-recoverable HTTP 4xx codes); and persistence of pending uploads across process restarts (so that a crash that prevented the first upload attempt is still retried on the next app launch). Without coverage of each branch, a regression in any one of them — a backoff that no longer grows, a max-attempt cap that no longer trips, persistence that no longer survives restart — silently degrades the crash-reporting product. Authoritative description of the Crashlytics product behavior that the retry subsystem must preserve is at `https://firebase.google.com/docs/crashlytics/ndk-reports`; the open-source implementation against which such coverage would be measured is at `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics`.


### §4.3 Typical test fixtures

Coverage of the kind described in §4.1 and §4.2 is typically achieved with a small set of well-known fixture categories — these are *illustrative* patterns commonly observed in JVM and Node.js test suites, not prescriptive choices for any particular project, and they are presented here only to convey what kinds of substrates the canonical upload subsystem at `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics` would need to be exercised against. Mock HTTP servers replace the real Crashlytics backend with a programmable substitute that asserts on the incoming request shape and replies with a chosen status code. Fault-injection wrappers around the HTTP client allow tests to simulate transient failures (connection reset, DNS timeout, 503 with `Retry-After`) and terminal failures (401, 403). A virtual-time or fake-clock harness lets the test assert on backoff schedules in milliseconds rather than waiting for them in wall-clock time. A persisted-state simulator restarts the process between test phases (in-memory teardown plus re-instantiation) to verify that pending uploads survive crashes and are retried on the synthetic next launch. Each fixture targets a specific class of branch in §4.1 or §4.2; together they enable end-to-end branch coverage of the upload-and-retry surface. The names of any specific libraries that implement such fixtures are intentionally omitted from this report because they vary by language, by team convention, and over time; the reader who wishes to introduce coverage in a Crashlytics-bearing repository should consult the test directories of the open-source modules cited above for current canonical examples.


### §4.4 Measurement tooling

Branch coverage itself is measured by language-specific coverage instrumentors. On the JVM side of a Crashlytics-bearing repository, JaCoCo is the canonical choice and integrates naturally with the Gradle Android build and with CI-side gates. For hypothetical Node.js code, Istanbul (via its `nyc` CLI) or the V8-native `c8` would be the canonical choice. Pass criteria — a minimum branch-coverage percentage, a no-regression policy versus the prior baseline, mandatory coverage of specific high-risk modules — are conventionally set by the consuming team and enforced in CI. None of these tools is appropriate for the assigned repository per `blitzy/documentation/Technical Specifications.md` §0.6 → "Explicitly Out of Scope" → "Testing infrastructure", which explicitly excludes "No unit test setup (Jest, Mocha)", "No integration test framework", "No test coverage configuration", and "No CI/CD test pipeline".


## §5 Coverage Measurement for the Assigned Repository

The formal test-coverage measurement for the crash report upload and retry mechanisms in the assigned repository is: **0% test coverage across all code paths**. The measurement is total because there are no upload code paths and no retry code paths in this codebase to cover, and there are no tests in this codebase to perform the measurement. Each component of this result is independently verifiable from the repository itself: the absence of an upload client is verifiable from `package.json:dependencies` (no `axios`, `node-fetch`, `got`, `undici`, or `superagent`); the absence of a retry policy is verifiable from `package.json:dependencies` (no `p-retry`, `async-retry`, `cockatiel`, or `retry`) and from the source files themselves (no retry construct in `server.js`, `src/app.js`, `src/middleware/errorHandler.js`, or the route modules); and the absence of any test infrastructure is verifiable from `package.json:scripts.test` (the npm-init default placeholder `echo "Error: no test specified" && exit 1`, which fails with exit code 1 and runs no tests) and from search rows 3, 4, and 6 of §2 above (all returning zero matches).

**Justification by absence**, in the order in which the absences are independently verifiable:

1. `package.json:scripts.test` — the value of this script is the literal placeholder `echo "Error: no test specified" && exit 1`, which is the canonical default emitted by `npm init` when no test runner is selected, and which exits with status 1 unconditionally and runs no tests. It is directly readable in the manifest.
2. The absence of `*.test.js`, `*.spec.js`, `__tests__/`, `tests/`, `test/`, `spec/`, `jest.config.*`, and any coverage outputs is verified independently during discovery in §2 of this report (search rows 3 and 4, both returning 0 matches). `blitzy/documentation/Technical Specifications.md` §0.2 → "Testing Infrastructure Present" records `Current: None` for testing infrastructure as the baseline observation at the time the spec was written; nothing was subsequently added.
3. The `echo "Error: no test specified" && exit 1` value of `package.json:scripts.test` is the canonical placeholder generated by `npm init` when no test runner is selected; in this repository it has remained at the default because, per `blitzy/documentation/Technical Specifications.md` §0.6 → "Explicitly Out of Scope" → "Testing infrastructure", no test runner is in scope for the project. It is not a stub awaiting implementation.
4. `blitzy/documentation/Technical Specifications.md` §0.6 → "Explicitly Out of Scope" → "Testing infrastructure" enumerates "No unit test setup (Jest, Mocha)", "No integration test framework", "No test coverage configuration", and "No CI/CD test pipeline". The "Additional features not mentioned" subsection of the same §0.6 further excludes load-testing tooling. The exclusions were independently corroborated in §2 of this report (search row 6 confirmed zero CI/CD pipelines; the Absent Packages paragraph confirmed zero test frameworks in `package.json` and `package-lock.json`).

**Architectural reasons no upload/retry tests apply**, in the order in which each reason independently precludes the subject matter:

1. Outbound HTTP/HTTPS clients are absent from `package.json:dependencies` — none of `axios`, `node-fetch`, `got`, `undici`, or `superagent` is declared — so there is no upload client to cover. `blitzy/documentation/Technical Specifications.md` §0.4 → "Production Dependencies" enumerates the eight production packages (`express`, `dotenv`, `winston`, `winston-daily-rotate-file`, `morgan`, `helmet`, `cors`, `compression`), all of which are server-inbound or response-decoration packages; none performs outbound HTTP egress. A test of an upload code path that does not exist cannot return a meaningful branch-coverage percentage.
2. No retry library (no `p-retry`, no `async-retry`, no `cockatiel`, no `retry`, or comparable) is declared in `package.json:dependencies`, and the source files contain no retry construct; process-level recovery is provided exclusively by PM2 via `ecosystem.config.js` (`autorestart: true` on line 52, `max_restarts: 10` on line 88, `restart_delay: 4000` on line 94, `max_memory_restart: '1G'` on line 76, `min_uptime: '10s'` on line 82), which restarts the Node.js worker after a crash — it does **not** retry an upload because no upload exists to retry. A test of a retry policy that does not exist cannot return a meaningful branch-coverage percentage.
3. `blitzy/documentation/Technical Specifications.md` §0.6 → "Explicitly Out of Scope" → "Database integration" explicitly records "No database connection or ORM setup", "No data persistence layer", "No database migration system"; the same §0.6 → "Additional features not mentioned" records "No caching layer (Redis)". The system is stateless by design. A persistent retry queue (the substrate that survives process restart in the Crashlytics retry subsystem, see §3.4 of this report) requires durable on-device storage; with no database, no persistence layer, and no cache present, no such queue exists to test.
4. `blitzy/documentation/Technical Specifications.md` §0.6 → "Explicitly Out of Scope" → "Testing infrastructure" enumerates testing as out-of-scope for this project (alongside API documentation, advanced deployment, additional features such as caching, WebSockets, GraphQL, TypeScript, APM, and persistence). Should a future scope expansion ever introduce test infrastructure, the natural injection point — by analogy with mainstream Express testing patterns — would be the Application Factory boundary at `src/app.js`, which `blitzy/documentation/Technical Specifications.md` §0.5 → "New components introduction" explicitly designates as the "Application Factory" whose rationale is "Separation of app config from server bootstrap enables testing". Future work items adjacent to this concern are reserved separately in `blitzy/documentation/Project Guide.md` — Load Testing (Task #5, 1.5h) and Security Audit (Task #6, 1.0h) — and neither overrides the present-state out-of-scope determination.

The 0% measurement is therefore a **verified architectural property**, not a defect. The four architectural reasons enumerated above are mutually reinforcing: even if a test runner were introduced (in violation of `blitzy/documentation/Technical Specifications.md` §0.6 → "Testing infrastructure"), there would be no upload client to test against (no outbound HTTP client is declared in `package.json:dependencies`); even if an upload client were introduced (in violation of the same scope-out determination), there would be no retry policy around it (no retry library is declared in `package.json:dependencies`); even if a retry policy were introduced, there would be no persistent queue to make it durable across restarts (`blitzy/documentation/Technical Specifications.md` §0.6 → "Database integration" and "Additional features not mentioned" → "No caching layer (Redis)"). Introducing any of these components solely to make the 0% measurement non-trivial would require modifications to `package.json` (new dependencies), to existing source files (new code paths to be tested), and to the architecture itself (new outbound surface, new retry semantics, new persistence layer) — all of which fall outside the scope of an analysis report and would each independently violate one or more of the cited tech-spec invariants.


## §6 Citations


### §6.1 Repository file paths cited

- `server.js` (specifically lines 186, 194, 203, 219 for the Node.js process-lifecycle signal handlers)
- `src/app.js`
- `src/config/index.js`
- `src/config/logger.config.js`
- `src/middleware/index.js`
- `src/middleware/errorHandler.js`
- `src/middleware/requestLogger.js`
- `src/routes/index.js`
- `src/routes/api.routes.js`
- `src/routes/health.routes.js`
- `src/utils/logger.js`
- `ecosystem.config.js` (specifically lines 52, 76, 82, 88, 94 for the PM2 restart and recovery directives)
- `package.json`
- `package.json:name`
- `package.json:version`
- `package.json:engines.node`
- `package.json:scripts.test`
- `package.json:dependencies`
- `package.json:devDependencies`
- `package-lock.json`
- `.env.example`
- `.gitignore`
- `README.md`
- `blitzy/documentation/Project Guide.md` (including lines 16 and 37 for the historical `npm audit` result, and the Remaining Tasks table for the Load Testing and Security Audit future work items)
- `blitzy/documentation/Technical Specifications.md`
- `logs/.gitkeep`


### §6.2 Technical Specification sections cited

All citations resolve against the actual headings present in `blitzy/documentation/Technical Specifications.md` (which uses the §0.x numbering scheme, not a §1–§6 scheme):

- §0.1 Intent Clarification → "Core Objective" (defines the project as an Express.js migration of a minimal Node.js HTTP server; no Crashlytics, NDK, or upload feature is identified)
- §0.2 Repository Scope Discovery → "Current Repository Structure" (records the original four-file flat structure)
- §0.2 Repository Scope Discovery → "Testing Infrastructure Present" (records `Current: None`)
- §0.4 Dependency Inventory → "Production Dependencies" (enumerates the eight production packages)
- §0.4 Dependency Inventory → "Development Dependencies" (enumerates `nodemon`)
- §0.5 Implementation Design → "Component Impact Analysis" (enumerates direct modifications and new components)
- §0.5 Implementation Design → "New components introduction" (designates `src/app.js` as Application Factory whose rationale is "Separation of app config from server bootstrap enables testing")
- §0.6 Scope Boundaries → "Exhaustively In Scope" (enumerates the source-code and configuration files in scope)
- §0.6 Scope Boundaries → "Explicitly Out of Scope" → "Database integration" (No database connection or ORM setup; No data persistence layer; No database migration system)
- §0.6 Scope Boundaries → "Explicitly Out of Scope" → "Testing infrastructure" (No unit test setup [Jest, Mocha]; No integration test framework; No test coverage configuration; No CI/CD test pipeline)
- §0.6 Scope Boundaries → "Explicitly Out of Scope" → "Additional features not mentioned" (No caching layer [Redis]; among others)
- §0.7 Execution Parameters → "Constraints and Boundaries" → "Technical constraints" (CommonJS required; Node.js 18+ required)
- §0.8 Rules → "Module System" (CommonJS only; do not mix with ES Modules)
- §0.8 Rules → "Middleware Ordering (Mandatory)" (the 8-stage pipeline)
- §0.8 Rules → "Logging Standards" (Winston usage)


### §6.3 External canonical URLs cited

- `https://firebase.google.com/docs/crashlytics/ndk-reports`
- `https://github.com/firebase/firebase-android-sdk`
- `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics-ndk`
- `https://github.com/firebase/firebase-android-sdk/tree/main/firebase-crashlytics`

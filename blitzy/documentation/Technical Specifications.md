# Technical Specification

# 1. Introduction

## 1.1 EXECUTIVE SUMMARY

### 1.1.1 Project Overview

The `hello_world` project (version 1.0.0) is a Node.js application migration initiative that transforms a minimal, single-file HTTP server into a production-ready Express.js application demonstrating enterprise-grade architecture. The resulting system, documented in `README.md`, embodies modular routing, a comprehensive middleware pipeline, structured logging, environment-based configuration management, and PM2 process management for clustered production deployments.

The codebase has reached **85% completion** (33 of 39 estimated hours), with all core features implemented, validated, and ready for production deployment pending final operational tasks including production environment provisioning and PM2 global installation.

### 1.1.2 Core Business Problem

Per the authoritative project intent declared in `blitzy/documentation/Technical Specifications.md` (Section 0.1), the objective is to transform a minimal, single-file Node.js HTTP server into a production-ready Express.js application with enterprise-grade architecture.

The original implementation suffered from architectural deficiencies that made it unsuitable for production use:

| Limitation | Original State | Impact |
|------------|----------------|--------|
| Flat structure | All files at root level | No separation of concerns |
| No source directory | Code not organized in `src/` | Poor maintainability |
| No configuration system | Hard-coded values in `server.js` | Inflexible across environments |
| No dependencies | Used only Node.js built-in modules | Limited extensibility |

The 5-line original `server.js` provided basic request handling but lacked observability, security headers, graceful shutdown, error handling, and deployment tooling required by enterprise systems.

### 1.1.3 Key Stakeholders and Users

The system serves multiple stakeholder groups, each interacting with the platform through distinct interfaces and workflows:

| Stakeholder | Primary Interface | Use Case |
|-------------|-------------------|----------|
| Application Developers | `npm run dev` (nodemon) | Iterative local development |
| DevOps / Operations | PM2 CLI, log files | Deployment, monitoring, log analysis |
| Load Balancers / Orchestrators | `/health`, `/health/ready` endpoints | Liveness and readiness probes |
| API Consumers | `GET /` endpoint | Application-level integration |
| Security Auditors | Helmet HTTP headers | Security posture review |

Per `blitzy/documentation/Project Guide.md`, the application is self-contained with no external service dependencies, simplifying the operational footprint.

### 1.1.4 Expected Business Impact and Value Proposition

The migration delivers value across four dimensions:

- **Production Readiness**: Establishes a deployable Express.js baseline with security, logging, and process management suitable for cluster-mode hosting.
- **Maintainability**: Introduces modular architecture (`src/routes/`, `src/middleware/`, `src/config/`, `src/utils/`) enabling independent evolution of concerns.
- **Operational Excellence**: Provides health check endpoints, structured JSON logging, graceful shutdown, and PM2 cluster orchestration for high-availability deployment.
- **Reference Architecture**: Serves as a canonical Express.js starting template that demonstrates enterprise patterns for future Node.js services.

---

## 1.2 SYSTEM OVERVIEW

### 1.2.1 Project Context

#### Business Context and Market Positioning

The system is positioned as a production-ready reference implementation that demonstrates an enterprise-grade Node.js web application architecture. It exemplifies the Express.js 4.x ecosystem combined with industry-standard tooling for logging (Winston), security (Helmet), and process orchestration (PM2). The architecture provides a template that can be extended into more complex services while preserving operational best practices from the outset.

#### Current System Limitations Addressed

The migration explicitly resolves the architectural shortcomings of the original implementation. The original `package.json` contained no dependencies, had its `main` entry incorrectly set to `index.js` (rather than `server.js`), and defined no scripts. The original `README.md` carried a warning marking the file as a test asset. The migration replaces these limitations with a structured project, complete dependency manifest, and comprehensive documentation.

#### Integration with Existing Enterprise Landscape

The system integrates with enterprise infrastructure through standardized, lightweight contracts rather than direct service couplings:

| Integration Point | Mechanism | Consumer |
|-------------------|-----------|----------|
| Liveness Probe | `GET /health` returning JSON `{status: "ok"}` | Load balancers, orchestrators |
| Readiness Probe | `GET /health/ready` returning JSON `{status: "ready"}` | Kubernetes-style orchestrators |
| Process Management | PM2 cluster mode via `ecosystem.config.js` | Operations tooling |
| Log Aggregation | Winston transports writing to `logs/combined.log`, `logs/error.log` | Future log aggregation pipeline |
| Environment Configuration | `.env` files loaded via `dotenv` | Configuration management tooling |

### 1.2.2 High-Level Description

#### Primary System Capabilities

The application delivers eight primary capabilities derived from the Express.js framework foundation and surrounding middleware ecosystem:

1. **HTTP Request Handling**: Express.js 4.x request/response processing for the `GET /` Hello World endpoint and health probe endpoints
2. **Security Headers**: Helmet middleware applies Content-Security-Policy, Strict-Transport-Security, X-Frame-Options, and related headers
3. **Cross-Origin Support**: CORS middleware for controlled cross-origin request handling
4. **Response Compression**: gzip compression for response payloads
5. **Structured Request Logging**: Morgan HTTP logger piped to Winston at the `http` log level
6. **Centralized Error Handling**: Environment-aware error responses that hide stack traces in production
7. **Graceful Shutdown**: SIGTERM, SIGINT, `uncaughtException`, and `unhandledRejection` handlers with a 30-second shutdown timeout
8. **Health Monitoring**: Dedicated liveness and readiness endpoints suitable for orchestrator integration

#### Major System Components

The codebase is organized into twelve principal components spanning bootstrap, application composition, routing, middleware, configuration, and utilities:

| Component | Path | Responsibility |
|-----------|------|----------------|
| Server Bootstrap | `server.js` | HTTP server lifecycle, graceful shutdown, process error handlers |
| Application Factory | `src/app.js` | Express composition, middleware pipeline, route mounting |
| Route Aggregator | `src/routes/index.js` | Mounts `/health` and root `/` routers |
| API Routes | `src/routes/api.routes.js` | `GET /` returns `Hello, World!\n` |
| Health Routes | `src/routes/health.routes.js` | `GET /health`, `GET /health/ready` |
| Configuration Loader | `src/config/index.js` | Environment loading, validation, frozen config object |
| Logger Configuration | `src/config/logger.config.js` | Winston levels, transports, retention policies |
| Error Handler | `src/middleware/errorHandler.js` | Centralized error handling with env-aware responses |
| Request Logger | `src/middleware/requestLogger.js` | Morgan + Winston integration |
| Middleware Index | `src/middleware/index.js` | Barrel export for middleware modules |
| Logger Singleton | `src/utils/logger.js` | Winston singleton with rotating file transports |
| PM2 Ecosystem | `ecosystem.config.js` | Cluster mode, env-specific settings, log paths |

The component interaction is illustrated below:

```mermaid
flowchart TB
    subgraph Bootstrap["Bootstrap Layer"]
        ServerJS[server.js<br/>HTTP Lifecycle]
        Ecosystem[ecosystem.config.js<br/>PM2 Cluster Manager]
    end

    subgraph Application["Application Layer"]
        AppJS[src/app.js<br/>Express Factory]
        RoutesIdx[src/routes/index.js<br/>Route Aggregator]
        APIRoutes[src/routes/api.routes.js<br/>GET /]
        HealthRoutes[src/routes/health.routes.js<br/>GET /health, /health/ready]
    end

    subgraph Middleware["Middleware Layer"]
        ErrorHandler[errorHandler.js<br/>Centralized Errors]
        RequestLogger[requestLogger.js<br/>Morgan + Winston]
        MWIndex[middleware/index.js<br/>Barrel Export]
    end

    subgraph Support["Support Layer"]
        Config[config/index.js<br/>Env Loader]
        LoggerCfg[config/logger.config.js<br/>Winston Config]
        Logger[utils/logger.js<br/>Winston Singleton]
    end

    Ecosystem -->|spawns workers| ServerJS
    ServerJS -->|creates app| AppJS
    AppJS -->|mounts| RoutesIdx
    AppJS -->|uses| MWIndex
    RoutesIdx --> APIRoutes
    RoutesIdx --> HealthRoutes
    MWIndex --> ErrorHandler
    MWIndex --> RequestLogger
    AppJS -->|reads| Config
    Logger -->|configured by| LoggerCfg
    RequestLogger -->|writes via| Logger
    ErrorHandler -->|writes via| Logger
```

#### Core Technical Approach

The system adopts a deliberate set of architectural patterns to ensure testability, extensibility, and operational robustness:

| Pattern | Implementation | Purpose |
|---------|----------------|---------|
| Application Factory | `src/app.js` exports a function that constructs and returns the Express app | Separates app composition from server listening for testability |
| Singleton | Winston logger instance shared across modules | Consistent logging context |
| Module Pattern | Each route/middleware module exports single-responsibility functions | Encapsulation and reusability |
| Middleware Chain | Ordered Express middleware pipeline | Sequential request processing |

The middleware pipeline within `src/app.js` is registered in a deterministic, mandatory order:

1. Security headers via `helmet()`
2. CORS via `cors()`
3. Response compression via `compression()`
4. JSON body parsing via `express.json()`
5. URL-encoded body parsing via `express.urlencoded({ extended: true })`
6. Request logging via Morgan (`combined` format in production, `dev` format otherwise) piped to Winston `http` level
7. Application routes mounted at `/`
8. 404 handler that constructs an `Error` with `statusCode = 404`
9. Centralized error handler (always last)

The runtime uses **CommonJS** modules (`require`/`module.exports`), targets **Node.js ≥18.0.0** per the `engines` field in `package.json`, and employs **PM2 cluster mode** with `instances: 'max'` to utilize all CPU cores in production.

### 1.2.3 Success Criteria

#### Measurable Objectives

The migration defines a clear set of objectives, all of which have been validated through the verification activities documented in `blitzy/documentation/Project Guide.md`:

| Objective | Validation Method | Status |
|-----------|-------------------|--------|
| Dependency installation succeeds | `npm install` with zero vulnerabilities | ✅ 141 packages, 0 vulnerabilities |
| All source files compile | Syntax validation across 12 files | ✅ 12 of 12 files pass |
| Backward-compatible root endpoint | `GET /` returns `"Hello, World!"` | ✅ Confirmed |
| Health endpoints respond correctly | `GET /health`, `GET /health/ready` | ✅ Confirmed |

#### Critical Success Factors

The following factors are essential to the project's success and are observable in the deployed configuration:

- **Backward Compatibility**: The `GET /` endpoint must continue to return `"Hello, World!"` exactly as the original `server.js` did, per the constraints in `blitzy/documentation/Technical Specifications.md` Section 0.7
- **Zero Vulnerabilities**: Dependency tree must remain free of high-severity npm advisories
- **Process Resilience**: Graceful shutdown must complete within 30 seconds; PM2 must auto-restart workers exceeding 1GB memory or crashing within minimum uptime thresholds
- **Environment Awareness**: Error responses, log formats, and Morgan formats must adapt automatically based on `NODE_ENV`

#### Key Performance Indicators

The validated KPIs from the Project Guide validation phase are summarized below:

| KPI | Target | Actual |
|-----|--------|--------|
| Source file compilation rate | 100% | 100% (12/12) |
| npm audit vulnerabilities | 0 | 0 |
| Runtime endpoint validation | All endpoints pass | All endpoints pass |
| Migration completion | 39 hours | 33 hours complete (85%) |

The hours breakdown for the completed 33-hour scope is distributed as follows:

| Component | Hours | Component | Hours |
|-----------|-------|-----------|-------|
| Express.js Framework Migration | 8.0 | Logging Infrastructure | 4.0 |
| Routing System | 4.0 | PM2 Configuration | 2.0 |
| Middleware Implementation | 5.0 | Documentation | 2.5 |
| Configuration System | 4.0 | Validation & Testing | 2.0 |
| Package.json Updates | 1.5 | — | — |

---

## 1.3 SCOPE

### 1.3.1 In-Scope Elements

#### Core Features and Functionalities

The in-scope deliverables, enumerated in `blitzy/documentation/Technical Specifications.md` Section 0.6, encompass the complete migration footprint:

| Category | Artifacts | Purpose |
|----------|-----------|---------|
| Source Code | `server.js`, `src/app.js`, `src/routes/*`, `src/middleware/*`, `src/config/*`, `src/utils/*` | Application logic and composition |
| Configuration | `package.json`, `.env`, `.env.example`, `ecosystem.config.js`, `.gitignore` | Dependencies, environment, deployment |
| Documentation | `README.md` | Project-level operating guide |
| Directory Structure | `src/`, `src/routes/`, `src/middleware/`, `src/config/`, `src/utils/`, `logs/` | Codebase organization |

The primary user workflows enabled by the in-scope feature set are:

1. **Local Development Workflow**: Developers run `npm run dev` to launch the server with nodemon auto-restart
2. **Production Deployment Workflow**: Operators execute `npm run pm2:start` to spawn cluster-mode workers managed by PM2
3. **Health Probe Workflow**: Orchestrators poll `/health` and `/health/ready` for liveness and readiness signals
4. **Operational Visibility Workflow**: Log consumers tail `logs/combined.log`, `logs/error.log`, and `logs/out.log` for application telemetry

The essential integrations included in scope are:

- **dotenv → Configuration**: `.env` file loaded at server bootstrap before any module accesses environment variables
- **Winston → File System**: Rotating file transports via `winston-daily-rotate-file` writing structured logs to `logs/`
- **Morgan → Winston**: HTTP request logs piped from Morgan into Winston at the `http` level
- **PM2 → Node.js Processes**: Cluster mode spawns one worker per CPU core via `instances: 'max'`

#### Implementation Boundaries

| Boundary Dimension | Defined Scope |
|--------------------|---------------|
| System Boundary | Single Node.js process tree (PM2-managed cluster of `app.js` workers) |
| User Groups | Developers, DevOps engineers, automated probes, end-user API consumers |
| Deployment Footprint | A single host running PM2; no multi-host orchestration in scope |
| Data Domain | Stateless HTTP request/response only; no persistent data is processed |

The key technical requirements encompassed by the in-scope work include:

- Node.js runtime version ≥18.0.0 (per `package.json` `engines`)
- npm ≥8.0.0 as the exclusive package manager
- CommonJS module system (ES Modules explicitly out of scope per project constraints)
- Three environment variables (`PORT`, `NODE_ENV`, `LOG_LEVEL`), all optional with defined defaults
- npm scripts: `start`, `dev`, `pm2:start`, `pm2:stop`, `pm2:restart`, `pm2:logs`

The validated environment variable contract is summarized below:

| Variable | Required | Default | Allowed Values |
|----------|----------|---------|----------------|
| `PORT` | No | `3000` | Any valid TCP port |
| `NODE_ENV` | No | `development` | `development`, `staging`, `production` |
| `LOG_LEVEL` | No | `info` | `error`, `warn`, `info`, `http`, `debug` |

### 1.3.2 Out-of-Scope Elements

Per `blitzy/documentation/Technical Specifications.md` Section 0.6, the following capabilities are explicitly excluded from this phase. Their omission is deliberate and documented to set clear expectations with stakeholders.

#### Excluded Features and Capabilities

| Category | Excluded Items |
|----------|----------------|
| Persistence | Database connections, ORM, data persistence layer, migrations |
| Security & Identity | User authentication, JWT, session management, RBAC |
| Testing | Unit tests (Jest, Mocha), integration test framework, coverage, CI/CD pipeline |
| API Documentation | Swagger/OpenAPI specs, Postman collections, doc generation |
| Containerization | Docker images, Kubernetes manifests, cloud-specific deployment artifacts |
| Reverse Proxy | Nginx or HAProxy configuration |
| Rate Limiting & Validation | Rate limiters, Joi/express-validator request validation |
| Caching | Redis or in-memory caching layers |
| Real-time / Alternative APIs | WebSocket support, GraphQL implementation |
| Type Safety | TypeScript conversion of the codebase |
| Observability Vendors | New Relic, DataDog, or other APM integrations |
| Performance Testing | Custom performance monitoring, load testing configuration |

#### Future Phase Considerations

The following items are not addressed in the current phase but represent natural next steps for a future iteration:

- **API Versioning**: Introduction of `/v1`, `/v2` route prefixes for backward-compatible API evolution
- **Internationalization**: i18n libraries for multi-locale response content
- **Feature Flags**: Runtime feature toggling infrastructure
- **Microservices Decomposition**: Splitting the application into independently deployable services
- **Production Environment Provisioning**: Final 1-hour task in `blitzy/documentation/Project Guide.md` remaining-work list
- **Log Aggregation Setup**: Forwarding `logs/` content to centralized aggregation (1.5-hour future task)
- **Load Testing**: Performance characterization under expected load (1.5-hour future task)
- **Security Audit**: Formal security review of Helmet defaults and CORS policy (1.0-hour future task)

#### Integration Points Not Covered

- No connections to external authentication providers (OAuth, SAML, OIDC)
- No message queue integration (RabbitMQ, Kafka, SQS)
- No third-party API client integrations
- No external secrets management (Vault, AWS Secrets Manager)
- No service mesh participation (Istio, Linkerd)

#### Unsupported Use Cases

The following use cases are not supported by the current implementation and would require additional engineering work:

- **Multi-tenant request handling**: No tenant isolation logic
- **File upload processing**: No multipart parsing middleware configured
- **Server-Sent Events / streaming responses**: Standard request/response only
- **Background job processing**: No queue worker or scheduled job framework
- **Distributed tracing**: No OpenTelemetry or tracing context propagation

---

## 1.4 References

### 1.4.1 Files Examined

- `README.md` — Top-level project overview, feature inventory, npm scripts, project structure, architecture description, endpoint catalog, environment variables, deployment instructions, and security features
- `package.json` — Package manifest (version 1.0.0), 8 production and 1 development dependencies, npm scripts (`start`, `dev`, `pm2:*`), `engines` (Node ≥18.0.0)
- `server.js` — Application bootstrap, graceful shutdown handlers (SIGTERM, SIGINT, `uncaughtException`, `unhandledRejection`), 30-second shutdown timeout, `dotenv` configuration loading
- `ecosystem.config.js` — PM2 cluster mode configuration, environment-specific settings (development, production, staging), log file paths, restart policies, 1GB memory limit
- `.env.example` — Environment variable template defining `PORT`, `NODE_ENV`, and `LOG_LEVEL` defaults
- `src/app.js` — Express application factory with the 8-step middleware pipeline (helmet → cors → compression → body parsing → morgan → routes → 404 → error handler)
- `src/routes/index.js` — Route aggregator mounting `/health` and `/` sub-routers
- `src/routes/api.routes.js` — `GET /` route returning `Hello, World!\n` with `text/plain` content type
- `src/routes/health.routes.js` — `GET /health` returning `{status: "ok"}` and `GET /health/ready` returning `{status: "ready"}` with ISO timestamps
- `blitzy/documentation/Project Guide.md` — Migration completion status (85%, 33 of 39 hours), validation results, hours breakdown, dependencies inventory, risks, remaining tasks
- `blitzy/documentation/Technical Specifications.md` — Authoritative project intent (Section 0.1), original state (0.2), framework selection (0.4), design patterns (0.5), scope boundaries (0.6), execution parameters and constraints (0.7)

### 1.4.2 Folders Explored

- `""` (repository root) — Identified `server.js`, `package.json`, `ecosystem.config.js`, `.env.example`, `README.md`, and the `blitzy/` and `src/` subtrees
- `blitzy/` — Documentation root containing the authoritative agent guidance materials
- `blitzy/documentation/` — Source of `Project Guide.md` and `Technical Specifications.md`
- `src/` — Source root containing `app.js` and the modular subdirectories
- `src/routes/` — Express router modules for application and health endpoints
- `src/middleware/` — Centralized error handler, request logger, and middleware barrel export
- `src/config/` — Configuration loader and Winston logger configuration
- `src/utils/` — Winston logger singleton with rotating file transports

# 2. Product Requirements

This section enumerates the discrete, testable features of the `hello_world` Node.js application migration project (version 1.0.0). Each feature is grounded in the source code observed in the repository (`server.js`, `src/`, `ecosystem.config.js`, `package.json`, `.env.example`) and the authoritative constraints set in `blitzy/documentation/Technical Specifications.md`. The Product Requirements expand the high-level capabilities introduced in Section 1.2.2 (System Overview → Primary System Capabilities) into auditable units of work, complete with acceptance criteria, validation rules, and traceability.

## 2.1 FEATURE CATALOG

The system is composed of 18 discrete features grouped across six functional categories. Each feature carries a unique identifier in the `F-XXX` format and a status reflecting the 85% migration completion documented in Section 1.1.1.

### 2.1.1 Feature Inventory Overview

| Feature ID | Feature Name | Category | Priority |
|------------|--------------|----------|----------|
| F-001 | Express.js Web Application Framework | Application Framework | Critical |
| F-002 | HTTP Server Bootstrap & Process Lifecycle | Bootstrap | Critical |
| F-003 | Graceful Shutdown Handling | Reliability | Critical |
| F-004 | Security Headers (Helmet) | Security | Critical |
| F-005 | CORS (Cross-Origin Resource Sharing) | Security | High |
| F-006 | Response Compression (gzip) | Performance | Medium |
| F-007 | Body Parsing (JSON + URL-Encoded) | Application Framework | High |
| F-008 | HTTP Request Logging (Morgan + Winston) | Observability | High |
| F-009 | Modular Routing System (Express Router) | Application Framework | Critical |
| F-010 | Hello World API Endpoint | API Surface | Critical |
| F-011 | Health Check Endpoints | API Surface | Critical |
| F-012 | 404 Not Found Handler | Error Handling | High |
| F-013 | Centralized Error Handling | Error Handling | Critical |
| F-014 | Environment Configuration & Validation | Configuration | Critical |
| F-015 | Structured Logging (Winston) | Observability | Critical |
| F-016 | PM2 Process Management | Deployment | High |
| F-017 | Development Tooling (nodemon) | Developer Experience | Medium |
| F-018 | npm Scripts (Workflow Automation) | Developer Experience | High |

### 2.1.2 F-001: Express.js Web Application Framework

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-001 |
| Category | Application Framework |
| Priority | Critical |
| Status | Completed |

#### Description

- **Overview**: Adoption of Express.js 4.21.0 as the HTTP application framework, replacing the original native `http` module implementation. The Express instance is constructed through an Application Factory pattern in `src/app.js` that exports a fully configured `app` object without binding to a port, enabling separation of composition from server bootstrap.
- **Business Value**: Establishes the Express.js middleware ecosystem as the foundation for security, logging, compression, routing, and error handling — converting a 5-line HTTP server into a production-grade reference architecture.
- **User Benefits**: Developers gain access to a mature middleware ecosystem; operators receive a standardized HTTP stack with predictable request flow; API consumers benefit from consistent header and error semantics.
- **Technical Context**: Runs on Node.js ≥18.0.0 (per `package.json` `engines`), uses the CommonJS module system, and exposes `app` for both `server.js` bootstrap and future test harness integration.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | None (foundational) |
| System Dependencies | Node.js ≥18.0.0, npm ≥8.0.0 |
| External Dependencies | `express@^4.21.0` |
| Integration Requirements | Hosts all middleware (F-004 through F-008, F-012, F-013) and routing (F-009) |

### 2.1.3 F-002: HTTP Server Bootstrap & Process Lifecycle

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-002 |
| Category | Bootstrap |
| Priority | Critical |
| Status | Completed |

#### Description

- **Overview**: The `server.js` entry point loads environment variables via `dotenv` before any other module, imports the configured Express application from `src/app.js`, and calls `app.listen(PORT, ...)` to bind the HTTP listener. The bootstrap logs startup metadata (port, environment, production flag, process ID) and registers handlers for `EACCES` and `EADDRINUSE` port-binding errors.
- **Business Value**: Provides the single, well-defined entry point for both `npm start` (direct Node.js execution) and PM2-managed cluster workers, ensuring identical bootstrap semantics across deployment modes.
- **User Benefits**: Developers see clear startup diagnostics; operators receive descriptive failure messages when ports are unavailable or require elevated privileges.
- **Technical Context**: Exports the server instance for testing; relies on configuration loaded by F-014 and the logger established by F-015.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-001 (Express app), F-014 (Configuration), F-015 (Logger) |
| System Dependencies | OS-level port binding privileges; available TCP port (default 3000) |
| External Dependencies | `dotenv@^16.4.5` |
| Integration Requirements | Invoked by `node server.js` or PM2 (`ecosystem.config.js` `script: 'server.js'`) |

### 2.1.4 F-003: Graceful Shutdown Handling

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-003 |
| Category | Reliability |
| Priority | Critical |
| Status | Completed |

#### Description

- **Overview**: The `gracefulShutdown(signal)` function in `server.js` orchestrates a clean process termination by calling `server.close()` to stop accepting new connections, allowing in-flight requests to complete, and enforcing a 30-second `SHUTDOWN_TIMEOUT` after which the process is forcibly terminated. An `isShuttingDown` flag prevents duplicate shutdown sequences.
- **Business Value**: Eliminates connection drops during deployments and worker restarts, enabling zero-downtime rolling updates orchestrated by PM2, Docker, or Kubernetes.
- **User Benefits**: API consumers experience minimal disruption during deployments; operators get reliable deployment semantics with bounded shutdown duration.
- **Technical Context**: Triggered by SIGTERM (PM2/Docker/Kubernetes), SIGINT (Ctrl+C), `uncaughtException`, and `unhandledRejection`. All paths funnel through the same handler for consistent behavior.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-002 (Server instance to close), F-015 (Shutdown logging) |
| System Dependencies | POSIX signal delivery from process manager or shell |
| External Dependencies | None (Node.js built-in `process` module) |
| Integration Requirements | Coordinated with PM2 `kill_timeout: 5000` and `listen_timeout: 8000` (F-016) |

### 2.1.5 F-004: Security Headers (Helmet)

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-004 |
| Category | Security |
| Priority | Critical |
| Status | Completed |

#### Description

- **Overview**: The Helmet 8.0.0 middleware is registered FIRST in the Express middleware pipeline at `src/app.js` line 49 (`app.use(helmet())`), applying Helmet's secure defaults including Content-Security-Policy (CSP), Strict-Transport-Security (HSTS), X-Frame-Options, X-Content-Type-Options, and Referrer-Policy headers.
- **Business Value**: Provides defense-in-depth against XSS, clickjacking, MIME-sniffing, and downgrade attacks at zero implementation cost. Satisfies baseline security audit requirements.
- **User Benefits**: API consumers benefit from secure-by-default browser behaviors; security auditors observe compliance with industry-standard header recommendations.
- **Technical Context**: Must be registered first to ensure headers are present on all responses, including error responses. Validated via `curl -I` per `blitzy/documentation/Project Guide.md`.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-001 (Express application instance) |
| System Dependencies | None |
| External Dependencies | `helmet@^8.0.0` |
| Integration Requirements | First entry in mandatory middleware ordering (per Section 1.2.2 and Tech Spec Section 0.8) |

### 2.1.6 F-005: CORS (Cross-Origin Resource Sharing)

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-005 |
| Category | Security |
| Priority | High |
| Status | In Development |

#### Description

- **Overview**: The CORS 2.8.5 middleware is registered SECOND in the pipeline (`src/app.js` line 56), currently using default configuration. The default configuration permits all origins, which is appropriate for development but must be hardened for production deployments.
- **Business Value**: Enables cross-origin browser clients to consume the API while providing a centralized policy enforcement point.
- **User Benefits**: Browser-based clients can call the API without CORS errors; security policy can be tightened without source code changes elsewhere.
- **Technical Context**: Currently flagged as "In Development" because the CORS Configuration Review task (0.5 hours) is listed in the remaining-work section of `blitzy/documentation/Project Guide.md` to replace the wildcard configuration with explicit allowed origins for production.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-001 (Express application instance) |
| System Dependencies | None |
| External Dependencies | `cors@^2.8.5` |
| Integration Requirements | Must follow F-004 (Helmet) and precede F-006 (Compression) in middleware ordering |

### 2.1.7 F-006: Response Compression (gzip)

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-006 |
| Category | Performance |
| Priority | Medium |
| Status | Completed |

#### Description

- **Overview**: The `compression@^1.7.5` middleware is registered THIRD in the pipeline (`src/app.js` line 62) using default settings, applying gzip/deflate compression to response bodies based on the `Accept-Encoding` header negotiation.
- **Business Value**: Reduces bandwidth utilization and improves perceived latency for clients on constrained networks.
- **User Benefits**: API consumers receive smaller payloads; operators see reduced egress costs for text-based responses.
- **Technical Context**: Default thresholds apply (typically 1KB minimum payload). Compression operates transparently regardless of route or content type.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-001 (Express application instance) |
| System Dependencies | None |
| External Dependencies | `compression@^1.7.5` |
| Integration Requirements | Must follow F-005 (CORS) and precede F-007 (Body Parsing) in middleware ordering |

### 2.1.8 F-007: Body Parsing (JSON + URL-Encoded)

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-007 |
| Category | Application Framework |
| Priority | High |
| Status | Completed |

#### Description

- **Overview**: Express built-in body parsers are registered at positions 4 and 5 of the pipeline: `express.json()` parses `application/json` request bodies, and `express.urlencoded({ extended: true })` parses `application/x-www-form-urlencoded` bodies with support for rich nested objects and arrays.
- **Business Value**: Provides idiomatic request body access (`req.body`) for any future POST/PUT/PATCH handlers without requiring a separate `body-parser` package.
- **User Benefits**: Developers receive parsed bodies as JavaScript objects; clients can submit JSON or form-encoded payloads interchangeably.
- **Technical Context**: Uses Express 4.x built-in parsers (eliminates the historical `body-parser` dependency). `extended: true` is required for parsing arrays/objects from form encoding.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-001 (Express application instance) |
| System Dependencies | None |
| External Dependencies | None (built into Express) |
| Integration Requirements | Position 4 (JSON) and 5 (URL-encoded) in middleware pipeline |

### 2.1.9 F-008: HTTP Request Logging (Morgan + Winston Integration)

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-008 |
| Category | Observability |
| Priority | High |
| Status | Completed |

#### Description

- **Overview**: Morgan 1.10.0 is registered as the sixth pipeline middleware in `src/app.js` with environment-aware format selection (`combined` Apache-format in production, `dev` colorized format otherwise). Output is piped to Winston's `http` level via the stream interface exposed by `src/utils/logger.js`. The factory in `src/middleware/requestLogger.js` accepts a `skipHealthChecks` option that filters URLs beginning with `/health` to reduce log volume.
- **Business Value**: Provides standardized HTTP access logs compatible with downstream analytics tooling while consolidating all output through the central Winston logger.
- **User Benefits**: Operators receive uniform request telemetry; developers see human-readable colorized logs during local development.
- **Technical Context**: Bridges Morgan's stream-based output to Winston's level-based logger via `logger.stream.write`. Health-check noise can be suppressed without altering core middleware code.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-001 (Express), F-015 (Winston logger) |
| System Dependencies | Writable stdout/stderr and log directory |
| External Dependencies | `morgan@^1.10.0` |
| Integration Requirements | Position 6 in mandatory middleware ordering (after body parsing, before routes) |

### 2.1.10 F-009: Modular Routing System (Express Router)

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-009 |
| Category | Application Framework |
| Priority | Critical |
| Status | Completed |

#### Description

- **Overview**: Routing is decomposed into three modules: an aggregator (`src/routes/index.js`) that mounts a health router under `/health` and an API router under `/`, a health module (`src/routes/health.routes.js`), and an API module (`src/routes/api.routes.js`). The aggregator mounts `/health` BEFORE `/` to ensure health-check paths take precedence over the catch-all root.
- **Business Value**: Establishes a scalable routing convention that supports independent evolution of API surfaces without modifying the application factory.
- **User Benefits**: Developers can add new routers without touching `src/app.js`; operators benefit from deterministic route precedence for health probes.
- **Technical Context**: Uses `express.Router()` for each module. The aggregator is the only consumer mounted in `src/app.js` (`app.use('/', routes)`), preserving a single point of integration.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-001 (Express), F-010 (Hello World endpoint), F-011 (Health endpoints) |
| System Dependencies | None |
| External Dependencies | None (Express built-in `Router`) |
| Integration Requirements | Mounted at position 6 (after request logging) in middleware pipeline |

### 2.1.11 F-010: Hello World API Endpoint (Backward Compatibility)

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-010 |
| Category | API Surface |
| Priority | Critical |
| Status | Completed |

#### Description

- **Overview**: The `GET /` route in `src/routes/api.routes.js` returns the literal string `Hello, World!\n` with HTTP status 200 and `Content-Type: text/plain`. This preserves the exact behavior of the original 5-line `server.js` for backward compatibility.
- **Business Value**: Satisfies the explicit success criterion declared in Tech Spec Section 0.1 and 0.7 — backward compatibility with the original endpoint is mandatory.
- **User Benefits**: Existing API consumers experience zero behavioral change; the migration is observably transparent.
- **Technical Context**: Synchronous, stateless, side-effect-free handler. Validated by curl-based integration testing per `blitzy/documentation/Project Guide.md` line 63.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-001 (Express), F-009 (Router) |
| System Dependencies | None |
| External Dependencies | None |
| Integration Requirements | Mounted at root path `/` via aggregator |

### 2.1.12 F-011: Health Check Endpoints

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-011 |
| Category | API Surface |
| Priority | Critical |
| Status | Completed |

#### Description

- **Overview**: Two health endpoints are exposed: `GET /health` returns `{status: "ok", timestamp: <ISO8601>}` for liveness probes, and `GET /health/ready` returns `{status: "ready", timestamp: <ISO8601>}` for readiness probes. Both endpoints respond with HTTP 200, perform no state checks, and complete synchronously.
- **Business Value**: Enables seamless integration with load balancers, PM2 process supervision, and Kubernetes-style orchestrators per the integration matrix in Section 1.2.1.
- **User Benefits**: Operators integrate the application with standard orchestration tooling without custom probe logic; the application announces itself as available.
- **Technical Context**: Intentionally lightweight to avoid cascading failures; future enhancements (e.g., dependency health checks) are out of current scope per Section 1.3.2.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-001 (Express), F-009 (Router) |
| System Dependencies | None |
| External Dependencies | None |
| Integration Requirements | Mounted under `/health` prefix; precedes root `/` mount to ensure path precedence |

### 2.1.13 F-012: 404 Not Found Handler

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-012 |
| Category | Error Handling |
| Priority | High |
| Status | Completed |

#### Description

- **Overview**: A catch-all middleware registered at position 7 in `src/app.js` (after all routes, before the error handler) creates an `Error` object with `statusCode = 404` and a message including the unmatched `req.originalUrl`. The error is forwarded to the centralized error handler via `next(error)`.
- **Business Value**: Ensures consistent error response shape for unknown routes, routing all 404 responses through the same logging and formatting pipeline as other errors.
- **User Benefits**: API consumers receive structured JSON errors instead of Express default HTML responses; operators observe 404s in structured logs.
- **Technical Context**: Validated by issuing `GET /nonexistent` and observing a 404 response per `blitzy/documentation/Project Guide.md` line 66.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-001 (Express), F-009 (Routing), F-013 (Error handler downstream) |
| System Dependencies | None |
| External Dependencies | None |
| Integration Requirements | Position 7 in middleware ordering, immediately before centralized error handler |

### 2.1.14 F-013: Centralized Error Handling

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-013 |
| Category | Error Handling |
| Priority | Critical |
| Status | Completed |

#### Description

- **Overview**: A four-argument Express error middleware (`(err, req, res, next)`) in `src/middleware/errorHandler.js` resolves the response status via `err.statusCode || err.status || 500`, logs the error with structured context (method, originalUrl, IP, User-Agent, timestamp) through Winston, and emits an environment-aware JSON response. In production, responses include only `{status, message}` with 5xx errors masked as "Internal server error"; in non-production environments, responses include `stack`, `statusCode`, optional `code`, and optional `details`.
- **Business Value**: Prevents leakage of stack traces and internal error details to clients in production while preserving full diagnostic context for developers and operators.
- **User Benefits**: Security teams gain assurance against information disclosure; developers receive rich error context locally.
- **Technical Context**: Registered LAST in the middleware chain per Express's four-argument error-middleware contract. Validation confirms 404 and error paths through this handler.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-001 (Express), F-015 (Winston logger) |
| System Dependencies | None |
| External Dependencies | None |
| Integration Requirements | Position 8 (terminal) in middleware ordering; receives errors from F-012 and any route handler |

### 2.1.15 F-014: Environment Configuration & Validation (dotenv)

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-014 |
| Category | Configuration |
| Priority | Critical |
| Status | Completed |

#### Description

- **Overview**: The `src/config/index.js` module loads variables from `.env` via dotenv 16.4.5 (`dotenv.config({ path: path.resolve(process.cwd(), '.env') })`), then validates them through a `validateConfig` function. The validated configuration is exposed as a frozen object containing `port`, `nodeEnv`, `logLevel`, `isProduction`, and `isDevelopment`. Three variables are supported, all optional with defaults: `PORT` (3000), `NODE_ENV` (`development`), and `LOG_LEVEL` (`info`).
- **Business Value**: Centralizes configuration access, prevents accidental mutation through `Object.freeze`, and validates inputs at startup rather than at runtime.
- **User Benefits**: Operators receive immediate validation feedback if `.env` contains invalid values; developers can rely on consistent configuration semantics across the codebase.
- **Technical Context**: Port must be a numeric integer between 0 and 65535. `NODE_ENV` must match `/^[a-zA-Z0-9_-]+$/`. `LOG_LEVEL` must be one of `error`, `warn`, `info`, `http`, `verbose`, `debug`, `silly`. Production warnings are emitted when `PORT` or `LOG_LEVEL` is missing from the environment.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | None (loaded before any other module) |
| System Dependencies | Read access to `.env` (optional file) and `process.env` |
| External Dependencies | `dotenv@^16.4.5`, Node.js `path` module |
| Integration Requirements | Loaded first by `server.js` (`require('dotenv').config()`); consumed by F-002, F-015, F-016 |

### 2.1.16 F-015: Structured Logging (Winston)

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-015 |
| Category | Observability |
| Priority | Critical |
| Status | Completed |

#### Description

- **Overview**: A Winston 3.17.0 singleton in `src/utils/logger.js` exposes the application logger configured by `src/config/logger.config.js`. Custom log levels (`error: 0`, `warn: 1`, `info: 2`, `http: 3`, `debug: 4`) are defined with a corresponding color scheme. The default level is `debug` in development and `info` in production, overridable via `LOG_LEVEL`. A console transport is always active; two daily-rotate file transports (combined log retained 14 days; error-only log retained 30 days, both 20MB per file, gzipped archives) are activated in production or when `LOG_TO_FILE=true`. `exitOnError: false` prevents process termination on handled exceptions; transport errors are surfaced via `console.error` to avoid recursion.
- **Business Value**: Provides structured, queryable logs in JSON format for production aggregation pipelines while preserving developer ergonomics with colorized console output in development.
- **User Benefits**: Operators get retention-managed log files ready for ingestion into ELK/CloudWatch; developers see human-friendly output during local work.
- **Technical Context**: Exposes a `stream.write` interface enabling Morgan integration (F-008). Rotate events are logged; transport errors are isolated to prevent logger feedback loops.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-014 (Configuration, indirectly via `NODE_ENV` reading) |
| System Dependencies | Writable `logs/` directory (when file transports active) |
| External Dependencies | `winston@^3.17.0`, `winston-daily-rotate-file@^5.0.0` |
| Integration Requirements | Consumed by F-002 (bootstrap), F-008 (request logging), F-013 (error handler), F-003 (shutdown logging) |

### 2.1.17 F-016: PM2 Process Management (Production)

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-016 |
| Category | Deployment |
| Priority | High |
| Status | In Development |

#### Description

- **Overview**: The `ecosystem.config.js` file defines the PM2 cluster-mode configuration for the application named `hello-world`. Workers run `server.js` in cluster mode with `instances: 'max'` (one worker per CPU core). Operational policies include `autorestart: true`, `max_memory_restart: '1G'`, `min_uptime: '10s'`, `max_restarts: 10`, `restart_delay: 4000` ms, `kill_timeout: 5000` ms, and `listen_timeout: 8000` ms. Logs are written to `logs/combined.log`, `logs/error.log`, and `logs/out.log` with `merge_logs: true` and `log_date_format: 'YYYY-MM-DD HH:mm:ss Z'`. Three environment blocks supply variables for development (`env`), production (`env_production`), and staging (`env_staging`).
- **Business Value**: Delivers horizontal CPU scaling, automatic crash recovery, and unified log management without containerization, satisfying single-host deployment requirements per Section 1.3.1.
- **User Benefits**: Operators issue `npm run pm2:start` to launch the production deployment; consistent restart policies prevent infinite crash loops.
- **Technical Context**: Status is "In Development" because two remaining tasks in `blitzy/documentation/Project Guide.md` (Production Environment Configuration — 1.0h; PM2 Global Installation — 0.5h) are pending. Watch mode is disabled in production; `ignore_watch` excludes `node_modules`, `logs`, `.git`, and `*.log`. A commented `pm2 deploy` scaffold targets `production-server.example.com` and `staging-server.example.com`.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-002 (Server bootstrap entry), F-003 (Graceful shutdown), F-014 (Environment config) |
| System Dependencies | PM2 global installation (≥5.0.0), available CPU cores, writable `logs/` directory |
| External Dependencies | PM2 runtime (peer/global, not a package dependency) |
| Integration Requirements | Coordinates with F-003 via `kill_timeout` (5s) shorter than `SHUTDOWN_TIMEOUT` (30s) |

### 2.1.18 F-017: Development Tooling (nodemon)

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-017 |
| Category | Developer Experience |
| Priority | Medium |
| Status | Completed |

#### Description

- **Overview**: nodemon 3.1.7 is declared as a `devDependencies` entry and invoked via `npm run dev` (`nodemon server.js`). It restarts the Node.js process automatically when source files change.
- **Business Value**: Reduces developer iteration time by eliminating manual server restarts.
- **User Benefits**: Developers observe changes immediately after saving files.
- **Technical Context**: Used exclusively in development; not bundled in production installs when `NODE_ENV=production`.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-002 (Server bootstrap) |
| System Dependencies | Local development workstation |
| External Dependencies | `nodemon@^3.1.7` (dev only) |
| Integration Requirements | Invoked via `npm run dev` script |

### 2.1.19 F-018: npm Scripts (Workflow Automation)

#### Metadata

| Attribute | Value |
|-----------|-------|
| Unique ID | F-018 |
| Category | Developer Experience |
| Priority | High |
| Status | Completed |

#### Description

- **Overview**: `package.json` defines seven npm scripts: `start` (direct Node.js execution), `dev` (nodemon), `pm2:start`, `pm2:stop`, `pm2:restart`, `pm2:logs`, and a placeholder `test` script that intentionally exits with error code 1 per the explicit out-of-scope decision for testing infrastructure.
- **Business Value**: Provides a consistent, discoverable interface for launching the application across local, PM2, and CI/CD contexts.
- **User Benefits**: Developers and operators interact with a uniform `npm run <script>` interface; tooling integrations rely on standardized script names.
- **Technical Context**: The intentionally failing `test` script signals (and enforces) the documented out-of-scope status of test infrastructure per Section 1.3.2.

#### Dependencies

| Dependency Type | Item |
|-----------------|------|
| Prerequisite Features | F-002 (Server bootstrap), F-016 (PM2 config), F-017 (nodemon) |
| System Dependencies | npm ≥8.0.0 |
| External Dependencies | None |
| Integration Requirements | Scripts invoke `server.js` directly or via PM2 (`ecosystem.config.js`) |

---

## 2.2 FUNCTIONAL REQUIREMENTS TABLES

Each feature decomposes into one or more functional requirements with the identifier pattern `F-XXX-RQ-YYY`. Requirements include acceptance criteria, priority (MoSCoW), complexity, technical specifications, and validation rules.

### 2.2.1 F-001 Requirements: Express.js Web Application Framework

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-001-RQ-001 | Application factory in `src/app.js` constructs and returns an Express app instance | Must-Have | Low |
| F-001-RQ-002 | App composition is decoupled from `app.listen` (no port binding inside factory) | Must-Have | Low |
| F-001-RQ-003 | Application uses Express 4.x semantics (no Express 5 breaking changes) | Must-Have | Low |
| F-001-RQ-004 | Application uses CommonJS modules exclusively (no ES Module syntax) | Must-Have | Low |

| Specification | F-001-RQ-001 → F-001-RQ-004 |
|---------------|-----------------------------|
| Input Parameters | None (factory accepts no arguments) |
| Output/Response | Configured Express `Application` instance exported via `module.exports` |
| Performance Criteria | App construction completes synchronously at module load |
| Data Requirements | None |

| Validation Rule | F-001-RQ-001 → F-001-RQ-004 |
|------------------|------------------------------|
| Business Rules | App MUST be reusable across `server.js` bootstrap and future test harnesses |
| Data Validation | None (no data flowing through factory) |
| Security Requirements | Helmet (F-004) MUST be the first middleware applied |
| Compliance Requirements | Mandatory middleware order per Tech Spec Section 0.8 |

### 2.2.2 F-002 Requirements: HTTP Server Bootstrap & Process Lifecycle

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-002-RQ-001 | `server.js` loads environment via `dotenv.config()` before any other import | Must-Have | Low |
| F-002-RQ-002 | Server binds to the configured PORT (default 3000) via `app.listen` | Must-Have | Low |
| F-002-RQ-003 | Startup logs include port, environment, production flag, and PID | Must-Have | Low |
| F-002-RQ-004 | Port binding errors `EACCES` and `EADDRINUSE` produce descriptive messages | Must-Have | Low |
| F-002-RQ-005 | Server instance is exported from `server.js` for testability | Should-Have | Low |

| Specification | F-002-RQ-001 → F-002-RQ-005 |
|---------------|------------------------------|
| Input Parameters | Environment variables `PORT`, `NODE_ENV`, `LOG_LEVEL` |
| Output/Response | Running HTTP listener; structured startup log entries |
| Performance Criteria | Server enters LISTENING state within seconds of process start |
| Data Requirements | Access to validated config from F-014 |

| Validation Rule | F-002-RQ-001 → F-002-RQ-005 |
|------------------|------------------------------|
| Business Rules | Environment MUST be loaded first to ensure all modules see correct values |
| Data Validation | PORT validation occurs in F-014 prior to binding |
| Security Requirements | Privileged ports (<1024) require elevated privileges (handled via `EACCES`) |
| Compliance Requirements | None |

### 2.2.3 F-003 Requirements: Graceful Shutdown Handling

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-003-RQ-001 | `gracefulShutdown(signal)` calls `server.close()` to stop accepting connections | Must-Have | Medium |
| F-003-RQ-002 | Forced exit after `SHUTDOWN_TIMEOUT = 30000` ms if close does not complete | Must-Have | Medium |
| F-003-RQ-003 | `isShuttingDown` flag prevents concurrent shutdown sequences | Must-Have | Low |
| F-003-RQ-004 | Handlers registered for SIGTERM, SIGINT, `uncaughtException`, `unhandledRejection` | Must-Have | Medium |
| F-003-RQ-005 | Shutdown progress is logged (signal name, PID, lifecycle state) | Must-Have | Low |

| Specification | F-003-RQ-001 → F-003-RQ-005 |
|---------------|------------------------------|
| Input Parameters | Signal name (string) or Error object (for uncaught exceptions) |
| Output/Response | Process exit; log entries describing the shutdown sequence |
| Performance Criteria | Active connections complete within 30 seconds or are forcibly terminated |
| Data Requirements | Access to F-002 server instance and F-015 logger |

| Validation Rule | F-003-RQ-001 → F-003-RQ-005 |
|------------------|------------------------------|
| Business Rules | Zero-downtime deployments depend on bounded shutdown duration |
| Data Validation | None |
| Security Requirements | Process must NOT continue running after `uncaughtException` |
| Compliance Requirements | PM2 `kill_timeout: 5000` ms must be respected; SIGKILL fallback honored |

### 2.2.4 F-004 Requirements: Security Headers (Helmet)

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-004-RQ-001 | `helmet()` is registered as the FIRST middleware in `src/app.js` | Must-Have | Low |
| F-004-RQ-002 | All HTTP responses include Helmet's default security headers | Must-Have | Low |
| F-004-RQ-003 | Headers include CSP, HSTS, X-Frame-Options, X-Content-Type-Options | Must-Have | Low |

| Specification | F-004-RQ-001 → F-004-RQ-003 |
|---------------|------------------------------|
| Input Parameters | None (uses Helmet defaults) |
| Output/Response | Security headers appended to every HTTP response |
| Performance Criteria | Negligible overhead per request |
| Data Requirements | None |

| Validation Rule | F-004-RQ-001 → F-004-RQ-003 |
|------------------|------------------------------|
| Business Rules | Headers MUST be present on error responses as well as success responses |
| Data Validation | None |
| Security Requirements | Validated via `curl -I` against running server (per Project Guide validation) |
| Compliance Requirements | Defense-in-depth against XSS, clickjacking, MIME-sniffing |

### 2.2.5 F-005 Requirements: CORS

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-005-RQ-001 | `cors()` middleware is registered SECOND in the pipeline | Must-Have | Low |
| F-005-RQ-002 | Default configuration allows cross-origin requests during development | Should-Have | Low |
| F-005-RQ-003 | Production deployments must replace wildcard origin with explicit allowlist | Should-Have | Medium |

| Specification | F-005-RQ-001 → F-005-RQ-003 |
|---------------|------------------------------|
| Input Parameters | Optional `cors` options object (future production hardening) |
| Output/Response | `Access-Control-Allow-*` headers on responses |
| Performance Criteria | Negligible overhead per request |
| Data Requirements | None |

| Validation Rule | F-005-RQ-001 → F-005-RQ-003 |
|------------------|------------------------------|
| Business Rules | Wildcard `*` origin is forbidden for production per Tech Spec Section 0.8 |
| Data Validation | Origin header validation occurs at CORS middleware layer |
| Security Requirements | Production allowlist MUST be enumerated per remaining-work item in Project Guide |
| Compliance Requirements | None |

### 2.2.6 F-006 Requirements: Response Compression

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-006-RQ-001 | `compression()` middleware is registered THIRD in the pipeline | Must-Have | Low |
| F-006-RQ-002 | Compression respects `Accept-Encoding` negotiation | Must-Have | Low |

| Specification | F-006-RQ-001 → F-006-RQ-002 |
|---------------|------------------------------|
| Input Parameters | None (uses defaults) |
| Output/Response | gzip/deflate-encoded response bodies when supported by client |
| Performance Criteria | Reduces text payload size by typical gzip ratios (~70-80% for HTML/JSON) |
| Data Requirements | None |

| Validation Rule | F-006-RQ-001 → F-006-RQ-002 |
|------------------|------------------------------|
| Business Rules | Default threshold (~1KB) applies; small payloads bypass compression |
| Data Validation | None |
| Security Requirements | BREACH mitigation: payloads not influenced by user input remain safe |
| Compliance Requirements | None |

### 2.2.7 F-007 Requirements: Body Parsing

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-007-RQ-001 | `express.json()` parses `application/json` request bodies | Must-Have | Low |
| F-007-RQ-002 | `express.urlencoded({ extended: true })` parses form-encoded bodies | Must-Have | Low |
| F-007-RQ-003 | Body parsers occupy positions 4 and 5 in the middleware pipeline | Must-Have | Low |

| Specification | F-007-RQ-001 → F-007-RQ-003 |
|---------------|------------------------------|
| Input Parameters | HTTP request body |
| Output/Response | Parsed body available as `req.body` (object) |
| Performance Criteria | Parses payloads up to Express defaults (100KB JSON) |
| Data Requirements | Valid JSON or URL-encoded payloads |

| Validation Rule | F-007-RQ-001 → F-007-RQ-003 |
|------------------|------------------------------|
| Business Rules | `extended: true` required for nested object parsing in form data |
| Data Validation | Malformed bodies generate parsing errors caught by F-013 |
| Security Requirements | Default payload limits prevent unbounded memory growth |
| Compliance Requirements | None |

### 2.2.8 F-008 Requirements: HTTP Request Logging

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-008-RQ-001 | Morgan format is `combined` when `NODE_ENV=production`, else `dev` | Must-Have | Low |
| F-008-RQ-002 | Morgan output is piped to Winston's `http` log level via stream interface | Must-Have | Medium |
| F-008-RQ-003 | Optional `skipHealthChecks` flag filters URLs starting with `/health` | Should-Have | Low |
| F-008-RQ-004 | Request logger occupies position 6 in middleware pipeline | Must-Have | Low |

| Specification | F-008-RQ-001 → F-008-RQ-004 |
|---------------|------------------------------|
| Input Parameters | Optional configuration object `{skipHealthChecks: boolean}` |
| Output/Response | One log entry per HTTP request at the `http` log level |
| Performance Criteria | Negligible overhead per request |
| Data Requirements | Access to F-015 logger and its `stream.write` interface |

| Validation Rule | F-008-RQ-001 → F-008-RQ-004 |
|------------------|------------------------------|
| Business Rules | Production format MUST be Apache combined for log aggregation compatibility |
| Data Validation | None |
| Security Requirements | Logs must not include sensitive headers (Authorization, Cookie) in plaintext beyond Morgan defaults |
| Compliance Requirements | None |

### 2.2.9 F-009 Requirements: Modular Routing System

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-009-RQ-001 | `src/routes/index.js` aggregates `health` and `api` routers | Must-Have | Low |
| F-009-RQ-002 | Health routes are mounted under `/health` BEFORE API routes at `/` | Must-Have | Low |
| F-009-RQ-003 | Aggregator is mounted at the root path `/` from `src/app.js` | Must-Have | Low |
| F-009-RQ-004 | Each router module uses `express.Router()` | Must-Have | Low |

| Specification | F-009-RQ-001 → F-009-RQ-004 |
|---------------|------------------------------|
| Input Parameters | None (modules import dependencies internally) |
| Output/Response | Express `Router` instances configured with route handlers |
| Performance Criteria | Routing decisions complete in O(routes) per request |
| Data Requirements | None |

| Validation Rule | F-009-RQ-001 → F-009-RQ-004 |
|------------------|------------------------------|
| Business Rules | Health route precedence ensures probes succeed even if root route changes |
| Data Validation | None |
| Security Requirements | None |
| Compliance Requirements | None |

### 2.2.10 F-010 Requirements: Hello World API Endpoint

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-010-RQ-001 | `GET /` returns the literal string `Hello, World!\n` | Must-Have | Low |
| F-010-RQ-002 | Response status MUST be 200 | Must-Have | Low |
| F-010-RQ-003 | Response `Content-Type` MUST be `text/plain` | Must-Have | Low |
| F-010-RQ-004 | Handler MUST be synchronous, stateless, and side-effect-free | Must-Have | Low |

| Specification | F-010-RQ-001 → F-010-RQ-004 |
|---------------|------------------------------|
| Input Parameters | None (no path parameters, query strings, or body) |
| Output/Response | HTTP 200 with `text/plain` body `Hello, World!\n` |
| Performance Criteria | Sub-millisecond handler execution time |
| Data Requirements | None |

| Validation Rule | F-010-RQ-001 → F-010-RQ-004 |
|------------------|------------------------------|
| Business Rules | Backward compatibility with original `server.js` is MANDATORY per Tech Spec Section 0.7 |
| Data Validation | Response body matches the original byte-for-byte |
| Security Requirements | No user-supplied data is processed |
| Compliance Requirements | Validated by integration testing per `blitzy/documentation/Project Guide.md` line 63 |

### 2.2.11 F-011 Requirements: Health Check Endpoints

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-011-RQ-001 | `GET /health` returns `{status: "ok", timestamp: <ISO8601>}` with HTTP 200 | Must-Have | Low |
| F-011-RQ-002 | `GET /health/ready` returns `{status: "ready", timestamp: <ISO8601>}` with HTTP 200 | Must-Have | Low |
| F-011-RQ-003 | Both endpoints respond synchronously without performing dependency checks | Must-Have | Low |
| F-011-RQ-004 | Endpoints serialize timestamps in ISO 8601 format | Must-Have | Low |

| Specification | F-011-RQ-001 → F-011-RQ-004 |
|---------------|------------------------------|
| Input Parameters | None |
| Output/Response | JSON object with `status` and `timestamp` fields |
| Performance Criteria | Sub-millisecond handler execution to support high-frequency probing |
| Data Requirements | Access to system clock for timestamp generation |

| Validation Rule | F-011-RQ-001 → F-011-RQ-004 |
|------------------|------------------------------|
| Business Rules | Endpoints must remain lightweight to avoid cascading failures under load |
| Data Validation | Timestamp must be a valid ISO 8601 datetime string |
| Security Requirements | Endpoints expose only status and timestamp (no internal state disclosure) |
| Compliance Requirements | Compatible with Kubernetes liveness/readiness probe protocols |

### 2.2.12 F-012 Requirements: 404 Not Found Handler

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-012-RQ-001 | Catch-all middleware constructs `Error` with `statusCode = 404` | Must-Have | Low |
| F-012-RQ-002 | Error message includes the unmatched `req.originalUrl` | Must-Have | Low |
| F-012-RQ-003 | Error is forwarded to centralized error handler via `next(error)` | Must-Have | Low |
| F-012-RQ-004 | Handler is registered after all routes and before the error handler | Must-Have | Low |

| Specification | F-012-RQ-001 → F-012-RQ-004 |
|---------------|------------------------------|
| Input Parameters | Any unmatched request |
| Output/Response | Error object forwarded to F-013 for formatting |
| Performance Criteria | Negligible overhead |
| Data Requirements | None |

| Validation Rule | F-012-RQ-001 → F-012-RQ-004 |
|------------------|------------------------------|
| Business Rules | 404 responses MUST be JSON (not HTML) for API consistency |
| Data Validation | None |
| Security Requirements | Error message does not leak server internals beyond the unmatched URL |
| Compliance Requirements | Validated by `GET /nonexistent` returning 404 per Project Guide line 66 |

### 2.2.13 F-013 Requirements: Centralized Error Handling

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-013-RQ-001 | Four-argument middleware signature `(err, req, res, next)` is honored | Must-Have | Low |
| F-013-RQ-002 | Status code resolution: `err.statusCode \|\| err.status \|\| 500` | Must-Have | Low |
| F-013-RQ-003 | Production responses mask 5xx errors as `"Internal server error"` | Must-Have | Medium |
| F-013-RQ-004 | Non-production responses include `stack`, `statusCode`, optional `code`, `details` | Must-Have | Medium |
| F-013-RQ-005 | Errors are logged with method, originalUrl, IP, User-Agent, timestamp | Must-Have | Medium |
| F-013-RQ-006 | Error handler is registered LAST in the middleware pipeline | Must-Have | Low |

| Specification | F-013-RQ-001 → F-013-RQ-006 |
|---------------|------------------------------|
| Input Parameters | Error object propagated via `next(err)` |
| Output/Response | JSON error response shaped by `NODE_ENV` |
| Performance Criteria | No measurable latency impact on success path |
| Data Requirements | Access to F-015 logger |

| Validation Rule | F-013-RQ-001 → F-013-RQ-006 |
|------------------|------------------------------|
| Business Rules | Production responses MUST NOT expose stack traces or internal error codes |
| Data Validation | Status codes are normalized to valid HTTP codes (≥400, ≤599 for errors) |
| Security Requirements | Information disclosure prevention in production is MANDATORY |
| Compliance Requirements | Compatible with Express's documented error-middleware contract |

### 2.2.14 F-014 Requirements: Environment Configuration & Validation

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-014-RQ-001 | `.env` file is loaded via `dotenv.config()` at config-module load | Must-Have | Low |
| F-014-RQ-002 | `PORT` validated as integer in range 0–65535 | Must-Have | Low |
| F-014-RQ-003 | `NODE_ENV` validated against pattern `/^[a-zA-Z0-9_-]+$/` | Must-Have | Low |
| F-014-RQ-004 | `LOG_LEVEL` validated against Winston levels; falls back to `info` with warning | Must-Have | Low |
| F-014-RQ-005 | Config object is frozen via `Object.freeze` after validation | Must-Have | Low |
| F-014-RQ-006 | Production warnings emitted when `PORT` or `LOG_LEVEL` missing from environment | Should-Have | Low |
| F-014-RQ-007 | Config exposes `port`, `nodeEnv`, `logLevel`, `isProduction`, `isDevelopment` | Must-Have | Low |

| Specification | F-014-RQ-001 → F-014-RQ-007 |
|---------------|------------------------------|
| Input Parameters | `process.env` values (optionally populated from `.env`) |
| Output/Response | Frozen JavaScript object exported from `src/config/index.js` |
| Performance Criteria | Loaded once at module-load time |
| Data Requirements | Optional `.env` file at project root |

| Validation Rule | F-014-RQ-001 → F-014-RQ-007 |
|------------------|------------------------------|
| Business Rules | All variables are optional with documented defaults |
| Data Validation | Range check (PORT), regex (NODE_ENV), enum (LOG_LEVEL) |
| Security Requirements | Secrets MUST NOT be committed; `.env.example` provides safe defaults only |
| Compliance Requirements | Documented in Section 1.3.1 (Environment Variable Contract) |

### 2.2.15 F-015 Requirements: Structured Logging (Winston)

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-015-RQ-001 | Custom levels: `error: 0, warn: 1, info: 2, http: 3, debug: 4` | Must-Have | Low |
| F-015-RQ-002 | Console transport ALWAYS active; colorized in development, JSON in production | Must-Have | Medium |
| F-015-RQ-003 | Daily-rotate file transports active when `NODE_ENV=production` OR `LOG_TO_FILE=true` | Must-Have | Medium |
| F-015-RQ-004 | Combined log: 20MB max file size, 14-day retention, gzip archives | Must-Have | Medium |
| F-015-RQ-005 | Error log: 20MB max file size, 30-day retention, gzip archives | Must-Have | Medium |
| F-015-RQ-006 | `exitOnError: false` prevents process exit on handled exceptions | Must-Have | Low |
| F-015-RQ-007 | Exposes `logger.stream.write` interface for Morgan integration | Must-Have | Low |
| F-015-RQ-008 | Default level is `debug` in development, `info` in production | Must-Have | Low |
| F-015-RQ-009 | Rotate events logged; transport errors emit via `console.error` (no recursion) | Should-Have | Medium |

| Specification | F-015-RQ-001 → F-015-RQ-009 |
|---------------|------------------------------|
| Input Parameters | `NODE_ENV`, `LOG_LEVEL`, `LOG_TO_FILE` from environment |
| Output/Response | Console output (always); rotating files in `logs/` (production / opt-in) |
| Performance Criteria | Asynchronous transports; non-blocking under normal load |
| Data Requirements | Writable filesystem for `logs/` when file transports active |

| Validation Rule | F-015-RQ-001 → F-015-RQ-009 |
|------------------|------------------------------|
| Business Rules | Logger behavior must adapt to environment without code changes |
| Data Validation | Log level validated by F-014 |
| Security Requirements | Logs must not include user-supplied secrets verbatim |
| Compliance Requirements | Retention windows (14d combined, 30d error) align with operational policy |

### 2.2.16 F-016 Requirements: PM2 Process Management

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-016-RQ-001 | App name MUST be `hello-world` and `script` MUST be `server.js` | Must-Have | Low |
| F-016-RQ-002 | `exec_mode: 'cluster'` with `instances: 'max'` (one worker per CPU) | Must-Have | Low |
| F-016-RQ-003 | `autorestart: true` with `max_memory_restart: '1G'` | Must-Have | Low |
| F-016-RQ-004 | `min_uptime: '10s'`, `max_restarts: 10`, `restart_delay: 4000` ms | Must-Have | Medium |
| F-016-RQ-005 | `kill_timeout: 5000` ms, `listen_timeout: 8000` ms | Must-Have | Medium |
| F-016-RQ-006 | Log files: `logs/combined.log`, `logs/error.log`, `logs/out.log` | Must-Have | Low |
| F-016-RQ-007 | `merge_logs: true` consolidates cluster worker logs | Must-Have | Low |
| F-016-RQ-008 | Three environment blocks (`env`, `env_production`, `env_staging`) | Must-Have | Low |
| F-016-RQ-009 | `ignore_watch` includes `node_modules`, `logs`, `.git`, `*.log` | Should-Have | Low |
| F-016-RQ-010 | `source_map_support: true` enabled | Should-Have | Low |

| Specification | F-016-RQ-001 → F-016-RQ-010 |
|---------------|------------------------------|
| Input Parameters | `ecosystem.config.js` invoked by `pm2 start` |
| Output/Response | N cluster workers (N = CPU core count) |
| Performance Criteria | Workers utilize all CPU cores; restart loops bounded to 10 within `min_uptime` |
| Data Requirements | Writable `logs/` directory |

| Validation Rule | F-016-RQ-001 → F-016-RQ-010 |
|------------------|------------------------------|
| Business Rules | `kill_timeout` must be less than F-003 `SHUTDOWN_TIMEOUT` (5s < 30s) |
| Data Validation | Environment blocks supply valid values for F-014 validation |
| Security Requirements | Watch mode disabled in production to prevent unintended restarts |
| Compliance Requirements | PM2 ≥5.0.0 required per Project Guide dependency inventory |

### 2.2.17 F-017 Requirements: Development Tooling (nodemon)

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-017-RQ-001 | `nodemon@^3.1.7` declared in `devDependencies` | Must-Have | Low |
| F-017-RQ-002 | `npm run dev` invokes `nodemon server.js` | Must-Have | Low |
| F-017-RQ-003 | Automatic restart on changes to source files | Must-Have | Low |

| Specification | F-017-RQ-001 → F-017-RQ-003 |
|---------------|------------------------------|
| Input Parameters | None (uses default nodemon config) |
| Output/Response | Restarted Node.js process on file change |
| Performance Criteria | Restart within seconds of file save |
| Data Requirements | None |

| Validation Rule | F-017-RQ-001 → F-017-RQ-003 |
|------------------|------------------------------|
| Business Rules | nodemon MUST NOT be installed in production environments |
| Data Validation | None |
| Security Requirements | None (dev-only tooling) |
| Compliance Requirements | None |

### 2.2.18 F-018 Requirements: npm Scripts

| Requirement ID | Description | Priority | Complexity |
|----------------|-------------|----------|------------|
| F-018-RQ-001 | `start` script runs `node server.js` | Must-Have | Low |
| F-018-RQ-002 | `dev` script runs `nodemon server.js` | Must-Have | Low |
| F-018-RQ-003 | `pm2:start`, `pm2:stop`, `pm2:restart` operate on `ecosystem.config.js` | Must-Have | Low |
| F-018-RQ-004 | `pm2:logs` invokes `pm2 logs` | Must-Have | Low |
| F-018-RQ-005 | `test` placeholder exits with error code 1 to enforce out-of-scope status | Could-Have | Low |

| Specification | F-018-RQ-001 → F-018-RQ-005 |
|---------------|------------------------------|
| Input Parameters | npm invocation (`npm run <script>`) |
| Output/Response | Script execution; exit codes propagate |
| Performance Criteria | N/A |
| Data Requirements | None |

| Validation Rule | F-018-RQ-001 → F-018-RQ-005 |
|------------------|------------------------------|
| Business Rules | Test script intentionally fails until test infrastructure is in scope |
| Data Validation | None |
| Security Requirements | None |
| Compliance Requirements | None |

---

## 2.3 FEATURE RELATIONSHIPS

This subsection documents the dependency structure, integration points, and shared components observable in the codebase. Only relationships evidenced in source files or the technical specification are included.

### 2.3.1 Feature Dependency Map

The feature dependencies derive from the `require` graph in the codebase. The diagram below traces consumer → producer relationships.

```mermaid
flowchart TB
    subgraph BootstrapTier["Bootstrap Tier"]
        F002[F-002<br/>Server Bootstrap]
        F003[F-003<br/>Graceful Shutdown]
        F016[F-016<br/>PM2 Process Mgmt]
        F017[F-017<br/>nodemon]
        F018[F-018<br/>npm Scripts]
    end

    subgraph ApplicationTier["Application Tier"]
        F001[F-001<br/>Express Framework]
        F009[F-009<br/>Modular Routing]
        F010[F-010<br/>Hello World GET /]
        F011[F-011<br/>Health Endpoints]
    end

    subgraph MiddlewareTier["Middleware Tier"]
        F004[F-004<br/>Helmet]
        F005[F-005<br/>CORS]
        F006[F-006<br/>Compression]
        F007[F-007<br/>Body Parsing]
        F008[F-008<br/>Morgan + Winston]
        F012[F-012<br/>404 Handler]
        F013[F-013<br/>Error Handler]
    end

    subgraph SupportTier["Support Tier"]
        F014[F-014<br/>Config + dotenv]
        F015[F-015<br/>Winston Logger]
    end

    F002 --> F001
    F002 --> F014
    F002 --> F015
    F003 --> F002
    F003 --> F015
    F016 --> F002
    F016 --> F014
    F017 --> F002
    F018 --> F002
    F018 --> F016
    F018 --> F017

    F001 --> F004
    F001 --> F005
    F001 --> F006
    F001 --> F007
    F001 --> F008
    F001 --> F009
    F001 --> F012
    F001 --> F013

    F009 --> F010
    F009 --> F011

    F008 --> F015
    F013 --> F015
    F015 --> F014
```

### 2.3.2 Integration Points

The following integration points are observed between features and external systems, drawn from Section 1.2.1 (Integration with Existing Enterprise Landscape):

| Integration Point | Producer Feature | Consumer | Evidence |
|-------------------|------------------|----------|----------|
| Liveness Probe | F-011 (`GET /health`) | Load balancers / orchestrators | `src/routes/health.routes.js` |
| Readiness Probe | F-011 (`GET /health/ready`) | Kubernetes-style orchestrators | `src/routes/health.routes.js` |
| Process Management | F-016 (PM2 cluster) | Operations tooling | `ecosystem.config.js` |
| Log Aggregation | F-015 (Winston file transports) | Future ELK/CloudWatch pipeline | `src/utils/logger.js` |
| Environment Config | F-014 (dotenv) | Configuration management tooling | `src/config/index.js` |
| Signal-Based Lifecycle | F-003 (SIGTERM/SIGINT) | PM2, Docker, Kubernetes | `server.js` |

### 2.3.3 Shared Components

Several modules are shared across multiple features and serve as integration hubs:

| Shared Component | Consumed By | Role |
|------------------|-------------|------|
| `src/utils/logger.js` (F-015) | F-002, F-003, F-008, F-013 | Singleton Winston logger used by bootstrap, shutdown, request logger, and error handler |
| `src/config/index.js` (F-014) | F-002, F-015, F-016 | Frozen configuration object consumed by bootstrap, logger, and indirectly via env blocks |
| `src/middleware/index.js` | `src/app.js` | Barrel export aggregating errorHandler and requestLogger |
| `src/routes/index.js` | `src/app.js` | Route aggregator mounting health (F-011) and API (F-010) routers |
| `server.js` | F-016 (PM2 script), F-018 (npm scripts) | Single entry point for all execution modes |

### 2.3.4 Common Services

Common cross-cutting services exposed across feature boundaries:

| Service | Provider | Consumers |
|---------|----------|-----------|
| Structured logging (`info`, `warn`, `error`, `http`, `debug`) | F-015 | F-002, F-003, F-008, F-013 |
| Validated configuration object (`port`, `nodeEnv`, `logLevel`) | F-014 | F-002, F-015 |
| Stream interface for Morgan (`logger.stream.write`) | F-015 | F-008 |
| `next(error)` error propagation | F-001 (Express) | F-012 → F-013 |

### 2.3.5 Middleware Pipeline Ordering Constraint

A critical cross-feature relationship is the deterministic ordering of the middleware pipeline registered in `src/app.js`. The order is mandatory per Tech Spec Section 0.8 and observed in Section 1.2.2.

```mermaid
flowchart LR
    REQ([Incoming Request]) --> M1[1. Helmet<br/>F-004]
    M1 --> M2[2. CORS<br/>F-005]
    M2 --> M3[3. Compression<br/>F-006]
    M3 --> M4[4. JSON Body Parser<br/>F-007]
    M4 --> M5[5. URL-Encoded Parser<br/>F-007]
    M5 --> M6[6. Morgan Logger<br/>F-008]
    M6 --> M7[Routes<br/>F-009, F-010, F-011]
    M7 --> M8[7. 404 Handler<br/>F-012]
    M7 --> RES([Response])
    M8 --> M9[8. Error Handler<br/>F-013]
    M9 --> RES
```

---

## 2.4 IMPLEMENTATION CONSIDERATIONS

This subsection captures technical constraints, performance expectations, scalability characteristics, security implications, and maintenance considerations across the feature catalog.

### 2.4.1 Technical Constraints

| Constraint | Applies To | Source |
|------------|------------|--------|
| Node.js ≥18.0.0 required | All features | `package.json` `engines` |
| CommonJS module system only (no ES Modules) | All source files | Tech Spec Section 0.8 |
| Express 4.x semantics (no 5.x migration) | F-001 through F-013 | `package.json`; Tech Spec Section 0.7 |
| Mandatory middleware ordering | F-004, F-005, F-006, F-007, F-008, F-012, F-013 | Tech Spec Section 0.8; `src/app.js` |
| Backward compatibility with `GET /` | F-010 | Tech Spec Sections 0.1 and 0.7 |
| Single-host deployment footprint | F-016 | Section 1.3.1 (Implementation Boundaries) |
| Test infrastructure out of scope | F-018 (`test` script) | Tech Spec Section 0.6 |

### 2.4.2 Performance Requirements

| Feature | Performance Expectation |
|---------|--------------------------|
| F-004 / F-005 / F-006 / F-007 | Negligible per-request overhead from each middleware |
| F-006 (Compression) | ~70-80% size reduction for text payloads above default threshold |
| F-010 (Hello World) | Sub-millisecond synchronous handler execution |
| F-011 (Health Endpoints) | Sub-millisecond synchronous handler execution to support high-frequency probing |
| F-003 (Graceful Shutdown) | Complete within 30 seconds (`SHUTDOWN_TIMEOUT`); forced exit thereafter |
| F-015 (Winston) | Asynchronous transports; non-blocking under normal load |
| F-016 (PM2) | Each worker tracks <1GB memory; auto-restart on threshold |

### 2.4.3 Scalability Considerations

| Dimension | Strategy | Feature |
|-----------|----------|---------|
| Horizontal CPU scaling | PM2 cluster mode with `instances: 'max'` (one worker per CPU core) | F-016 |
| Memory bound per worker | `max_memory_restart: '1G'` triggers restart at 1GB | F-016 |
| Log file growth | Daily rotation with 14d (combined) / 30d (error) retention and gzip archives | F-015 |
| Stateless application | All handlers are stateless; no session storage; no in-memory state | F-010, F-011 |
| Multi-host clustering | Out of scope for current phase (single host only) | Section 1.3.1 |

### 2.4.4 Security Implications

| Concern | Mitigation | Feature |
|---------|-----------|---------|
| XSS, clickjacking, MIME-sniffing | Helmet default headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options) | F-004 |
| Cross-origin attacks | CORS middleware with planned production allowlist | F-005 |
| Information disclosure in errors | Production responses mask 5xx details and omit stack traces | F-013 |
| Body payload abuse | Express default body size limits (~100KB JSON) | F-007 |
| Secrets exposure | `.env` excluded via `.gitignore`; `.env.example` template provided | F-014 |
| Unbounded restart loops | `max_restarts: 10` within `min_uptime: '10s'` window | F-016 |
| Privileged port binding | `EACCES` error path produces actionable diagnostic | F-002 |
| Process integrity on uncaught errors | `uncaughtException` and `unhandledRejection` trigger graceful shutdown | F-003 |

### 2.4.5 Maintenance Requirements

| Maintenance Activity | Cadence | Feature |
|----------------------|---------|---------|
| npm audit review | Per-release | All dependencies (F-001, F-004 through F-008, F-014, F-015, F-016) |
| Log retention enforcement | Continuous (automatic via winston-daily-rotate-file) | F-015 |
| CORS allowlist update | Per environment / deployment | F-005 |
| Production environment provisioning | One-time (remaining task — 1.0h) | F-014, F-016 |
| PM2 global installation | One-time per host (remaining task — 0.5h) | F-016 |
| Log aggregation pipeline setup | One-time (remaining task — 1.5h) | F-015 |
| Load testing characterization | One-time (remaining task — 1.5h) | All features |
| Security audit of Helmet/CORS defaults | One-time (remaining task — 1.0h) | F-004, F-005 |

### 2.4.6 Outstanding Remaining Work

Six tasks (6.0 hours total) remain to bring the migration from 85% to 100% per `blitzy/documentation/Project Guide.md`:

| # | Task | Hours | Priority | Related Feature |
|---|------|-------|----------|------------------|
| 1 | Production Environment Configuration | 1.0 | High | F-014, F-016 |
| 2 | PM2 Global Installation | 0.5 | High | F-016 |
| 3 | CORS Configuration Review (replace wildcard) | 0.5 | Medium | F-005 |
| 4 | Log Aggregation Setup (CloudWatch / ELK) | 1.5 | Medium | F-015 |
| 5 | Load Testing | 1.5 | Medium | All |
| 6 | Security Audit | 1.0 | Low | F-004, F-005 |

---

## 2.5 TRACEABILITY MATRIX

The traceability matrix maps each feature to its source artifacts, validation results, and primary business value (per Section 1.1.4).

### 2.5.1 Feature-to-Artifact Traceability

| Feature | Primary Source Files | Configuration Artifacts |
|---------|----------------------|--------------------------|
| F-001 | `src/app.js` | `package.json` |
| F-002 | `server.js` | `.env.example`, `package.json` (`start`) |
| F-003 | `server.js` (gracefulShutdown) | — |
| F-004 | `src/app.js` (`helmet()`) | `package.json` |
| F-005 | `src/app.js` (`cors()`) | `package.json` |
| F-006 | `src/app.js` (`compression()`) | `package.json` |
| F-007 | `src/app.js` (`express.json/urlencoded`) | — |
| F-008 | `src/middleware/requestLogger.js`, `src/app.js` | `package.json` |
| F-009 | `src/routes/index.js` | — |
| F-010 | `src/routes/api.routes.js` | — |
| F-011 | `src/routes/health.routes.js` | — |
| F-012 | `src/app.js` (404 handler) | — |
| F-013 | `src/middleware/errorHandler.js` | — |
| F-014 | `src/config/index.js` | `.env.example` |
| F-015 | `src/utils/logger.js`, `src/config/logger.config.js` | `package.json` |
| F-016 | `ecosystem.config.js` | `package.json` (`pm2:*`) |
| F-017 | — | `package.json` (devDeps, `dev`) |
| F-018 | — | `package.json` (`scripts`) |

### 2.5.2 Feature-to-Validation Traceability

| Feature | Validation Method | Status |
|---------|-------------------|--------|
| F-001 | Syntax compilation across 12 files | ✅ 12/12 pass |
| F-002 | Server starts and binds to PORT 3000 | ✅ Confirmed |
| F-003 | SIGTERM/SIGINT trigger graceful shutdown | ✅ Confirmed (manual) |
| F-004 | `curl -I` verifies CSP, HSTS, X-Frame-Options | ✅ Confirmed |
| F-005 | Default CORS headers present | ✅ Confirmed (production hardening pending) |
| F-006 | gzip applied to responses honoring Accept-Encoding | ✅ Confirmed |
| F-007 | Body parsers registered in pipeline | ✅ Confirmed |
| F-008 | HTTP requests logged at `http` level via Winston | ✅ Confirmed |
| F-009 | Routes resolve in expected order | ✅ Confirmed |
| F-010 | `GET /` returns `Hello, World!` | ✅ Project Guide line 63 |
| F-011 | `GET /health` and `/health/ready` respond correctly | ✅ Project Guide lines 64-65 |
| F-012 | `GET /nonexistent` returns 404 | ✅ Project Guide line 66 |
| F-013 | Errors handled through centralized middleware | ✅ Confirmed |
| F-014 | Environment loaded with validation; warnings emitted | ✅ Confirmed |
| F-015 | Winston transports active; rotation operational | ✅ Confirmed |
| F-016 | PM2 ecosystem config loads (pending global install) | 🟡 Pending |
| F-017 | `npm run dev` triggers auto-restart | ✅ Confirmed |
| F-018 | All npm scripts execute successfully | ✅ Confirmed |

### 2.5.3 Feature-to-Business-Value Traceability

The four business-value dimensions defined in Section 1.1.4 (Production Readiness, Maintainability, Operational Excellence, Reference Architecture) map to the feature catalog as follows:

| Business Value Dimension | Contributing Features |
|--------------------------|------------------------|
| Production Readiness | F-004, F-005, F-013, F-014, F-015, F-016 |
| Maintainability | F-001, F-007, F-009, F-014 |
| Operational Excellence | F-002, F-003, F-008, F-011, F-015, F-016 |
| Reference Architecture | F-001, F-009, F-013, F-014, F-015, F-016 |

### 2.5.4 Feature-to-Tech-Spec-Constraint Traceability

| Tech Spec Section | Constraint | Enforced By |
|-------------------|-----------|-------------|
| 0.1 / 0.7 | Backward compatibility with `GET /` | F-010 |
| 0.6 | Database, Auth, Testing out of scope | Absence of features; F-018 test placeholder |
| 0.7 | Node.js ≥18.0.0; CommonJS only | F-001 (`package.json` engines) |
| 0.8 | Helmet first; Error handler last | F-004, F-013 |
| 0.8 | CORS not wildcard in production | F-005 (remaining-work hardening) |
| 0.8 | Mandatory middleware ordering | F-004 → F-005 → F-006 → F-007 → F-008 → F-009 → F-012 → F-013 |

---

## 2.6 REFERENCES

### 2.6.1 Files Examined

- `package.json` — Production and development dependency versions (express, helmet, cors, compression, morgan, dotenv, winston, winston-daily-rotate-file, nodemon), npm scripts, and `engines` declaration
- `server.js` — HTTP server bootstrap, graceful shutdown (`SIGTERM`, `SIGINT`, `uncaughtException`, `unhandledRejection`), 30-second shutdown timeout, port-binding error handlers
- `src/app.js` — Express application factory with mandatory eight-step middleware pipeline (helmet → cors → compression → JSON → URL-encoded → morgan → routes → 404 → errorHandler)
- `ecosystem.config.js` — PM2 cluster-mode configuration including restart policies (10 restarts, 4-second delay, 5-second kill timeout, 8-second listen timeout), 1GB memory limit, log paths, and three environment blocks
- `src/routes/index.js` — Route aggregator mounting `/health` (precedence) and `/` (catch-all)
- `src/routes/api.routes.js` — `GET /` handler returning `Hello, World!\n` with `text/plain` content type
- `src/routes/health.routes.js` — `GET /health` and `GET /health/ready` returning JSON status with ISO 8601 timestamps
- `src/middleware/errorHandler.js` — Four-argument centralized error middleware with environment-aware response formatting and structured request-context logging
- `src/middleware/requestLogger.js` — Morgan factory with environment-aware format selection and optional `skipHealthChecks` filter
- `src/middleware/index.js` — Barrel export for errorHandler and requestLogger
- `src/config/index.js` — dotenv loading, validation (PORT range, NODE_ENV pattern, LOG_LEVEL enum), and frozen configuration object
- `src/config/logger.config.js` — Centralized Winston configuration (levels, colors, formats, file rotation settings)
- `src/utils/logger.js` — Winston singleton with console transport (always active) and two daily-rotate file transports (combined 14d retention, error 30d retention), Morgan stream interface
- `.env.example` — Environment variable template (`PORT`, `NODE_ENV`, `LOG_LEVEL`)
- `README.md` — Project overview, prerequisites, npm script catalog, endpoint catalog, environment variable table, deployment instructions

### 2.6.2 Documentation Examined

- `blitzy/documentation/Project Guide.md` — 85% completion status (33 of 39 hours), validation results table, hours breakdown by component, dependency inventory, six remaining tasks (6.0 hours)
- `blitzy/documentation/Technical Specifications.md` — Authoritative project intent (Section 0.1), file transformation map (0.3), dependency inventory (0.4), implementation design (0.5), explicit scope boundaries (0.6), execution parameters (0.7), task rules including mandatory middleware ordering (0.8)

### 2.6.3 Folders Explored

- `/` (repository root) — Top-level inventory of `server.js`, `package.json`, `ecosystem.config.js`, `.env.example`, `README.md`, `blitzy/`, and `src/`
- `/src` — Application source root containing `app.js` and modular subdirectories
- `/src/routes` — Express router modules (`index.js`, `api.routes.js`, `health.routes.js`)
- `/src/middleware` — Error handler, request logger, and barrel export
- `/src/config` — Configuration loader and Winston configuration module
- `/src/utils` — Winston logger singleton
- `/blitzy/documentation` — Project Guide and Technical Specifications

### 2.6.4 Cross-Referenced Technical Specification Sections

- Section 1.1 (Executive Summary) — Project Overview, Core Business Problem, Stakeholders, Business Impact
- Section 1.2 (System Overview) — Project Context, High-Level Description, Primary System Capabilities, Major System Components, Mandatory Middleware Ordering, Success Criteria
- Section 1.3 (Scope) — In-Scope Elements, Implementation Boundaries, Environment Variable Contract, Out-of-Scope Elements
- Section 1.4 (References) — Files Examined, Folders Explored

# 3. Technology Stack

The technology stack for the `hello_world` project is intentionally minimal yet production-grade, reflecting the migration's purpose: transforming a 5-line native Node.js HTTP server into an enterprise-ready Express.js reference architecture. Every technology choice documented in this section is evidenced in the repository's `package.json`, `package-lock.json`, source files, or operational artifacts.

> **Important Scope Note**: The organization's default technology stack — AWS, Docker, Terraform, GitHub Actions, MongoDB, Auth0, Langchain, React, TailwindCSS, etc. — is **not applicable** to this system. Per Section 1.3.2, this project explicitly excludes database connections, authentication providers, cloud services, containerization, Infrastructure as Code, CI/CD pipelines, AI frameworks, and frontend UI technologies. The system is a self-contained, stateless HTTP service. Each subsection below documents only the technologies that are actually adopted by the codebase.

## 3.1 PROGRAMMING LANGUAGES

### 3.1.1 Language Selection Overview

The system uses a single programming language across all twelve source files in the codebase, ensuring consistent tooling, mental model, and dependency management.

| Platform / Component | Language | Runtime | Module System |
|----------------------|----------|---------|----------------|
| Server-side application (all components) | JavaScript | Node.js ≥18.0.0 | CommonJS |

### 3.1.2 JavaScript on Node.js

#### 3.1.2.1 Runtime Specification

The application targets **Node.js version ≥18.0.0** as declared in the `engines` field of `package.json`. This minimum version was selected to ensure compatibility with the modern Express.js 4.x middleware ecosystem and the security primitives required by Helmet 8.x. The migration was functionally validated on Node.js v20.19.5 with npm 10.8.2 per the validation activities documented in `blitzy/documentation/Project Guide.md`.

#### 3.1.2.2 Language Selection Justification

JavaScript on Node.js was selected on the basis of the following criteria explicitly captured in `blitzy/documentation/Technical Specifications.md` Section 0.4:

- **Ecosystem maturity**: The Express.js framework is supported by the most extensive HTTP middleware ecosystem in the JavaScript world, providing battle-tested options for security headers, CORS, compression, body parsing, and logging.
- **Operational simplicity**: A single-language runtime simplifies deployment, debugging, monitoring, and developer onboarding compared to polyglot stacks.
- **Backward compatibility**: The original 5-line `server.js` was already written in JavaScript using Node.js's built-in `http` module; the migration preserves that language choice to ensure the `GET /` endpoint continues to return the literal string `Hello, World!\n` without behavioral regression (per F-010 in Section 2.1.11).

### 3.1.3 Module System Constraint

The codebase exclusively uses the **CommonJS** module system (`require()` / `module.exports`), as mandated by the binding constraint in `blitzy/documentation/Technical Specifications.md` Section 0.8:

> "Use CommonJS module syntax (`require`/`module.exports`) throughout. Do not mix CommonJS and ES Modules in the same project."

Every source file begins with the `'use strict';` directive, and all imports use the CommonJS `require()` function. The `package.json` deliberately omits the `"type": "module"` field, ensuring `.js` files are interpreted as CommonJS by the Node.js runtime.

### 3.1.4 Explicit Language Exclusions

Per Section 1.3.2 and Section 0.6 of `blitzy/documentation/Technical Specifications.md`, the following language-related technologies are explicitly **out of scope** for this phase:

| Excluded Technology | Rationale |
|---------------------|-----------|
| TypeScript | Type-safety conversion deferred to future phase |
| ES Modules (ESM) | Constraint to preserve consistency with existing CommonJS code |
| Transpilation (Babel) | Native Node.js 18+ runtime supports required ECMAScript features without transpilation |
| Polyglot runtimes (Deno, Bun) | Production validation done exclusively on the Node.js runtime |

## 3.2 FRAMEWORKS & LIBRARIES

### 3.2.1 Core Application Framework

#### 3.2.1.1 Express.js

| Attribute | Value |
|-----------|-------|
| Package | `express` |
| Declared Version (`package.json`) | `^4.21.0` |
| Resolved Version (`package-lock.json`) | `4.22.1` |
| Major Version Line | 4.x |
| Role | HTTP application framework |
| Pattern | Application Factory (`src/app.js`) |
| Feature Identifier | F-001 (Critical priority) |

Express.js 4.x is the foundational HTTP application framework, supporting all routing, middleware composition, and request/response handling. The framework is integrated via the **Application Factory pattern** in `src/app.js`, which constructs and returns a fully composed Express app instance without binding to a port. This pattern is specifically chosen to enable testability and to separate composition from server bootstrap, which is then performed in `server.js`.

#### 3.2.1.2 Framework Selection Justification

The selection criteria for Express.js 4.x, documented in Tech Spec Section 0.4 and Section 0.7, include:

- **Maturity and stability**: Express 4.x has the most extensive middleware ecosystem of any Node.js HTTP framework.
- **Middleware compatibility**: All selected middleware libraries (Helmet 8.x, CORS 2.x, Compression 1.x, Morgan 1.x) are validated for Express 4.x compatibility.
- **Version pinning**: Express 4.x was chosen explicitly over Express 5.x to preserve broad middleware ecosystem compatibility. A future upgrade path to Express 5.x is available if modern features are explicitly requested.
- **Built-in body parsers**: Express 4.16+ ships with `express.json()` and `express.urlencoded()` body parsers, eliminating the historical `body-parser` external dependency (F-007).

### 3.2.2 Security & Performance Middleware

These libraries form the security and performance layer of the request processing pipeline. Their position in the middleware chain is **mandatory** per Tech Spec Section 0.8 and `src/app.js`.

| Package | Declared Version | Resolved Version | Pipeline Position | Feature ID | Role |
|---------|------------------|------------------|-------------------|------------|------|
| `helmet` | `^8.0.0` | `8.1.0` | 1st | F-004 | HTTP security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy) |
| `cors` | `^2.8.5` | `2.8.5` | 2nd | F-005 | Cross-Origin Resource Sharing |
| `compression` | `^1.7.5` | `1.8.1` | 3rd | F-006 | gzip/deflate response compression |

#### 3.2.2.1 Helmet (Security Headers)

Helmet 8.x is registered first in the middleware pipeline at `src/app.js` line 49 (`app.use(helmet())`). It applies Helmet's secure-default suite of HTTP headers, providing defense-in-depth against cross-site scripting (XSS), clickjacking, MIME-sniffing, and downgrade attacks. The first-position registration ensures security headers are present on every response, including error responses produced by downstream handlers.

#### 3.2.2.2 CORS

The CORS 2.8.5 middleware is registered at position 2 (`src/app.js` line 56) using default configuration. The current default configuration permits all origins and is suitable for development; per the outstanding work documented in Section 2.4.6 and `blitzy/documentation/Project Guide.md`, the CORS allowlist must be hardened with explicit production origins before production deployment (0.5-hour remaining task).

#### 3.2.2.3 Compression

The Compression 1.x middleware is registered at position 3 (`src/app.js` line 62) using default settings. It transparently applies gzip/deflate compression to text-based response bodies above the default threshold (~1KB) based on the `Accept-Encoding` request header. Section 2.4.2 indicates an expected ~70-80% size reduction for text payloads.

### 3.2.3 Observability Libraries

These libraries provide the structured logging and HTTP request telemetry stack. Their integration is bidirectional: Morgan emits HTTP request data into Winston via the `logger.stream.write` interface exposed by `src/utils/logger.js`.

| Package | Declared Version | Resolved Version | Feature ID | Role |
|---------|------------------|------------------|------------|------|
| `winston` | `^3.17.0` | `3.19.0` | F-015 | Structured multi-transport logger (singleton) |
| `winston-daily-rotate-file` | `^5.0.0` | `5.0.0` | F-015 | Daily log file rotation with retention and gzip compression |
| `morgan` | `^1.10.0` | `1.10.1` | F-008 | HTTP request logger (piped to Winston `http` level) |

#### 3.2.3.1 Winston (Application Logger)

Winston 3.x is the canonical application logger, instantiated as a **singleton** in `src/utils/logger.js` and configured via `src/config/logger.config.js`. The logger exposes custom log levels tailored to the application's needs:

```
error: 0
warn:  1
info:  2
http:  3   // Custom level for Morgan integration
debug: 4
```

The logger is consumed by F-002 (bootstrap), F-003 (graceful shutdown), F-008 (request logging), and F-013 (error handler) — making it the central observability hub of the application. The `exitOnError: false` configuration prevents process termination on handled exceptions, while transport errors are routed through `console.error` to avoid recursive logger feedback loops.

#### 3.2.3.2 winston-daily-rotate-file

Provides automatic daily rotation of log files based on a `YYYY-MM-DD` date pattern. File transports are activated only in production (`NODE_ENV=production`) or when explicit opt-in is requested via `LOG_TO_FILE=true`. Retention policies are differentiated by severity to balance disk usage against forensic depth (see Section 3.5.3).

#### 3.2.3.3 Morgan (HTTP Request Logger)

Morgan 1.x is registered at position 6 in the middleware pipeline. The factory in `src/middleware/requestLogger.js` selects the log format based on environment — `combined` (Apache standard) in production and `dev` (concise, colorized) in non-production environments. The factory also accepts a `skipHealthChecks` option that filters URLs starting with `/health` to reduce log volume from frequent orchestrator probes. Output is bridged to Winston's `http` level through the `logger.stream.write` interface.

### 3.2.4 Configuration Library

| Package | Declared Version | Resolved Version | Feature ID | Role |
|---------|------------------|------------------|------------|------|
| `dotenv` | `^16.4.5` | `16.6.1` | F-014 | `.env` file loader for environment variables |

dotenv is the industry-standard mechanism for hydrating `process.env` from `.env` files at application startup. Per Tech Spec Section 0.8, `require('dotenv').config()` must execute at the very start of the application entry point (`server.js` line 29) — **before any other module is loaded** — to ensure all subsequent modules observe the populated environment. The `src/config/index.js` module then reads, validates, and freezes the configuration into an immutable object exposing `port`, `nodeEnv`, `logLevel`, `isProduction`, and `isDevelopment` fields.

### 3.2.5 Development Tooling Libraries

| Package | Declared Version | Resolved Version | Feature ID | Role |
|---------|------------------|------------------|------------|------|
| `nodemon` | `^3.1.7` | `3.1.11` | F-017 | Auto-restart server on file changes during development |

nodemon is a `devDependencies` entry only — it is not installed in production environments where `NODE_ENV=production` triggers `npm install --production` semantics. It is invoked exclusively via `npm run dev` (`nodemon server.js`) to enable hot-reload during local development iteration.

### 3.2.6 Built-in Node.js Modules

The codebase uses several built-in Node.js modules that require no external dependency:

| Module | Used In | Purpose |
|--------|---------|---------|
| `http` | `server.js` (implicitly via Express; `http.Server` typing) | HTTP server primitives underpinning Express |
| `path` | `src/config/index.js`, `src/config/logger.config.js`, `src/utils/logger.js` | Cross-platform path resolution for `.env` and `logs/` |
| `process` | `server.js` (signal handlers) | Process signal handling for graceful shutdown |

### 3.2.7 Framework Compatibility Matrix

The compatibility relationships between libraries are explicitly captured in Tech Spec Section 0.7:

| Compatibility Requirement | Constraint |
|---------------------------|-----------|
| All middleware versions | Must be compatible with Express 4.x |
| `express` major version | Pinned at 4.x; upgrade to 5.x requires explicit user request |
| Node.js runtime | ≥18.0.0 for all selected library versions |
| Module system | Consistent CommonJS across all packages |

## 3.3 OPEN SOURCE DEPENDENCIES

### 3.3.1 Package Registry & Distribution

| Attribute | Value |
|-----------|-------|
| Package Registry | npm (npmjs.org) |
| Lockfile Format Version | 3 (`package-lock.json`) |
| Total Installed Packages (incl. transitive) | 141 |
| npm Audit Vulnerabilities at Validation | 0 |
| License | MIT |

All dependencies are sourced from the public npm registry. The application is self-contained and does not pull from private registries, mirror proxies, or alternative registries (e.g., GitHub Packages).

### 3.3.2 Production Dependency Inventory

The complete inventory of eight production dependencies declared in `package.json` is enumerated below. Each row maps to a feature identifier from Section 2.1.

| # | Package | Declared Range | Resolved | Direct Feature | License |
|---|---------|----------------|----------|----------------|---------|
| 1 | `express` | `^4.21.0` | `4.22.1` | F-001 | MIT |
| 2 | `helmet` | `^8.0.0` | `8.1.0` | F-004 | MIT |
| 3 | `cors` | `^2.8.5` | `2.8.5` | F-005 | MIT |
| 4 | `compression` | `^1.7.5` | `1.8.1` | F-006 | MIT |
| 5 | `morgan` | `^1.10.0` | `1.10.1` | F-008 | MIT |
| 6 | `winston` | `^3.17.0` | `3.19.0` | F-015 | MIT |
| 7 | `winston-daily-rotate-file` | `^5.0.0` | `5.0.0` | F-015 | MIT |
| 8 | `dotenv` | `^16.4.5` | `16.6.1` | F-014 | BSD-2-Clause |

### 3.3.3 Development Dependency Inventory

| # | Package | Declared Range | Resolved | Feature | License |
|---|---------|----------------|----------|---------|---------|
| 1 | `nodemon` | `^3.1.7` | `3.1.11` | F-017 | MIT |

### 3.3.4 Lockfile and Version Resolution

The `package-lock.json` file uses lockfile version 3 and records the resolved version, integrity hash, and dependency tree for every direct and transitive dependency (141 packages total). Tech Spec Section 0.7 establishes the binding constraint:

> "Do not modify or delete package-lock.json during development."

This constraint ensures reproducible builds across all environments and is essential for the zero-vulnerability guarantee validated by `npm audit` at the time of migration.

Notable transitive dependencies include:

- `@dabh/diagnostics` 2.0.8 — Winston internal diagnostics
- `@colors/colors` 1.6.0 — Winston terminal color support
- Standard Express transitive dependencies (e.g., `accepts`, `body-parser`, `cookie`, `debug`, `qs`, `send`, `serve-static`)

### 3.3.5 Package Manager Constraints

Tech Spec Section 0.7 enumerates the package manager constraints binding on this project:

| Constraint | Specification |
|-----------|--------------|
| Package manager | npm exclusively (yarn and pnpm not permitted) |
| Minimum npm version | ≥8.0.0 |
| Validated npm version | 10.8.2 |
| Lockfile integrity | `package-lock.json` must not be modified or deleted |
| Install command | `npm install` |

## 3.4 THIRD-PARTY SERVICES

### 3.4.1 Current State: No External Service Integrations

A foundational characteristic of this system is its **complete absence of third-party service integrations**. Per Section 1.3.2 of the Technical Specification and `blitzy/documentation/Project Guide.md`, the application is self-contained with no external service dependencies. This deliberate architectural choice simplifies the operational footprint and is reflected in the integration boundaries documented in Section 1.2.1.

### 3.4.2 Integration Contracts (Standardized, Not Vendor-Specific)

While the application has no vendor-specific service integrations, it exposes and consumes **standardized integration contracts** that allow it to participate in conventional enterprise operational tooling without coupling to any specific vendor:

| Integration Contract | Mechanism | Consumer | Source File |
|---------------------|-----------|----------|-------------|
| Liveness Probe | `GET /health` → `{status: "ok", timestamp: <ISO8601>}` | Load balancers, orchestrators | `src/routes/health.routes.js` |
| Readiness Probe | `GET /health/ready` → `{status: "ready", timestamp: <ISO8601>}` | Kubernetes-style orchestrators | `src/routes/health.routes.js` |
| Process Management | PM2 cluster mode via `ecosystem.config.js` | Operations tooling | `ecosystem.config.js` |
| Log Aggregation Sink | Winston transports writing to `logs/` directory | Future log aggregation pipeline | `src/utils/logger.js` |
| Environment Configuration | `.env` files loaded via dotenv | Configuration management tooling | `src/config/index.js` |
| Signal-Based Lifecycle | SIGTERM/SIGINT trigger graceful shutdown | PM2, Docker, Kubernetes, init systems | `server.js` |

These contracts are designed to be **vendor-agnostic**: any HTTP-aware load balancer can poll `/health`, any process supervisor that delivers POSIX signals can orchestrate graceful shutdown, and any log aggregator capable of tailing JSON log files can consume the `logs/` output.

### 3.4.3 Planned Future Integrations (Not Yet Implemented)

Per `blitzy/documentation/Project Guide.md` outstanding-work section (1.5 hours of remaining effort), the following integration is *designed for* but not yet implemented:

| Future Integration | Effort | Status | Notes |
|-------------------|--------|--------|-------|
| Log Aggregation Service | 1.5h | Pending | Winston's JSON production format is compatible with ELK stack, CloudWatch Logs, DataDog, Splunk, and other aggregators; no specific vendor is selected per Section 1.3.2 exclusion of "Observability Vendors" |

### 3.4.4 Explicitly Excluded Service Categories

Per Section 1.3.2 of the Technical Specification, the following third-party service categories are explicitly **out of scope** for this phase. The default organizational stack components referenced in the user context (Auth0, AWS services, etc.) fall into these exclusion categories:

| Category | Examples | Status |
|----------|----------|--------|
| Authentication Providers | Auth0, Okta, Cognito, OAuth/SAML/OIDC providers | Not integrated |
| Cloud Platform Services | AWS, GCP, Azure SDKs | Not integrated |
| APM / Observability Vendors | New Relic, DataDog, Dynatrace, AppDynamics | Not integrated |
| Message Queues / Event Brokers | RabbitMQ, Kafka, AWS SQS, Google Pub/Sub | Not integrated |
| External Secrets Management | HashiCorp Vault, AWS Secrets Manager, Azure Key Vault | Not integrated |
| Service Mesh | Istio, Linkerd, Consul Connect | Not integrated |
| Third-party APIs | Any external HTTP API client | Not integrated |
| AI/ML Frameworks | Langchain, OpenAI SDK, Anthropic SDK | Not integrated |

## 3.5 DATABASES & STORAGE

### 3.5.1 Stateless Architecture: No Database

A defining architectural property of this system is that it has **no database** and **no persistent data storage layer**. Per Section 1.3.1, the data domain is restricted to "stateless HTTP request/response only; no persistent data is processed."

The implementation handlers reflect this constraint:

- `GET /` (F-010) returns a literal string with no state lookup
- `GET /health` and `GET /health/ready` (F-011) return synchronously without consulting any data source
- No request handler reads from or writes to any persistent store

This stateless design is what enables PM2 cluster mode to scale horizontally across CPU cores without inter-worker coordination, sticky sessions, or shared state synchronization (per Section 2.4.3 scalability strategy).

### 3.5.2 File-Based Log Storage

The **only** persistent data written by the application is **log files** to the local filesystem. The storage configuration is defined in `src/utils/logger.js` and `src/config/logger.config.js`.

#### 3.5.2.1 Storage Location

| Attribute | Value |
|-----------|-------|
| Base directory | `logs/` under `process.cwd()` |
| Directory creation | Automatic at logger initialization if missing |
| File system | Local node filesystem (no remote storage) |
| Permissions | Writable by Node.js process user |

#### 3.5.2.2 Log File Inventory

| File Pattern | Source | Content |
|-------------|--------|---------|
| `logs/combined-YYYY-MM-DD.log` | Winston (winston-daily-rotate-file) | All log levels at or above the configured `LOG_LEVEL` |
| `logs/error-YYYY-MM-DD.log` | Winston (winston-daily-rotate-file) | `error` level only |
| `logs/combined.log` | PM2 (via `ecosystem.config.js`) | Merged stdout from all cluster workers |
| `logs/error.log` | PM2 (via `ecosystem.config.js`) | Merged stderr from all cluster workers |
| `logs/out.log` | PM2 (via `ecosystem.config.js`) | PM2 process output |

### 3.5.3 Log Rotation and Retention Policies

The file storage strategy uses time-based and size-based rotation with differentiated retention by severity to balance disk usage against forensic depth:

| Setting | Combined Logs | Error Logs |
|---------|---------------|------------|
| Max file size | 20 MB | 20 MB |
| Retention | 14 days | 30 days |
| Date pattern | `YYYY-MM-DD` | `YYYY-MM-DD` |
| Compression | gzip (`zippedArchive: true`) | gzip (`zippedArchive: true`) |
| Activation condition | `NODE_ENV=production` OR `LOG_TO_FILE=true` | `NODE_ENV=production` OR `LOG_TO_FILE=true` |

Rotation events are themselves logged at the `info` level, allowing operators to observe the rotation cadence in the combined log stream.

### 3.5.4 Caching

No caching layer is included in scope. Per Section 1.3.2, the following caching technologies are explicitly excluded:

- Redis or any external cache server
- In-memory caching libraries (e.g., `node-cache`, `lru-cache`)
- HTTP response caching beyond standard browser cache directives

### 3.5.5 Explicitly Excluded Storage Technologies

Per Section 1.3.2 of the Technical Specification, the default organizational stack components and the following storage categories are explicitly **out of scope**:

| Category | Examples | Status |
|----------|----------|--------|
| Document Databases | MongoDB, CouchDB, DynamoDB | Not integrated |
| Relational Databases | PostgreSQL, MySQL, SQLite, MariaDB | Not integrated |
| Key-Value Stores | Redis, Memcached, etcd | Not integrated |
| ORMs / ODMs | Mongoose, Sequelize, TypeORM, Prisma | Not integrated |
| Object Storage | AWS S3, GCS, Azure Blob Storage | Not integrated |
| Search Engines | Elasticsearch, OpenSearch, Algolia | Not integrated |
| Database Migration Tools | Knex, Flyway, Liquibase | Not integrated |

## 3.6 DEVELOPMENT & DEPLOYMENT

### 3.6.1 Development Tools

| Tool | Required Version | Validated Version | Purpose |
|------|------------------|-------------------|---------|
| Node.js | ≥18.0.0 | v20.19.5 | JavaScript runtime |
| npm | ≥8.0.0 | 10.8.2 | Package manager |
| `nodemon` | `^3.1.7` (resolved 3.1.11) | 3.1.11 | Hot-reload server during development |
| Git | Any modern version | — | Version control (per `.git/` directory) |

### 3.6.2 Build System (None Required)

The application has **no build step**. The following build technologies are deliberately **not used**:

| Build Technology | Reason for Exclusion |
|------------------|----------------------|
| TypeScript compiler | TypeScript explicitly out of scope per Section 1.3.2 |
| Babel / SWC | Native Node.js 18+ supports required ECMAScript features |
| Webpack / Rollup / esbuild / Vite | Backend-only Node.js application; no bundling needed |
| Code minifier / uglifier | Server-side JavaScript does not require minification |

Consistently, `.gitignore` excludes the standard build output directories `dist/` and `coverage/`, confirming that no build artifacts are produced. The source code is executed directly by the Node.js runtime in both development (`npm run dev`) and production (`npm run pm2:start`) modes.

### 3.6.3 npm Scripts Workflow

The `package.json` declares seven npm scripts that provide a uniform interface for all development and operational workflows (F-018):

| Script | Command | Purpose |
|--------|---------|---------|
| `start` | `node server.js` | Direct Node.js execution (non-clustered) |
| `dev` | `nodemon server.js` | Development with hot-reload |
| `pm2:start` | `pm2 start ecosystem.config.js` | Launch PM2 cluster mode |
| `pm2:stop` | `pm2 stop ecosystem.config.js` | Stop PM2-managed processes |
| `pm2:restart` | `pm2 restart ecosystem.config.js` | Restart PM2-managed processes |
| `pm2:logs` | `pm2 logs` | Stream PM2 process logs |
| `test` | `echo "Error: no test specified" && exit 1` | Intentional placeholder (test infrastructure out of scope per Section 1.3.2) |

The intentionally failing `test` script communicates and enforces the documented out-of-scope status of testing infrastructure.

### 3.6.4 Production Process Management with PM2

#### 3.6.4.1 PM2 Runtime Specification

| Attribute | Value |
|-----------|-------|
| Required Version | ≥5.0.0 |
| Validated Version | 6.0.14 |
| Installation Method | Global (`npm install -g pm2`) — **NOT** a project dependency |
| Configuration File | `ecosystem.config.js` |
| Application Name | `hello-world` |
| Status | Pending global installation (0.5-hour remaining task) |

PM2 is intentionally not declared as an npm dependency. It is installed globally on the host system because it functions as a process supervisor that lives outside the application's dependency closure. This separation is consistent with deployment patterns where the supervisor is part of the host infrastructure rather than the deployed artifact.

#### 3.6.4.2 PM2 Cluster Configuration

The `ecosystem.config.js` file defines a comprehensive operational policy for production cluster execution (F-016):

| Setting | Value | Purpose |
|---------|-------|---------|
| `script` | `'server.js'` | Application entry point |
| `exec_mode` | `'cluster'` | Multi-core utilization |
| `instances` | `'max'` | One worker per CPU core (horizontal scaling) |
| `autorestart` | `true` | Auto-recover from worker crashes |
| `max_memory_restart` | `'1G'` | Restart worker if memory exceeds 1 GB |
| `min_uptime` | `'10s'` | Minimum uptime to consider a worker stable |
| `max_restarts` | `10` | Cap on restart attempts within the uptime window |
| `restart_delay` | `4000` ms | Backoff between restart attempts |
| `kill_timeout` | `5000` ms | Grace period before SIGKILL |
| `listen_timeout` | `8000` ms | Maximum time to wait for the worker to bind its port |
| `merge_logs` | `true` | Consolidate logs across cluster workers |
| `log_date_format` | `'YYYY-MM-DD HH:mm:ss Z'` | Timestamp format |
| `source_map_support` | `true` | Enable source maps in stack traces |
| `ignore_watch` | `['node_modules', 'logs', '.git', '*.log']` | Patterns excluded from watch mode |

The configuration defines three environment blocks: `env` (development defaults), `env_production`, and `env_staging`. The bottom of the file contains a commented-out `pm2 deploy` scaffold targeting `production-server.example.com` and `staging-server.example.com`; this scaffold is **disabled** and represents a future enhancement path not yet activated.

#### 3.6.4.3 PM2 / Graceful Shutdown Coordination

The PM2 `kill_timeout` of 5 seconds and the application's `SHUTDOWN_TIMEOUT` of 30 seconds (in `server.js`) are coordinated to ensure the application has sufficient time to drain in-flight requests before PM2 force-terminates a worker. This relationship is essential to F-003 (Graceful Shutdown).

### 3.6.5 Environment Variable Contract

The application supports exactly three environment variables, all optional with documented defaults (F-014). The contract is captured in `.env.example`:

| Variable | Required | Default | Allowed Values |
|----------|----------|---------|----------------|
| `PORT` | No | `3000` | Any valid TCP port (0-65535) |
| `NODE_ENV` | No | `development` | `development`, `staging`, `production` (matches `/^[a-zA-Z0-9_-]+$/`) |
| `LOG_LEVEL` | No | `info` | `error`, `warn`, `info`, `http`, `verbose`, `debug`, `silly` |

An additional implicit variable, `LOG_TO_FILE`, when set to `'true'`, enables file-based logging in non-production environments (`src/utils/logger.js`).

### 3.6.6 Version Control

The repository is managed under Git, with `.gitignore` rules excluding:

- Node ecosystem artifacts: `node_modules/`, `npm-debug.log*`, `yarn-*.log*`
- Environment files containing secrets: `.env`, `.env.local`, `.env.*.local`
- Log output: `*.log`, `logs/*` (except `logs/.gitkeep` placeholder)
- OS and IDE artifacts: `.DS_Store`, `.idea/`, `.vscode/`, `*.swp`, `*.swo`
- Build outputs (defensive, none produced): `dist/`, `coverage/`

### 3.6.7 Explicitly Excluded Deployment Technologies

Per Section 1.3.2 of the Technical Specification, the following deployment-related technologies — including all of the default organizational stack components (Docker, Terraform, GitHub Actions, AWS) — are explicitly **out of scope**:

| Category | Excluded Technologies | Section Reference |
|----------|----------------------|-------------------|
| Containerization | Docker, Podman, container images | Section 1.3.2 |
| Container Orchestration | Kubernetes, Docker Swarm, Nomad manifests | Section 1.3.2 |
| Infrastructure as Code | Terraform, CloudFormation, Pulumi, Ansible | Section 1.3.2 |
| Cloud Deployment | AWS, GCP, Azure cloud-specific deployment configs | Section 1.3.2 |
| CI/CD Platforms | GitHub Actions, Jenkins, CircleCI, GitLab CI, Travis CI | Section 1.3.2 |
| Reverse Proxy | Nginx, HAProxy, Traefik, Caddy | Section 1.3.2 |
| Testing Frameworks | Jest, Mocha, Vitest, Jasmine, Supertest | Section 1.3.2 |
| Test Coverage Tools | Istanbul, c8, nyc | Section 1.3.2 |
| API Documentation | Swagger/OpenAPI, Postman collections, doc generation | Section 1.3.2 |

These exclusions are deliberate, documented to set clear stakeholder expectations, and may be considered for future phases per Section 1.3.2 "Future Phase Considerations."

## 3.7 TECHNOLOGY STACK SUMMARY DIAGRAM

The following diagram consolidates the technology stack across all layers of the application, illustrating how the in-scope technologies are organized and how they interact with the standardized integration contracts at the system boundary.

```mermaid
flowchart TB
    subgraph ExternalInterfaces["External Integration Contracts"]
        LB[Load Balancer<br/>Orchestrator]
        OpsTools[Operations Tooling<br/>PM2 CLI]
        LogConsumer[Log Aggregator<br/>Future: ELK / CloudWatch]
        ConfigTool[Config Management<br/>.env Files]
    end

    subgraph ProcessLayer["Process Management Layer (Host-Global)"]
        PM2Runtime[PM2 ≥5.0.0<br/>Cluster Supervisor<br/>ecosystem.config.js]
    end

    subgraph RuntimeLayer["Runtime Layer"]
        NodeJS[Node.js ≥18.0.0<br/>CommonJS Modules]
    end

    subgraph FrameworkLayer["Framework Layer"]
        Express[Express 4.22.1<br/>HTTP Framework<br/>Application Factory]
    end

    subgraph MiddlewareLayer["Middleware Pipeline (Ordered)"]
        Helmet[helmet 8.1.0<br/>Security Headers]
        CORS[cors 2.8.5<br/>Cross-Origin]
        Compression[compression 1.8.1<br/>gzip]
        BodyParsers[express.json + urlencoded<br/>Built-in]
        Morgan[morgan 1.10.1<br/>HTTP Request Logger]
    end

    subgraph SupportLayer["Support Libraries"]
        Winston[winston 3.19.0<br/>Singleton Logger]
        WinstonRotate[winston-daily-rotate-file 5.0.0<br/>Log Rotation]
        Dotenv[dotenv 16.6.1<br/>Env Loader]
    end

    subgraph StorageLayer["Local File Storage (Only)"]
        LogFiles[(logs/ Directory<br/>Combined + Error Logs<br/>14d / 30d Retention)]
        EnvFile[(.env File<br/>3 Optional Variables)]
    end

    subgraph DevLayer["Development Tooling"]
        Nodemon[nodemon 3.1.11<br/>Hot Reload]
        NPMScripts[npm Scripts<br/>start / dev / pm2:* / test]
    end

    LB -->|GET /health<br/>GET /health/ready| Express
    OpsTools -->|spawn / signals| PM2Runtime
    PM2Runtime -->|cluster workers| NodeJS
    NodeJS -->|runs| Express
    Express --> Helmet
    Helmet --> CORS
    CORS --> Compression
    Compression --> BodyParsers
    BodyParsers --> Morgan
    Morgan -->|pipe to http level| Winston
    Express -->|errors| Winston
    Winston --> WinstonRotate
    WinstonRotate -->|write| LogFiles
    LogFiles -.->|future| LogConsumer
    ConfigTool -->|provides| EnvFile
    EnvFile -->|loaded by| Dotenv
    Dotenv -->|hydrates process.env| NodeJS
    Nodemon -.->|dev only| NodeJS
    NPMScripts -->|invokes| Nodemon
    NPMScripts -->|invokes| PM2Runtime
```

The diagram visualizes the three principal architectural properties of the technology stack: (1) a strict, deterministic middleware pipeline order; (2) Winston as the central observability hub consolidating logs from all sources; and (3) clean separation between the in-process application (Node.js + Express) and the host-global process supervisor (PM2).

## 3.8 REFERENCES

### 3.8.1 Repository Files Examined

- `package.json` — Dependency declarations, npm scripts, `engines` field, project metadata (version 1.0.0, MIT license)
- `package-lock.json` — Resolved versions, integrity hashes, and full transitive dependency tree (lockfileVersion 3, 141 packages)
- `server.js` — Application entry point with dotenv loading sequence, port binding, signal handlers, and graceful shutdown
- `ecosystem.config.js` — PM2 cluster-mode configuration including instance count, memory thresholds, restart policy, log paths, and environment blocks
- `.env.example` — Environment variable contract template
- `.gitignore` — Version control exclusion rules
- `README.md` — Project-level operating guide
- `src/app.js` — Express Application Factory; middleware pipeline registration in mandatory order
- `src/config/index.js` — dotenv loader, configuration validation, frozen config object exposing `port`, `nodeEnv`, `logLevel`, `isProduction`, `isDevelopment`
- `src/config/logger.config.js` — Winston levels, color scheme, formatters, transport definitions, and rotation policies
- `src/middleware/errorHandler.js` — Centralized error middleware with environment-aware response shaping
- `src/middleware/requestLogger.js` — Morgan factory bridging HTTP request logs to Winston
- `src/middleware/index.js` — Barrel export for middleware modules
- `src/routes/index.js` — Route aggregator mounting `/health` and `/` routers
- `src/routes/api.routes.js` — `GET /` handler returning `Hello, World!\n`
- `src/routes/health.routes.js` — `GET /health` and `GET /health/ready` handlers
- `src/utils/logger.js` — Winston singleton with custom log levels and Morgan-compatible `stream.write` interface

### 3.8.2 Repository Folders Examined

- `/` (repository root) — Top-level project metadata, configuration files, and entry point
- `src/` — Modular source code organization
- `src/config/` — Configuration loader and Winston configuration
- `src/middleware/` — Error handler, request logger, and barrel export
- `src/routes/` — Route aggregator and individual route modules
- `src/utils/` — Logger singleton utility
- `blitzy/documentation/` — Project Guide and Technical Specifications source documents

### 3.8.3 Technical Specification Sections Referenced

- Section 1.1 EXECUTIVE SUMMARY — Project overview, completion status, stakeholders
- Section 1.2 SYSTEM OVERVIEW — Component inventory, integration matrix, architectural patterns, middleware pipeline ordering
- Section 1.3 SCOPE — In-scope deliverables and explicit out-of-scope exclusions for databases, third-party services, containerization, and CI/CD
- Section 2.1 FEATURE CATALOG — 18 features (F-001 through F-018) with versioned external dependencies
- Section 2.3 FEATURE RELATIONSHIPS — Cross-feature dependency graph and middleware ordering constraints
- Section 2.4 IMPLEMENTATION CONSIDERATIONS — Technical constraints, performance expectations, scalability strategy, security implications, and outstanding maintenance tasks
- Sections 0.1, 0.4, 0.6, 0.7, 0.8 of `blitzy/documentation/Technical Specifications.md` — Original project intent, technology justification, in/out-of-scope boundaries, framework version selection, and mandatory module system / middleware ordering constraints (referenced indirectly via Sections 1.x and 2.x)

### 3.8.4 Project Guide References

- `blitzy/documentation/Project Guide.md` — Validation outcomes (141 packages, 0 vulnerabilities, 12/12 source files passing syntax validation), remaining-work inventory (6 tasks totaling 6.0 hours), and validated tooling versions (Node.js v20.19.5, npm 10.8.2, PM2 6.0.14)

# 4. Process Flowchart

This section documents every observable process within the system, including end-to-end user journeys, system-level workflows, integration touchpoints, error handling paths, and state transitions. All flows are derived directly from the source files (`server.js`, `src/app.js`, `src/routes/`, `src/middleware/`, `src/config/`, `src/utils/logger.js`, and `ecosystem.config.js`) and reflect the mandatory middleware ordering and timing constraints established in Sections 1.2 and 2.3 of this specification.

Because the system is intentionally stateless and contains no database, no caching layer, and no third-party service integrations (per Sections 2.4.3 and 3.5.1), the process flows focus on the request/response lifecycle, configuration bootstrapping, structured logging propagation, signal-driven graceful shutdown, and PM2 cluster supervision.

## 4.1 SYSTEM WORKFLOWS

### 4.1.1 High-Level System Workflow

The high-level workflow encompasses the complete lifecycle of an operating worker process: from bootstrap through idle listening, through request processing, and finally through graceful shutdown. The diagram below illustrates the system's three macroscopic phases and the transitions between them.

```mermaid
flowchart TB
    Start([Process Spawned by PM2 or npm script]) --> Boot[Bootstrap Phase<br/>server.js + src/app.js]
    Boot --> BindCheck{Port Bind<br/>Successful?}
    BindCheck -->|No - EACCES / EADDRINUSE| FailExit([process.exit 1])
    BindCheck -->|Yes| Idle{Awaiting Events}
    Idle -->|HTTP Request| Pipeline[8-Stage Middleware Pipeline]
    Idle -->|SIGTERM / SIGINT| GracefulPath[Graceful Shutdown Path]
    Idle -->|uncaughtException| GracefulPath
    Idle -->|unhandledRejection| GracefulPath
    Pipeline --> Match{Route Match?}
    Match -->|GET /| Hello[Hello World Handler<br/>F-010]
    Match -->|GET /health| Liveness[Liveness Handler<br/>F-011]
    Match -->|GET /health/ready| Readiness[Readiness Handler<br/>F-011]
    Match -->|No Match| H404[404 Handler<br/>F-012]
    Hello --> Resp[HTTP Response]
    Liveness --> Resp
    Readiness --> Resp
    H404 --> ErrMW[Error Middleware<br/>F-013]
    ErrMW --> Resp
    Resp --> Idle
    GracefulPath --> Drain[Drain Active Connections]
    Drain --> DrainCheck{Closed<br/>within 30s?}
    DrainCheck -->|Yes| CleanExit([process.exit 0])
    DrainCheck -->|No| ForceExit([process.exit 1])
```

### 4.1.2 Core Business Processes

Although this application has no domain business logic in the traditional sense, the operational processes below represent the "business processes" of the platform: bootstrap, request handling, endpoint-specific behaviors, and shutdown coordination.

#### 4.1.2.1 Application Bootstrap Workflow

The bootstrap workflow is executed by `server.js` immediately upon process start. The first action — loading environment variables via `dotenv` — is non-negotiable and must precede every other `require` statement because downstream modules read `process.env` at load time. Configuration validation runs once and produces a frozen object that becomes the single source of truth for runtime behavior; the Winston logger is then instantiated as a singleton before the HTTP listener is bound.

```mermaid
flowchart TD
    Start([node server.js]) --> DotEnv[require dotenv .config<br/>server.js line 29]
    DotEnv --> ReqApp[require src/app<br/>server.js line 39]
    ReqApp --> ReqConfig[require src/config<br/>server.js line 45]
    ReqConfig --> Hydrate[dotenv.config absolute path<br/>config/index.js lines 25-27]
    Hydrate --> Build[Build config with defaults<br/>PORT=3000, NODE_ENV=development, LOG_LEVEL=info]
    Build --> ValPort{PORT integer<br/>0-65535?}
    ValPort -->|No| Throw1[throw Error<br/>process crashes]
    ValPort -->|Yes| ValEnv{NODE_ENV<br/>regex match?}
    ValEnv -->|No| Throw2[throw Error<br/>process crashes]
    ValEnv -->|Yes| ValLog{LOG_LEVEL in<br/>allowed set?}
    ValLog -->|No| WarnLog[Warn + fallback to info<br/>NO throw]
    ValLog -->|Yes| ProdCheck
    WarnLog --> ProdCheck{isProduction?}
    ProdCheck -->|Yes| ProdWarn[Warn if PORT or LOG_LEVEL<br/>not explicitly set]
    ProdCheck -->|No| Freeze[Object.freeze config<br/>config/index.js line 142]
    ProdWarn --> Freeze
    Freeze --> ReqLogger[require src/utils/logger<br/>server.js line 51]
    ReqLogger --> InitWinston[Initialize Winston Singleton<br/>console + optional file transports]
    InitWinston --> SetFlag[isShuttingDown = false<br/>server.js line 69]
    SetFlag --> Listen[app.listen PORT<br/>server.js line 84]
    Listen --> Bind{Bind Result}
    Bind -->|EACCES| Privileged[Log: requires elevated privileges<br/>process.exit 1]
    Bind -->|EADDRINUSE| InUse[Log: port already in use<br/>process.exit 1]
    Bind -->|Success| LogStart[Log startup: port, env, production, pid<br/>server.js lines 85-90]
    LogStart --> RegSig[Register signal handlers<br/>SIGTERM, SIGINT, uncaughtException, unhandledRejection]
    RegSig --> Ready([Server Ready - Awaiting Requests])
```

#### 4.1.2.2 HTTP Request Processing Pipeline

Every incoming HTTP request traverses the eight-stage middleware pipeline registered in `src/app.js` in a deterministic, mandatory order. This ordering is a hard architectural constraint: Helmet must be first to ensure security headers apply to every response (including error responses), and the centralized error handler must be last so that errors propagated via `next(err)` from any prior middleware are funneled into a single response path.

```mermaid
flowchart LR
    Req([Incoming HTTP Request]) --> S1[Stage 1<br/>Helmet<br/>CSP, HSTS, X-Frame-Options]
    S1 --> S2[Stage 2<br/>CORS<br/>currently wildcard]
    S2 --> S3[Stage 3<br/>Compression<br/>gzip ~1KB threshold]
    S3 --> S4[Stage 4<br/>express.json<br/>application/json bodies]
    S4 --> S5[Stage 5<br/>express.urlencoded<br/>form bodies, extended:true]
    S5 --> S6[Stage 6<br/>Morgan Logger<br/>combined or dev format]
    S6 --> RouteMatch{Route Match?}
    RouteMatch -->|/health prefix| HealthRouter[health.routes.js]
    RouteMatch -->|/| APIRouter[api.routes.js]
    RouteMatch -->|No match| S7[Stage 7<br/>404 Handler<br/>creates Error statusCode=404]
    HealthRouter --> Resp([HTTP Response])
    APIRouter --> Resp
    S7 --> S8[Stage 8<br/>Error Handler<br/>4-arg signature, MUST be last]
    S8 --> Resp
```

The route aggregator in `src/routes/index.js` mounts the health router at `/health` **before** the API router at `/`. This ordering is mandatory: because Express matches routes in registration order, mounting `/health` first guarantees that liveness and readiness probes remain reachable even if root-level routing is later expanded.

#### 4.1.2.3 Hello World Endpoint Workflow (F-010)

The Hello World endpoint preserves byte-for-byte backward compatibility with the original five-line `server.js`. The handler is synchronous, stateless, side-effect-free, and produces sub-millisecond response times. The exact response body (`Hello, World!\n`) with HTTP 200 status and `text/plain` content type is a hard contract per Section 1.2.3.

```mermaid
flowchart TD
    Start([GET / received]) --> Mount[Route mounted at /<br/>api.routes.js line 42]
    Mount --> Status[res.status 200]
    Status --> Type[res.type text/plain]
    Type --> Send[res.send Hello World text]
    Send --> Done([Response Sent<br/>sub-millisecond])
```

#### 4.1.2.4 Health Endpoint Workflows (F-011)

The two health endpoints differ only in their textual status payload. Both are synchronous, perform no dependency checks (consistent with the no-database architecture per Section 3.5.1), and return ISO-8601 timestamps for orchestrator-side staleness detection. The endpoints are designed to support high-frequency probing from load balancers and Kubernetes-style readiness gates.

```mermaid
flowchart TD
    Probe([Health Probe]) --> PathMatch{Match Path}
    PathMatch -->|GET /health| Live[Liveness Handler<br/>health.routes.js lines 45-50]
    PathMatch -->|GET /health/ready| Ready[Readiness Handler<br/>health.routes.js lines 73-78]
    Live --> JsonLive[Build payload: status=ok]
    Ready --> JsonReady[Build payload: status=ready]
    JsonLive --> TS1[Append timestamp = new Date toISOString]
    JsonReady --> TS2[Append timestamp = new Date toISOString]
    TS1 --> Resp[res.status 200 .json payload]
    TS2 --> Resp
    Resp --> Done([Probe Response Sent<br/>sub-millisecond])
```

#### 4.1.2.5 Graceful Shutdown Workflow (F-003)

The graceful shutdown workflow is triggered by four distinct signals or runtime events. Regardless of trigger, the workflow funnels through the single `gracefulShutdown(signal)` function in `server.js` (lines 138-179), which is idempotent via the `isShuttingDown` guard flag and bounded by a 30-second `SHUTDOWN_TIMEOUT`.

```mermaid
flowchart TD
    T1[SIGTERM<br/>PM2 / Docker / K8s] --> Funnel[gracefulShutdown signal]
    T2[SIGINT<br/>Ctrl+C] --> Funnel
    T3[uncaughtException<br/>Node.js runtime] --> Funnel
    T4[unhandledRejection<br/>Node.js runtime] --> Funnel
    Funnel --> Guard{isShuttingDown<br/>true?}
    Guard -->|Yes| NoOp([Return Early<br/>Idempotent])
    Guard -->|No| SetFlag[Set isShuttingDown = true<br/>server.js line 145]
    SetFlag --> LogStart[Log: Received signal<br/>Starting graceful shutdown]
    LogStart --> StartTimer[Start 30s SHUTDOWN_TIMEOUT timer<br/>server.js line 171]
    LogStart --> ServerClose[server.close callback<br/>server.js line 153]
    ServerClose --> Drain[Stop accepting new connections<br/>Drain in-flight requests]
    Drain --> CloseResult{Close Result}
    CloseResult -->|Error| LogErr[Log close error]
    CloseResult -->|Success| LogOk[Log: Server closed successfully]
    LogErr --> Exit1A[process.exit 1]
    LogOk --> Exit0[process.exit 0]
    StartTimer -->|30s elapsed| ForceExit[Force process.exit 1]
```

### 4.1.3 Integration Workflows

The system integrates with external infrastructure through three primary mechanisms: structured logging, PM2 process supervision, and environment-variable-based configuration. None of these integrations involve outbound HTTP calls, third-party APIs, message queues, or database connections — consistent with the standardized contracts documented in Section 1.2.1.

#### 4.1.3.1 Logging Integration Flow (Morgan → Winston → Filesystem)

The logging integration chains the Morgan HTTP logger to the Winston singleton via a stream interface, then fans out to console and optional rotating file transports. Morgan's format is environment-aware (`combined` in production, `dev` otherwise), and the stream interface ensures every HTTP log line is captured at the `http` Winston level.

```mermaid
flowchart LR
    Req([HTTP Request]) --> Morgan[Morgan Middleware<br/>app.js lines 83-88]
    Morgan --> FormatCheck{NODE_ENV}
    FormatCheck -->|production| CombinedFmt[combined format]
    FormatCheck -->|other| DevFmt[dev format]
    CombinedFmt --> Stream[stream.write callback<br/>msg.trim]
    DevFmt --> Stream
    Stream --> WinstonHttp[logger.http message]
    WinstonHttp --> Winston[Winston Singleton<br/>src/utils/logger.js]
    Winston --> ConsoleT[Console Transport<br/>always active]
    Winston --> FileCheck{Production OR<br/>LOG_TO_FILE=true?}
    FileCheck -->|Yes| CombinedLog[combined-YYYY-MM-DD.log<br/>20MB rotation, 14d retention, gzipped]
    FileCheck -->|Yes| ErrorLog[error-YYYY-MM-DD.log<br/>error level only, 30d retention, gzipped]
    FileCheck -->|No| ConsoleOnly([Console only])
    CombinedLog --> Rotate[Daily rotation event<br/>logger.js lines 260-275]
    ErrorLog --> Rotate
    Rotate --> RotateLog[Log rotation event at info level]
```

#### 4.1.3.2 PM2 Cluster Lifecycle Flow (F-016)

PM2 supervises one worker per CPU core under `instances: 'max'` cluster mode. The lifecycle below shows the supervisor's interaction with each worker from startup through stability monitoring, automatic restart on failure, and coordinated termination. The relationship between PM2's `kill_timeout` (5s) and the application's `SHUTDOWN_TIMEOUT` (30s) is intentionally asymmetric and acknowledged in Section 3.6.4.3: PM2 will SIGKILL a worker that has not exited within 5 seconds, so the application is expected to complete shutdown well before that boundary.

```mermaid
flowchart TD
    Op([Operator: npm run pm2:start]) --> PM2Cmd[pm2 start ecosystem.config.js]
    PM2Cmd --> ReadCfg[PM2 reads ecosystem.config.js<br/>name=hello-world, exec_mode=cluster, instances=max]
    ReadCfg --> Spawn[Fork one worker per CPU core]
    Spawn --> WorkerBoot[Worker executes server.js bootstrap]
    WorkerBoot --> ListenWait{Bind port within<br/>listen_timeout 8000ms?}
    ListenWait -->|No| RestartBranch[Mark unstable / restart]
    ListenWait -->|Yes| UptimeCheck{Worker uptime<br/>>= min_uptime 10s?}
    UptimeCheck -->|No| TooQuick{max_restarts 10<br/>exceeded?}
    UptimeCheck -->|Yes| Stable[Worker Stable]
    TooQuick -->|Yes| StopRestart[Stop restart attempts<br/>Prevent restart loops]
    TooQuick -->|No| BackoffWait[Wait restart_delay 4000ms]
    BackoffWait --> RestartBranch
    RestartBranch --> WorkerBoot
    Stable --> Monitor{Runtime Monitor}
    Monitor -->|Worker crash| RestartBranch
    Monitor -->|Memory > 1GB| RestartBranch
    Monitor -->|Operator stops| SendTerm[Send SIGTERM to worker]
    SendTerm --> KillWait{Worker exits within<br/>kill_timeout 5000ms?}
    KillWait -->|Yes| CleanDone([Worker exited cleanly])
    KillWait -->|No| SendKill[Send SIGKILL]
    SendKill --> ForceDone([Worker killed])
```

#### 4.1.3.3 Environment Variable Hydration Flow (F-014)

Configuration loading is idempotent and runs at two points in the bootstrap sequence: `server.js` line 29 calls `dotenv.config()` first, and `src/config/index.js` lines 25-27 invokes it again with an absolute path resolved from `process.cwd()`. The second call is harmless because `dotenv` does not override existing `process.env` values. Only three variables are recognized (plus the implicit `LOG_TO_FILE`), per the contract in Section 3.6.5.

```mermaid
flowchart TD
    EnvFile[.env file at project root<br/>gitignored] --> Step1[server.js line 29<br/>dotenv.config]
    Step1 --> Hydrated[process.env populated]
    Hydrated --> Step2[src/config/index.js line 25-27<br/>dotenv.config with absolute path]
    Step2 --> Idempotent[Idempotent - no override]
    Idempotent --> Read[Read PORT, NODE_ENV, LOG_LEVEL, LOG_TO_FILE]
    Read --> Validate[validateConfig]
    Validate --> Freeze[Object.freeze config]
    Freeze --> Singleton[Singleton config exported]
    Singleton --> Consumers[Consumed by:<br/>server.js, logger.js, app.js]
```

## 4.2 FLOWCHART DETAILS AND VALIDATION

### 4.2.1 Decision Points and Validation Rules

The system contains a limited but critical set of decision points, all of which are observable in source code. The table below catalogs each decision point, the rule applied, and the resulting branch outcomes.

| Decision Point | Source Location | Rule | Branches |
|----------------|-----------------|------|----------|
| PORT validity | `src/config/index.js` lines 39-44 | Integer between 0 and 65535 | Valid → continue; Invalid → throw Error |
| NODE_ENV validity | `src/config/index.js` lines 47-53 | Matches `/^[a-zA-Z0-9_-]+$/` | Valid → continue; Invalid → throw Error |
| LOG_LEVEL validity | `src/config/index.js` lines 56-65 | One of `error,warn,info,http,verbose,debug,silly` | Valid → use; Invalid → warn + fallback to `info` |
| Production env detection | `src/config/index.js` | `NODE_ENV === 'production'` | True → JSON format, mask 5xx; False → dev format, full stack |
| Port binding | `server.js` lines 103-125 | Listener error type | `EACCES` → exit 1; `EADDRINUSE` → exit 1; other → throw |
| Shutdown idempotency | `server.js` lines 140-143 | `isShuttingDown` flag | True → return; False → proceed |
| Server close outcome | `server.js` lines 153-167 | Close callback error arg | Error → exit 1; null → exit 0 |
| Shutdown timeout | `server.js` lines 171-178 | 30,000 ms elapsed | Force exit 1 |
| Route match | `src/app.js` line 100 + routers | Express path matching | Match → handler; No match → 404 |
| 404 → Error route | `src/app.js` lines 111-115 | `next(error)` with `statusCode=404` | Always routes to error handler |
| Error response shaping | `src/middleware/errorHandler.js` line 52 | `NODE_ENV === 'production'` | Production → masked; Development → verbose |
| 5xx masking | `src/middleware/errorHandler.js` lines 69-74 | `statusCode >= 500` in production | True → "Internal server error"; False → original message |
| File logging activation | `src/utils/logger.js` | Production OR `LOG_TO_FILE=true` | Enabled → write files; Disabled → console only |

#### 4.2.1.1 Configuration Validation Rules

Configuration validation is the only place where the system performs strict input validation, because configuration is the only external input the application accepts (the HTTP endpoints take no inputs). The validation logic in `src/config/index.js` enforces three rules with two distinct severity levels: PORT and NODE_ENV violations are fatal (throw), while LOG_LEVEL violations are recoverable (warn + fallback). Production deployments additionally generate non-fatal warnings if `PORT` or `LOG_LEVEL` were not explicitly set, helping operators detect misconfiguration without preventing startup.

#### 4.2.1.2 Routing Precedence Rules

The route aggregator at `src/routes/index.js` mounts `/health` (line 34) before `/` (line 45). This order is a hard requirement: because Express evaluates routes in registration order, mounting the catch-all root route first would shadow the health endpoints. This is enforced by convention and reinforced by code comments. The route aggregator decision tree is shown below.

```mermaid
flowchart TD
    Req([Request path]) --> Health{Path starts with /health?}
    Health -->|Yes| HealthRouter[health.routes.js]
    Health -->|No| Root{Path is exactly /?}
    Root -->|Yes| APIRouter[api.routes.js]
    Root -->|No| Unmatched[Falls through to 404 handler]
    HealthRouter --> SubMatch{Sub-path}
    SubMatch -->|empty| Live[Liveness handler]
    SubMatch -->|/ready| Ready[Readiness handler]
    SubMatch -->|other| Unmatched
```

#### 4.2.1.3 Middleware Ordering Rules

The eight-stage middleware ordering is a mandatory architectural constraint per Section 1.2.2 and Section 2.3.5. The diagram in Section 4.1.2.2 illustrates the canonical order. The two non-negotiable constraints are:

- **Helmet must be first**: Security headers must apply to every response, including responses generated by upstream errors.
- **Error handler must be last**: Express identifies error-handling middleware by its 4-argument signature `(err, req, res, next)`. Errors propagated via `next(err)` from any earlier middleware funnel into this single handler.

#### 4.2.1.4 Backward Compatibility Rules

The `GET /` endpoint must produce a byte-for-byte response identical to the original five-line `server.js`. This is enforced by the explicit `res.status(200).type('text/plain').send('Hello, World!\n')` chain in `src/routes/api.routes.js` line 42. Any future modification of this handler must preserve the exact response body, status code, and content type per F-010 in Section 2.1.

### 4.2.2 Timing Constraints and SLAs

The system operates under several hard-coded timing constraints that govern startup, runtime, and shutdown behaviors. These values are coordinated across `server.js` (application-level) and `ecosystem.config.js` (supervisor-level).

| Constraint | Value | Source | Purpose |
|-----------|-------|--------|---------|
| `SHUTDOWN_TIMEOUT` | 30,000 ms | `server.js` line 171 | Force-exit deadline after `server.close` invocation |
| PM2 `kill_timeout` | 5,000 ms | `ecosystem.config.js` line 101 | PM2 SIGKILL deadline after SIGTERM |
| PM2 `listen_timeout` | 8,000 ms | `ecosystem.config.js` line 107 | Maximum time for worker to bind port |
| PM2 `min_uptime` | 10 s | `ecosystem.config.js` line 82 | Worker must run this long to be deemed stable |
| PM2 `max_restarts` | 10 | `ecosystem.config.js` line 88 | Cap on restart attempts within `min_uptime` window |
| PM2 `restart_delay` | 4,000 ms | `ecosystem.config.js` line 94 | Backoff between restart attempts |
| `max_memory_restart` | 1 GB | `ecosystem.config.js` line 76 | Restart worker exceeding 1GB memory |
| Hello World handler | Sub-millisecond | Section 2.4.2 | Synchronous, stateless |
| Health handler | Sub-millisecond | Section 2.4.2 | Synchronous, supports high-frequency probing |

The asymmetry between `kill_timeout` (5s) and `SHUTDOWN_TIMEOUT` (30s) is intentional and documented in Section 3.6.4.3. Under normal in-flight load, the application is expected to complete drainage in well under 5 seconds. The 30-second application-level timeout exists as a defensive backstop for non-PM2 deployments (direct `node server.js`, Docker, K8s) where the orchestrator's termination grace period may exceed PM2's defaults.

### 4.2.3 Actor and System Swimlanes

The successful request workflow involves three primary actors: the **Client**, the **Express Application** (in-process pipeline and handlers), and the **Winston Logger** (with downstream filesystem). The swimlane sequence below illustrates the parallel actions across these actors for a successful `GET /` request.

```mermaid
sequenceDiagram
    actor Client
    participant Pipeline as Express Middleware Pipeline
    participant Router as Route Aggregator
    participant Handler as Hello World Handler
    participant Winston as Winston Singleton
    participant FS as logs/ directory

    Client->>Pipeline: GET / HTTP/1.1
    Pipeline->>Pipeline: 1. Helmet sets security headers
    Pipeline->>Pipeline: 2. CORS evaluates origin
    Pipeline->>Pipeline: 3. Compression sets gzip negotiation
    Pipeline->>Pipeline: 4-5. Body parsers (no-op for GET)
    Pipeline->>Winston: 6. Morgan -> logger.http(msg)
    Winston->>FS: Append to combined-YYYY-MM-DD.log<br/>(if production OR LOG_TO_FILE=true)
    Pipeline->>Router: Route lookup for /
    Router->>Handler: Invoke api.routes.js handler
    Handler-->>Router: res.status(200).type('text/plain').send(...)
    Router-->>Pipeline: Response propagated
    Pipeline-->>Client: 200 OK<br/>Content-Type: text/plain<br/>Body: Hello World text
```

The error path involves an additional actor — the **404 Handler** — and routes the response through the **Error Middleware** rather than the matched route. The swimlane below shows the divergent flow for an unmatched route.

```mermaid
sequenceDiagram
    actor Client
    participant Pipeline as Express Middleware Pipeline
    participant Router as Route Aggregator
    participant H404 as 404 Handler
    participant ErrMW as Error Middleware
    participant Winston as Winston Singleton
    participant FS as logs/ directory

    Client->>Pipeline: GET /unknown HTTP/1.1
    Pipeline->>Pipeline: Stages 1-6 execute as normal
    Pipeline->>Winston: Morgan logs request
    Pipeline->>Router: Route lookup for /unknown
    Router-->>Pipeline: No match
    Pipeline->>H404: app.js lines 111-115
    H404->>H404: Construct Error<br/>statusCode=404<br/>message=Not Found - /unknown
    H404->>ErrMW: next(error)
    ErrMW->>ErrMW: Resolve statusCode (404)<br/>Determine isProduction
    ErrMW->>Winston: logger.error with full context<br/>(method, url, ip, userAgent, stack)
    Winston->>FS: Append to error-YYYY-MM-DD.log<br/>(30d retention)
    ErrMW-->>Client: 404 application/json<br/>{status:error, message:Not Found...}
```

The shutdown sequence involves the **Operating System**, the **PM2 Supervisor**, the **server.js bootstrap**, and the **Express App**. The swimlane below shows the coordinated termination.

```mermaid
sequenceDiagram
    participant OS as Operating System
    participant PM2 as PM2 Supervisor
    participant Server as server.js
    participant App as Express App
    participant Winston as Winston Singleton

    PM2->>OS: Send SIGTERM to worker PID
    OS->>Server: Deliver SIGTERM
    Server->>Server: gracefulShutdown('SIGTERM')
    Server->>Server: Check isShuttingDown (false)
    Server->>Server: Set isShuttingDown = true
    Server->>Winston: logger.info('Received SIGTERM...')
    Server->>Server: setTimeout(forceExit, 30000)
    Server->>App: server.close(callback)
    App->>App: Stop accepting new connections
    App->>App: Wait for in-flight requests to complete
    App-->>Server: close callback (err=null)
    Server->>Winston: logger.info('Server closed successfully')
    Server->>OS: process.exit(0)
    Note over PM2,Server: If exit > 5s (kill_timeout),<br/>PM2 sends SIGKILL
    Note over Server: If close > 30s (SHUTDOWN_TIMEOUT),<br/>force process.exit(1)
```

## 4.3 TECHNICAL IMPLEMENTATION

### 4.3.1 State Management

#### 4.3.1.1 In-Process State Inventory

The application maintains a minimal, deliberate set of in-process state, listed below. There is no shared cross-process state, no database, no cache, and no session store, per Sections 2.4.3 and 3.5.1. This statelessness enables horizontal scaling via PM2 cluster mode without any synchronization concerns.

| State Element | Type | Location | Purpose | Mutability |
|---------------|------|----------|---------|------------|
| `isShuttingDown` | Boolean | `server.js` line 69 | Guards graceful shutdown idempotency | Mutable (set once) |
| `config` | Frozen Object | `src/config/index.js` line 142 | Validated runtime configuration | Immutable after freeze |
| Express `app` | Singleton | `src/app.js` exports | Configured Express instance | Effectively immutable post-init |
| Winston `logger` | Singleton | `src/utils/logger.js` | Shared logging instance | Module-scoped singleton |
| HTTP `server` | Singleton | `server.js` line 84 | Node.js HTTP listener | Lifecycle-bound |
| PM2 worker state | External | PM2 supervisor | Worker lifecycle | Managed by PM2 |

#### 4.3.1.2 State Transition Diagram

The worker process traverses a small but well-defined state machine from spawn to termination. The state diagram below captures all observable states and the events that trigger transitions.

```mermaid
stateDiagram-v2
    [*] --> Bootstrap: Process spawned
    Bootstrap --> Configuring: dotenv loaded
    Configuring --> Initializing: Config validated and frozen
    Initializing --> Listening: app.listen success
    Initializing --> CrashedOnBind: EACCES or EADDRINUSE
    CrashedOnBind --> [*]: process.exit(1)
    Listening --> Serving: First request received
    Serving --> Serving: Concurrent requests
    Serving --> ShuttingDown: SIGTERM
    Serving --> ShuttingDown: SIGINT
    Serving --> ShuttingDown: uncaughtException
    Serving --> ShuttingDown: unhandledRejection
    Listening --> ShuttingDown: Any shutdown trigger
    ShuttingDown --> Drained: server.close success within 30s
    ShuttingDown --> ForceExit: SHUTDOWN_TIMEOUT elapsed
    Drained --> [*]: process.exit(0)
    ForceExit --> [*]: process.exit(1)
```

#### 4.3.1.3 Data Persistence Points

Although the system has no database, it does have one form of durable persistence: rotating log files in the `logs/` directory. The persistence points and their characteristics are summarized below.

| Persistence Point | Format | Path Pattern | Rotation | Retention | Activation |
|-------------------|--------|--------------|----------|-----------|------------|
| Combined log | Plaintext (winston-daily-rotate-file) | `logs/combined-YYYY-MM-DD.log` | Daily or 20MB | 14 days, gzipped | Production OR `LOG_TO_FILE=true` |
| Error log | Plaintext (winston-daily-rotate-file) | `logs/error-YYYY-MM-DD.log` | Daily or 20MB | 30 days, gzipped | Production OR `LOG_TO_FILE=true` |
| PM2 stdout | Plaintext | `logs/out.log` | PM2-managed | Operator-controlled | PM2 cluster mode |
| PM2 stderr | Plaintext | `logs/error.log` | PM2-managed | Operator-controlled | PM2 cluster mode |
| PM2 merged log | Plaintext | `logs/combined.log` | PM2-managed | Operator-controlled | PM2 cluster mode, `merge_logs: true` |

#### 4.3.1.4 Transaction Boundaries and Caching

There are **no transaction boundaries** in the conventional database sense, because there is no database. Each HTTP request is a self-contained, synchronous operation that begins with the first middleware and ends with the response or error response. There are **no caching layers** at the application level; HTTP-level cache control is left to upstream infrastructure (load balancers, CDNs) and is not configured within the application.

### 4.3.2 Error Handling

#### 4.3.2.1 Error Classification and Routing

The system distinguishes three classes of errors, each with a distinct handling path. The classification and routing diagram below shows how each error class reaches its terminal disposition.

```mermaid
flowchart TD
    ErrSrc{Error Source} -->|Request-bound error| Express[Express next error]
    ErrSrc -->|Listener bind failure| Listen[server.on error]
    ErrSrc -->|Uncaught throw| Uncaught[process.on uncaughtException]
    ErrSrc -->|Rejected promise| Rejected[process.on unhandledRejection]
    Express --> ErrMW[Error Middleware<br/>src/middleware/errorHandler.js]
    Listen --> ListenSwitch{error.syscall<br/>and error.code}
    ListenSwitch -->|EACCES| LogExit1[Log + exit 1]
    ListenSwitch -->|EADDRINUSE| LogExit2[Log + exit 1]
    ListenSwitch -->|Other| Throw[Log + throw]
    Uncaught --> LogUncaught[Log error] --> GS[gracefulShutdown]
    Rejected --> LogRejected[Log reason] --> GS
    ErrMW --> Env{NODE_ENV<br/>production?}
    Env -->|Yes| Mask{statusCode<br/>greater than or equal to 500?}
    Mask -->|Yes| ProdMask[message = Internal server error]
    Mask -->|No| ProdMsg[Keep err.message]
    Env -->|No| Verbose[Include stack, statusCode, code, details]
    ProdMask --> LogStruct[logger.error structured log]
    ProdMsg --> LogStruct
    Verbose --> LogStruct
    LogStruct --> Respond[res.status JSON]
    GS --> Drain[Graceful shutdown<br/>30s budget]
```

#### 4.3.2.2 Centralized Error Handler Flow

The centralized error handler in `src/middleware/errorHandler.js` (lines 47-94) is the terminal point for every Express-bound error. Its responsibilities are:

1. **Status code resolution** (line 49): selects from `err.statusCode`, `err.status`, or defaults to `500`.
2. **Environment determination** (line 52): reads `NODE_ENV` to decide between verbose (development) and masked (production) responses.
3. **Structured logging** (lines 55-64): emits a single `logger.error('Error occurred', {...})` call with `message`, `stack`, `statusCode`, `method`, `url:req.originalUrl`, `timestamp`, `ip:req.ip`, and `userAgent` — providing complete forensic context for downstream log analysis.
4. **Environment-aware response construction** (lines 69-91):
   - Production: `{status: 'error', message: statusCode >= 500 ? 'Internal server error' : err.message}` — prevents information disclosure for server-side errors while preserving client-actionable messages for 4xx.
   - Development: `{status: 'error', message, stack, statusCode, code?, details?}` — surfaces full diagnostic detail.
5. **Response emission** (line 94): `res.status(statusCode).json(errorResponse)`.

#### 4.3.2.3 Listen Error Recovery Flow

Errors emitted by the HTTP listener (typically during the `app.listen` callback registration) follow a distinct path that bypasses the Express pipeline entirely. The `server.on('error')` handler in `server.js` lines 103-125 differentiates by error code:

```mermaid
flowchart TD
    ListenErr([server.on error]) --> Syscall{error.syscall<br/>=== listen?}
    Syscall -->|No| LogThrow[logger.error + throw<br/>fail fast]
    Syscall -->|Yes| Code{error.code}
    Code -->|EACCES| Priv[Log: PORT requires elevated privileges<br/>process.exit 1]
    Code -->|EADDRINUSE| InUse[Log: PORT is already in use<br/>process.exit 1]
    Code -->|other| LogThrow
```

There is **no retry mechanism** for listener errors. The deliberate fail-fast policy delegates recovery to the supervisor (PM2 or operator), which is the correct layer for restart decisions. This is consistent with the explicit out-of-scope status of in-application retry logic for bind failures.

#### 4.3.2.4 Process-Level Error Recovery

For `uncaughtException` and `unhandledRejection` events, the handlers in `server.js` lines 186-228 do **not** attempt to keep the process alive. Instead, they log the error and immediately trigger `gracefulShutdown` with the event name as the signal label. The rationale, consistent with Node.js best practices, is that the process state may be corrupted after an uncaught exception and the safe course is to drain in-flight work and exit, letting PM2 spawn a fresh worker.

The flow for process-level errors is:

```mermaid
flowchart TD
    Event{Process Event} -->|uncaughtException| UE[Log error with stack<br/>handler at server.js ~line 200]
    Event -->|unhandledRejection| UR[Log reason and promise<br/>handler at server.js ~line 215]
    UE --> Trigger[Call gracefulShutdown<br/>with event name]
    UR --> Trigger
    Trigger --> StdShutdown[Standard 30s shutdown flow]
```

#### 4.3.2.5 Logger Self-Protection

To prevent recursive failures, the Winston logger is configured with three protective measures (per `src/utils/logger.js`):

- `exitOnError: false` (line 253): the logger never terminates the process, even on handled transport errors.
- Transport error handlers (lines 278-284): transport-level errors are routed to `console.error` rather than back through the logger, breaking potential recursion loops.
- Per-transport `handleExceptions: true` and `handleRejections: true` (lines 159-160, 181-182, 203-204): ensures the logger itself captures process-level errors before signal handlers re-route them.

#### 4.3.2.6 Retry, Fallback, and Notification Summary

The system intentionally avoids in-application retry and fallback mechanisms because there are no external dependencies to retry. The error handling philosophy is summarized below.

| Concern | Mechanism | Rationale |
|---------|-----------|-----------|
| HTTP request errors | Single-pass error middleware | No retryable downstream calls |
| Listener bind errors | Fail-fast `process.exit(1)` | Recovery delegated to supervisor |
| Uncaught exceptions | Graceful shutdown then exit | Process state may be corrupted |
| Unhandled rejections | Graceful shutdown then exit | Same as above |
| Worker crashes | PM2 `autorestart: true` with `restart_delay: 4000ms` | External supervisor responsibility |
| Restart loops | `max_restarts: 10` within `min_uptime: 10s` | Prevents pathological restart cycles |
| Log transport errors | Route to `console.error`, no retry | Prevent recursive logging failures |
| Notification | Structured logs at `error` level → file transport with 30-day retention | Future log aggregation pipeline integration point (per Section 1.2.1) |

### 4.3.3 Summary of Process Flow Coverage

The diagrams and tables in this section comprehensively cover the following process flow requirements:

| Requirement | Coverage Location |
|------------|-------------------|
| High-level system workflow | Section 4.1.1 |
| Detailed process flows per core feature | Sections 4.1.2.1 through 4.1.2.5 |
| Error handling flowcharts | Sections 4.3.2.1 through 4.3.2.5 |
| Integration sequence diagrams | Sections 4.1.3.1, 4.1.3.2, 4.2.3 |
| State transition diagrams | Section 4.3.1.2 |
| Decision points | Section 4.2.1 (table) and embedded in each flowchart |
| Validation rules | Sections 4.2.1.1 through 4.2.1.4 |
| Timing/SLA considerations | Section 4.2.2 |
| Actor/system swimlanes | Section 4.2.3 |
| State management | Section 4.3.1 |
| Retry/fallback mechanisms | Section 4.3.2.6 |

## 4.4 References

#### Files Examined

- `server.js` — HTTP server bootstrap (260 lines), graceful shutdown (`gracefulShutdown` function, lines 138-179), signal handlers (lines 186-228), listener error handler (lines 103-125), and `SHUTDOWN_TIMEOUT` constant
- `src/app.js` — Express application factory (127 lines), 8-stage middleware pipeline registration (lines 49-88), route mounting (line 100), 404 handler (lines 111-115), and error handler registration (line 122)
- `src/routes/index.js` — Route aggregator demonstrating `/health` precedence (line 34) before `/` (line 45)
- `src/routes/health.routes.js` — Liveness handler (`GET /health` lines 45-50) and readiness handler (`GET /health/ready` lines 73-78)
- `src/routes/api.routes.js` — Hello World handler (line 42) preserving backward-compatible response contract
- `src/middleware/errorHandler.js` — 4-argument centralized error middleware (lines 47-94) with environment-aware response shaping and structured logging
- `src/middleware/requestLogger.js` — Morgan factory with environment-aware format selection and `stream.write` bridge to Winston
- `src/middleware/index.js` — Barrel export for `errorHandler` and `requestLogger`
- `src/config/index.js` — Environment loading (lines 25-27), validation rules (lines 39-81), and frozen config export (line 171)
- `src/config/logger.config.js` — Winston level definitions, color palette, and transport configurations
- `src/utils/logger.js` — Winston singleton (311 lines) with console + DailyRotateFile transports, rotation event handlers (lines 260-275), self-protection settings (lines 253, 278-284), and Morgan stream interface (lines 299-308)
- `ecosystem.config.js` — PM2 cluster configuration (232 lines) including `kill_timeout`, `listen_timeout`, `min_uptime`, `max_restarts`, `restart_delay`, and `max_memory_restart` settings
- `package.json` — npm scripts defining all execution modes
- `.env.example` — Environment variable contract template
- `README.md` — Architecture and deployment narratives

#### Folders Explored

- `/` (root) — Bootstrap and configuration files
- `/src` — Application source organized into routes, middleware, config, and utils
- `/src/routes` — Route modules with mandatory mounting order
- `/src/middleware` — Centralized error handler and request logger factory
- `/src/config` — Configuration loader and Winston configuration
- `/src/utils` — Winston singleton logger

#### Technical Specification Sections Referenced

- Section 1.2 SYSTEM OVERVIEW — Primary capabilities, component map, and mandatory middleware ordering
- Section 1.3 SCOPE — In-scope features and environment variable contract
- Section 2.1 FEATURE CATALOG — Feature identifiers F-001 through F-018 referenced throughout flowcharts
- Section 2.3 FEATURE RELATIONSHIPS — Dependency map, integration points, and middleware ordering constraint
- Section 2.4 IMPLEMENTATION CONSIDERATIONS — Performance, scalability, security, and timing constraints
- Section 3.5 DATABASES & STORAGE — Confirmation of no database, no cache, file-based log persistence only
- Section 3.6 DEVELOPMENT & DEPLOYMENT — PM2 configuration details, environment contract, and shutdown coordination

# 5. System Architecture

## 5.1 HIGH-LEVEL ARCHITECTURE

### 5.1.1 System Overview

#### 5.1.1.1 Architectural Style and Rationale

The `hello_world` service implements a **layered monolithic HTTP service** organized around the **Application Factory pattern**. The system is composed in-process from four cleanly separated tiers — Bootstrap, Application, Middleware, and Support — and ships a single deployable artifact that PM2 replicates across CPU cores in cluster mode. The decision to adopt a monolithic style rather than a microservices or serverless decomposition is deliberate and grounded in the system's properties: there is no domain business logic to partition, no inter-service collaboration to orchestrate, and no scale boundary distinct from "one worker per core."

The Application Factory pattern, implemented in `src/app.js`, separates application composition (Express instance assembly, middleware registration, route mounting) from HTTP listener lifecycle (housed in `server.js`). This boundary is the foundational design decision of the system, because it allows the Express application to be imported, instrumented, and exercised by future integration tests without binding to a TCP port. The factory is the canonical idiom for testable Node.js services and is preserved here as the seam through which testing and additional bootstrap orchestration will be introduced.

The runtime targets **Node.js ≥18.0.0** (per the `engines` field in `package.json`) and uses **CommonJS** modules (`require`/`module.exports`). This pairing aligns with the maturity baseline of the Express 4.x ecosystem and the LTS support horizon of Node 18, and avoids the invasive refactoring required to migrate dynamic `require()` patterns to ECMAScript Modules.

#### 5.1.1.2 Key Architectural Principles and Patterns

The architecture embodies the following nine principles, each observable directly in the source code:

- **Application Factory Separation**: `src/app.js` exports a configured Express instance; `server.js` owns listener binding, signal registration, and `process.exit` semantics.
- **Singleton Composition**: The Winston logger in `src/utils/logger.js` is instantiated once and shared module-scoped across all consumers. The Express application and HTTP server are likewise per-worker singletons.
- **Barrel Export Pattern**: `src/middleware/index.js` and `src/routes/index.js` aggregate sub-modules behind clean import surfaces, insulating consumers from internal restructuring.
- **Strict Middleware Chain**: The 8-stage Express pipeline registered in `src/app.js` is an architectural constraint, not a stylistic preference. Helmet first, error handler last; intermediate stages have a documented rationale for their position.
- **Immutable Runtime Configuration**: The configuration object exported by `src/config/index.js` is frozen via `Object.freeze()` immediately after validation, preventing any downstream mutation.
- **Fail-Fast Bootstrap**: Invalid `PORT` or `NODE_ENV` values cause `validateConfig` to throw; HTTP listener errors (`EACCES`, `EADDRINUSE`) trigger `process.exit(1)`. Recovery responsibility is explicitly delegated to the PM2 supervisor.
- **Graceful Shutdown via Single Funnel**: Four distinct trigger events (SIGTERM, SIGINT, `uncaughtException`, `unhandledRejection`) all flow through a single `gracefulShutdown(signal)` function in `server.js` with an idempotency guard and a 30-second timeout.
- **12-Factor Configuration**: Environment variables loaded from a gitignored `.env` file via `dotenv` are the sole configuration mechanism. There are no configuration files committed to the repository.
- **Per-Worker Statelessness**: No worker maintains state that another worker would need. This is what enables PM2 `instances: 'max'` to scale linearly across CPU cores without any synchronization machinery.

#### 5.1.1.3 System Boundaries and Major Interfaces

The service exposes a deliberately small surface area. The boundaries are as follows:

**Inbound Interfaces**:
- HTTP requests on the configured TCP port (default `3000`)
- POSIX signals (SIGTERM, SIGINT) for lifecycle control
- Environment variables loaded from `.env` via `dotenv`

**Outbound Interfaces**:
- stdout/stderr writes (always active)
- Filesystem writes to the `logs/` directory (when `NODE_ENV=production` or `LOG_TO_FILE=true`)

**Excluded Interfaces** (deliberately absent):
- Database connections (no persistence layer)
- Outbound HTTP/HTTPS calls (no third-party API clients)
- Message queue or event broker participation
- Service mesh sidecars or proxies

### 5.1.2 Core Components Table

The system is organized into twelve principal components arranged across four architectural tiers. The table below summarizes each component's role and the chief considerations governing its implementation. Key dependencies are detailed separately in Section 5.2.

| Component | Primary Responsibility | Integration Points |
|-----------|------------------------|-----------------------|
| Server Bootstrap (`server.js`) | HTTP server lifecycle, signal handling, graceful shutdown, process error handlers | Spawned by PM2 or `npm start`; consumes `src/app`, `src/config`, `src/utils/logger` |
| Application Factory (`src/app.js`) | Express composition, 8-stage middleware pipeline, route mounting | Imported by `server.js`; consumes `helmet`, `cors`, `compression`, `morgan`, routes and middleware barrels |
| Route Aggregator (`src/routes/index.js`) | Mounts `/health` router then root `/` router | Consumed by `src/app.js`; aggregates `health.routes.js` and `api.routes.js` |
| API Routes (`src/routes/api.routes.js`) | `GET /` returns `Hello, World!\n` as `text/plain` | Mounted via route aggregator |
| Health Routes (`src/routes/health.routes.js`) | `GET /health` liveness, `GET /health/ready` readiness | Mounted via route aggregator; consumed by load balancers and orchestrators |
| Configuration Loader (`src/config/index.js`) | Environment loading, validation, frozen config export | Consumed by `server.js`, `src/utils/logger.js`, indirectly by `src/app.js` |
| Logger Configuration (`src/config/logger.config.js`) | Static Winston configuration bundle (levels, colors, formats, transports) | Consumed by `src/utils/logger.js` |
| Error Handler (`src/middleware/errorHandler.js`) | Centralized 4-argument error middleware with environment-aware responses | Last middleware in pipeline; consumes Winston singleton |
| Request Logger (`src/middleware/requestLogger.js`) | Morgan factory piped to Winston via `stream` interface | Registered as stage 6 of middleware pipeline |
| Middleware Index (`src/middleware/index.js`) | Barrel re-export of error handler and request logger | Imported by `src/app.js` |
| Logger Singleton (`src/utils/logger.js`) | Winston instance with console transport and optional daily-rotating file transports | Module-scoped singleton shared across the entire codebase |
| PM2 Ecosystem (`ecosystem.config.js`) | Cluster mode configuration, environment-specific blocks, log file paths | Consumed by PM2 supervisor only; never required by application code |

Critical considerations and key dependencies for each component are elaborated in Section 5.2.

### 5.1.3 Data Flow Description

#### 5.1.3.1 Primary Data Flows

The system has three distinct data flows: the **request/response flow**, the **logging flow**, and the **configuration hydration flow**. All three are in-process; none cross network boundaries.

**Request/Response Flow.** When an HTTP request arrives, it traverses the eight-stage middleware pipeline in `src/app.js` in deterministic order. Helmet attaches security headers, CORS evaluates the origin, compression registers a response wrapper, `express.json()` and `express.urlencoded({extended: true})` parse the body (when present), Morgan captures the request line for logging, and finally the request reaches the route aggregator. The aggregator first attempts to match the `/health` prefix; on miss, it falls through to the root API router. A matched handler synchronously composes and sends the response. If no route matches, the 404 handler synthesizes an `Error` with `statusCode = 404` and forwards it via `next(error)` to the centralized error handler, which performs structured logging and emits an environment-aware JSON error response. The pipeline terminates with the response being flushed to the client (compression applied by the wrapper installed at stage 3).

**Logging Flow.** Morgan formats each HTTP request line using the `combined` format in production or the `dev` format otherwise, then forwards the formatted string to `logger.stream.write` exposed by the Winston singleton. The stream interface trims the trailing newline and invokes `logger.http(message)`, which routes the message through the Winston pipeline: format application (JSON in production, colorized pretty-print in development), severity filtering, and fan-out to the console transport and (when `LOG_TO_FILE=true` or `NODE_ENV=production`) to two daily-rotating file transports — one combined log and one error-only log. Application code logging (e.g., from the error handler and bootstrap routines) follows the same Winston path, bypassing Morgan.

**Configuration Hydration Flow.** On process spawn, `server.js` line 29 calls `dotenv.config()` before any other `require`. When `src/config/index.js` is subsequently loaded, it invokes `dotenv.config()` again with an absolute path resolved from `process.cwd()`. The second call is idempotent because `dotenv` does not overwrite existing `process.env` values. Three explicit variables are read (`PORT`, `NODE_ENV`, `LOG_LEVEL`) plus the implicit `LOG_TO_FILE`. `validateConfig` enforces structural invariants — PORT integer in range 0–65535, NODE_ENV matching `/^[a-zA-Z0-9_-]+$/`, LOG_LEVEL in a fixed seven-element set — and the resulting object is frozen.

#### 5.1.3.2 Integration Patterns and Protocols

The system uses three integration patterns internally:

- **Synchronous Function Call**: Express middleware invokes the next handler via `next()`; all in-process module interactions follow this pattern.
- **Stream Adapter**: Morgan's text output is adapted to Winston's structured logging via the `logger.stream.write` callback in `src/utils/logger.js`. This is the only stream-style integration in the system.
- **Signal-Based Lifecycle**: POSIX signals from PM2, Docker, Kubernetes, or operators trigger graceful shutdown via `process.on('SIGTERM'|'SIGINT', gracefulShutdown)`.

The only network protocol in use is **HTTP/1.1 over TCP**, served by the standard Node.js `http` module that Express wraps.

#### 5.1.3.3 Data Transformation Points

The system performs minimal data transformation, by design. The notable transformation points are:

- **Body Parsing** (stages 4–5): JSON and URL-encoded request bodies are parsed by `express.json()` and `express.urlencoded({extended: true})` into JavaScript objects attached to `req.body`. Neither parser is exercised by the current `GET /` workflow but both are present as architectural stubs for future endpoints.
- **Response Compression** (stage 3): The `compression` middleware applies gzip/deflate compression to responses exceeding the default ~1KB threshold.
- **Morgan Formatting** (stage 6): The request is rendered as a single-line log entry in `combined` or `dev` format.
- **Winston Formatting**: Log messages are rendered either as colorized human-readable text (development) or as structured JSON (production).
- **Error Response Construction**: The error handler transforms `Error` objects into JSON payloads, masking 5xx details in production.

#### 5.1.3.4 Data Stores and Caches

The system has **no databases, no caches, no session stores, and no in-memory shared state**. The only durable persistence is the rotating log file set in the `logs/` directory:

| Persistence Point | Path Pattern | Retention |
|-------------------|--------------|-----------|
| Combined application log | `logs/combined-YYYY-MM-DD.log` | 14 days, gzipped after rotation |
| Error-level log | `logs/error-YYYY-MM-DD.log` | 30 days, gzipped after rotation |
| PM2 stdout | `logs/out.log` | Operator-controlled via PM2 |
| PM2 stderr / merged | `logs/error.log`, `logs/combined.log` | Operator-controlled via PM2 |

Per `src/utils/logger.js`, each rotating transport applies a 20MB size cap that triggers rotation independently of the daily boundary. The absence of an application cache is a deliberate architectural choice (see Section 5.3.4); HTTP-level cache control is delegated to upstream infrastructure such as load balancers and CDNs.

### 5.1.4 External Integration Points

The system has **no vendor-specific external service integrations**. It instead exposes and consumes a small set of **standardized, vendor-agnostic integration contracts** that allow it to participate in conventional enterprise operational tooling without coupling to any specific provider.

| System Name | Integration Type | Data Exchange Pattern | Protocol/Format |
|-------------|------------------|----------------------|-----------------|
| Load Balancers / Orchestrators | Liveness probe | Request/response polling | HTTP `GET /health` → JSON `{status:"ok", timestamp:<ISO8601>}` |
| Kubernetes-style Orchestrators | Readiness probe | Request/response polling | HTTP `GET /health/ready` → JSON `{status:"ready", timestamp:<ISO8601>}` |
| PM2 Supervisor | Process management | Out-of-band configuration + signal control | `ecosystem.config.js` + SIGTERM/SIGKILL |
| Future Log Aggregator (ELK, CloudWatch, etc.) | Log sink (file tail) | File watching | JSON lines in `logs/combined-*.log`, `logs/error-*.log` |
| Configuration Management | Secret/config injection | File mount or environment injection | `.env` file via dotenv, KEY=VALUE format |
| Operating System / Init Systems | Lifecycle control | Signal delivery | POSIX signals (SIGTERM, SIGINT) |

The following service categories are **explicitly out of scope** and not integrated: authentication providers (Auth0, Okta, Cognito), cloud platform SDKs (AWS, GCP, Azure), APM vendors (DataDog, New Relic, Dynatrace), message queues (Kafka, RabbitMQ, SQS), secrets managers (Vault, AWS Secrets Manager), service mesh sidecars (Istio, Linkerd), and any external HTTP APIs. SLA requirements for the exposed contracts are addressed in Section 5.4.5.

---

## 5.2 COMPONENT DETAILS

This section elaborates each architectural tier in turn, identifying purpose, technologies, key interfaces, persistence requirements, and scaling considerations for each component family.

### 5.2.1 Bootstrap Layer

The Bootstrap Layer is responsible for process initialization, HTTP listener lifecycle, and graceful shutdown coordination. It consists of two artifacts: `server.js` (the executable entry point) and `ecosystem.config.js` (the PM2 supervisor configuration).

#### 5.2.1.1 Server Bootstrap (`server.js`)

**Purpose and Responsibilities.** `server.js` is the executable entry point and the sole owner of `process.exit`. It performs the following responsibilities in strict order:

1. Loads environment variables via `dotenv.config()` before any other `require`.
2. Loads the configuration loader (`src/config`), which validates and freezes runtime configuration.
3. Loads the Winston logger singleton.
4. Imports the configured Express application from `src/app`.
5. Invokes `app.listen(PORT)` and registers an `error` handler on the returned server instance.
6. Registers signal handlers for SIGTERM and SIGINT.
7. Registers process-level handlers for `uncaughtException` and `unhandledRejection`.
8. Defines and exposes the `gracefulShutdown(signal)` function.

**Technologies and Frameworks.** Standard Node.js `process` and `http` APIs (via Express); `dotenv` for environment loading.

**Key Interfaces and APIs.** Internal-only. The module does not export anything consumed by other application code; it is invoked exclusively as a process entry point. Its external interface is the set of POSIX signals it accepts and the HTTP port it binds.

**Data Persistence Requirements.** None. The module is purely orchestrational. The only persistent side effect is the log lines it emits.

**Scaling Considerations.** Each PM2 worker is an independent `server.js` execution. There is no cross-worker coordination, no leader election, and no shared state. Scaling is purely horizontal by adding workers, which PM2 handles via `instances: 'max'`.

#### 5.2.1.2 PM2 Ecosystem (`ecosystem.config.js`)

**Purpose and Responsibilities.** Declarative configuration consumed by the PM2 process supervisor. Defines cluster mode, restart policies, memory limits, signal timeouts, environment-specific overrides, and log file paths.

**Key Configuration Surface.** The configuration encodes the following operational policies:

| Setting | Value | Purpose |
|---------|-------|---------|
| `exec_mode` | `'cluster'` | Enables Node.js cluster module for CPU parallelism |
| `instances` | `'max'` | One worker per CPU core |
| `max_memory_restart` | `'1G'` | Memory leak protection |
| `min_uptime` | `'10s'` | Window during which restarts count against the restart budget |
| `max_restarts` | `10` | Prevents pathological restart loops |
| `restart_delay` | `4000` ms | Backoff between restart attempts |
| `kill_timeout` | `5000` ms | Grace period before SIGKILL (note: shorter than app's 30s shutdown) |
| `listen_timeout` | `8000` ms | Maximum time allotted to bind the listening port |
| `merge_logs` | `true` | All workers append to shared log files |
| `source_map_support` | `true` | Resolves stack traces against transpiled sources |
| `instance_var` | `'NODE_APP_INSTANCE'` | Exposes a unique instance ID to each worker |

**Scaling Considerations.** The cluster mode supervisor performs round-robin load balancing across workers at the OS level. The asymmetry between PM2's `kill_timeout` (5s) and the application's `SHUTDOWN_TIMEOUT` (30s) is intentional and documented: under normal operation, the application drains within seconds; PM2's SIGKILL is the safety net for a worker that has hung beyond its own timeout budget.

### 5.2.2 Application Composition Layer

#### 5.2.2.1 Application Factory (`src/app.js`)

**Purpose and Responsibilities.** Composes the Express application: instantiates the app, registers the eight-stage middleware pipeline in strict order, mounts the route aggregator at `/`, registers the 404 handler, and finally registers the centralized error handler. Exports the configured application instance.

**Technologies and Frameworks.** Express 4.21.x, Helmet 8.x, CORS 2.8.x, Compression 1.7.x, Morgan 1.10.x.

**Key Interfaces and APIs.** Exports a fully configured `express.Application` instance via `module.exports = app`. Consumed exclusively by `server.js`.

**Middleware Pipeline (Hard-Ordered).** The pipeline order is a binding architectural constraint:

| Stage | Middleware | Purpose | Rationale for Position |
|-------|-----------|---------|------------------------|
| 1 | `helmet()` | CSP, HSTS, X-Frame-Options, etc. | Must run first so headers apply to every response, including errors |
| 2 | `cors()` | Cross-Origin Resource Sharing | Must precede route handlers; currently wildcard |
| 3 | `compression()` | gzip/deflate response wrapper | Must register before any handler that writes a response |
| 4 | `express.json()` | JSON body parsing | Must precede route handlers reading `req.body` |
| 5 | `express.urlencoded({extended: true})` | Form body parsing | Must precede route handlers reading `req.body` |
| 6 | Morgan via `requestLogger` | HTTP access logging | After parsing, before routes, to capture every request |
| 7 | Route aggregator (`/`) | Route matching and dispatch | Final productive stage before fallthrough |
| 8 | 404 handler + Error handler | Catch-all and error funnel | Must be last; error handler must have 4-arg signature |

**Scaling Considerations.** The application module is loaded once per worker; the configured `app` instance is effectively immutable after construction.

#### 5.2.2.2 Route Aggregator (`src/routes/index.js`)

**Purpose and Responsibilities.** Creates an `express.Router()` instance and mounts the health router at `/health` followed by the API router at `/`. The mount order is mandatory: because Express matches routes in registration order, mounting `/health` first guarantees that liveness and readiness probes remain reachable as the API expands.

**Key Interfaces.** Exports the configured router; consumed by `src/app.js` via `app.use('/', routes)`.

#### 5.2.2.3 API Routes (`src/routes/api.routes.js`)

**Purpose and Responsibilities.** Handles `GET /` by responding with HTTP 200, content-type `text/plain`, body `Hello, World!\n`. The handler is synchronous, stateless, and side-effect-free. Sub-millisecond response time is the implicit performance target.

**Backward-Compatibility Contract.** The exact response body (`Hello, World!\n`) preserves byte-for-byte parity with the original five-line `server.js` that this codebase migrated from.

#### 5.2.2.4 Health Routes (`src/routes/health.routes.js`)

**Purpose and Responsibilities.** Provides two endpoints:

- `GET /health` → `200 application/json` with `{status: "ok", timestamp: <ISO8601>}` for liveness probing.
- `GET /health/ready` → `200 application/json` with `{status: "ready", timestamp: <ISO8601>}` for readiness probing.

Both handlers are synchronous and **perform no dependency checks** — consistent with the no-database, no-cache architecture. Adding dependency checks would be a future change scoped to a system that introduces dependencies.

**Scaling Considerations.** Designed to support high-frequency probing (sub-second polling intervals) from load balancers and Kubernetes-style readiness gates.

### 5.2.3 Middleware Layer

#### 5.2.3.1 Centralized Error Handler (`src/middleware/errorHandler.js`)

**Purpose and Responsibilities.** Acts as the terminal sink for every error propagated via `next(err)` from anywhere in the middleware pipeline or route handlers. Responsibilities:

1. Resolve the status code: `err.statusCode || err.status || 500`.
2. Emit a single structured `logger.error('Error occurred', {...})` call capturing `message`, `stack`, `statusCode`, `method`, `url: req.originalUrl`, `timestamp`, `ip: req.ip`, and `userAgent`.
3. Construct an environment-aware response:
   - **Production**: `{status: 'error', message: statusCode >= 500 ? 'Internal server error' : err.message}` — masks 5xx details to prevent information disclosure.
   - **Development**: `{status: 'error', message, stack, statusCode, code?, details?}` — full diagnostic visibility.
4. Emit `res.status(statusCode).json(errorResponse)`.

**Signature Requirement.** The 4-argument signature `(err, req, res, next)` is mandatory for Express to recognize the function as an error-handling middleware.

#### 5.2.3.2 Request Logger (`src/middleware/requestLogger.js`)

**Purpose and Responsibilities.** Constructs a Morgan instance configured with a format string driven by `NODE_ENV` (`combined` in production, `dev` otherwise) and routes its output to the Winston singleton via the `stream` option. The `stream.write` callback trims the trailing newline before forwarding the line to `logger.http()`, producing a uniform log severity layer for HTTP access events.

#### 5.2.3.3 Middleware Index (`src/middleware/index.js`)

**Purpose and Responsibilities.** Barrel re-export of the error handler and request logger. Insulates `src/app.js` from internal middleware restructuring.

### 5.2.4 Support Layer

#### 5.2.4.1 Configuration Loader (`src/config/index.js`)

**Purpose and Responsibilities.**

1. Re-invokes `dotenv.config()` with an absolute path computed from `process.cwd()` (idempotent — does not overwrite existing `process.env` values).
2. Builds a configuration object from `process.env` with the following defaults: `port: 3000`, `nodeEnv: 'development'`, `logLevel: 'info'`, plus derived flags `isProduction` and `isDevelopment`.
3. Validates the configuration:
   - **PORT**: must be an integer in `[0, 65535]`; throws on violation.
   - **NODE_ENV**: must match `/^[a-zA-Z0-9_-]+$/`; throws on violation.
   - **LOG_LEVEL**: must be in `{error, warn, info, http, verbose, debug, silly}`; warns and silently defaults to `info` on violation (does not throw).
   - Production additionally warns if `PORT` or `LOG_LEVEL` is not explicitly set.
4. Calls `Object.freeze(config)` and exports the frozen instance.

**Key Interfaces.** Exports a frozen object consumed by `server.js`, `src/utils/logger.js`, and indirectly by `src/app.js` (which reads `process.env.NODE_ENV` directly).

#### 5.2.4.2 Logger Configuration (`src/config/logger.config.js`)

**Purpose and Responsibilities.** Provides static configuration constants for the Winston logger: custom log level hierarchy, console color mapping, file rotation policy parameters, and format strings. The module is data-only; it performs no I/O.

#### 5.2.4.3 Logger Singleton (`src/utils/logger.js`)

**Purpose and Responsibilities.** Constructs and exports the application-wide Winston logger.

**Custom Log Levels (severity ascending)**:

```
error: 0
warn:  1
info:  2
http:  3   ← used by Morgan integration
debug: 4
```

**Format Strategy.**

- **Development**: timestamp + colorize(all: true) + printf producing `"YYYY-MM-DD HH:mm:ss [level]: message {metadata}"`.
- **Production**: timestamp + `winston.format.json()` producing structured JSON for downstream aggregation.

**Transports.**

| Transport | Activation | Configuration |
|-----------|------------|---------------|
| Console | Always | `handleExceptions: true`, `handleRejections: true` |
| Combined daily rotation | Production OR `LOG_TO_FILE=true` | `combined-%DATE%.log`, 20MB cap, 14d retention, gzipped |
| Error-only daily rotation | Production OR `LOG_TO_FILE=true` | `error-%DATE%.log`, `level: 'error'`, 20MB cap, 30d retention, gzipped |

**Self-Protection.** `exitOnError: false` and transport-level error handlers that route to `console.error` together prevent recursive logging failures. Custom level colors are registered with `winston.addColors(colors)` before logger construction.

**Stream Adapter.** Exposes `logger.stream.write(message)` for Morgan integration; trims the trailing newline and forwards via `logger.http(message.trim())`.

### 5.2.5 Component Interaction Diagram

The diagram below visualizes the dependency graph among the twelve principal components and the four architectural tiers.

```mermaid
flowchart TB
    subgraph BootstrapTier["Bootstrap Layer"]
        SVR[server.js<br/>HTTP Lifecycle]
        ECO[ecosystem.config.js<br/>PM2 Cluster Manager]
    end

    subgraph AppTier["Application Layer"]
        APP[src/app.js<br/>Express Factory]
        RIDX[src/routes/index.js<br/>Route Aggregator]
        ARTS[src/routes/api.routes.js<br/>GET /]
        HRTS[src/routes/health.routes.js<br/>GET /health, /health/ready]
    end

    subgraph MWTier["Middleware Layer"]
        MIDX[src/middleware/index.js<br/>Barrel Export]
        EH[errorHandler.js<br/>Centralized Errors]
        RL[requestLogger.js<br/>Morgan + Winston Adapter]
    end

    subgraph SupportTier["Support Layer"]
        CFG[src/config/index.js<br/>Env Loader and Validator]
        LCFG[src/config/logger.config.js<br/>Winston Config Constants]
        LOG[src/utils/logger.js<br/>Winston Singleton]
    end

    ECO -->|spawns workers| SVR
    SVR -->|imports| APP
    SVR -->|imports| CFG
    SVR -->|imports| LOG
    APP -->|uses| MIDX
    APP -->|mounts| RIDX
    MIDX --> EH
    MIDX --> RL
    RIDX --> HRTS
    RIDX --> ARTS
    RL -->|writes via stream| LOG
    EH -->|writes via| LOG
    LOG -->|configured by| LCFG
    LOG -->|level from| CFG
```

### 5.2.6 State Transition Diagram

A worker process traverses a small but well-defined state machine from spawn to termination. The diagram captures every observable state and the events that drive transitions.

```mermaid
stateDiagram-v2
    [*] --> Bootstrap: Process spawned by PM2 or npm start
    Bootstrap --> Configuring: dotenv loaded
    Configuring --> Initializing: Config validated and frozen
    Initializing --> Listening: app.listen success
    Initializing --> CrashedOnBind: EACCES or EADDRINUSE
    CrashedOnBind --> [*]: process.exit(1)
    Listening --> Serving: First request received
    Serving --> Serving: Concurrent requests
    Listening --> ShuttingDown: SIGTERM or SIGINT
    Serving --> ShuttingDown: SIGTERM or SIGINT
    Serving --> ShuttingDown: uncaughtException
    Serving --> ShuttingDown: unhandledRejection
    ShuttingDown --> Drained: server.close success within 30s
    ShuttingDown --> ForceExit: SHUTDOWN_TIMEOUT elapsed
    Drained --> [*]: process.exit(0)
    ForceExit --> [*]: process.exit(1)
```

### 5.2.7 Sequence Diagram: Request Lifecycle

The sequence diagram below traces a successful `GET /` request through the eight-stage middleware pipeline. The same pipeline is used for health endpoints with only the dispatched handler differing.

```mermaid
sequenceDiagram
    autonumber
    participant Client
    participant Server as server.js HTTP Listener
    participant Pipeline as src/app.js Middleware Chain
    participant Routes as routes/index.js Aggregator
    participant Handler as api.routes.js Hello Handler
    participant Morgan as Morgan Stage 6
    participant Logger as Winston Singleton

    Client->>Server: GET /
    Server->>Pipeline: Dispatch into middleware chain
    Pipeline->>Pipeline: Stage 1 Helmet attaches security headers
    Pipeline->>Pipeline: Stage 2 CORS evaluates origin
    Pipeline->>Pipeline: Stage 3 Compression installs response wrapper
    Pipeline->>Pipeline: Stages 4-5 Body parsers no-op for GET
    Pipeline->>Morgan: Stage 6 capture request line
    Morgan->>Logger: stream.write trims newline
    Logger-->>Morgan: ack at http level
    Pipeline->>Routes: Stage 7 route match attempt
    Routes->>Routes: Try /health prefix -> miss
    Routes->>Handler: Match GET / on root router
    Handler->>Handler: res.status(200).type(text/plain)
    Handler-->>Pipeline: res.send Hello World
    Pipeline-->>Server: Response with compression applied
    Server-->>Client: 200 text/plain Hello, World!
```

### 5.2.8 Sequence Diagram: Graceful Shutdown

The shutdown sequence demonstrates how four distinct trigger events funnel through a single idempotent function and how the 30-second timeout interacts with the connection drain.

```mermaid
sequenceDiagram
    autonumber
    participant Trigger as Signal or Process Event
    participant Server as server.js
    participant GS as gracefulShutdown(signal)
    participant HTTP as Node http Server
    participant Logger as Winston Singleton
    participant Proc as process

    Trigger->>Server: SIGTERM / SIGINT / uncaughtException / unhandledRejection
    Server->>GS: Invoke gracefulShutdown(signal)
    GS->>GS: Check isShuttingDown flag
    alt Already shutting down
        GS-->>Server: Return early (idempotent)
    else First entry
        GS->>GS: Set isShuttingDown = true
        GS->>Logger: log "Received signal, starting shutdown"
        GS->>HTTP: server.close(callback)
        GS->>GS: Start 30s SHUTDOWN_TIMEOUT timer
        HTTP-->>HTTP: Stop accepting new connections
        HTTP-->>HTTP: Drain in-flight requests
        alt Drain completes before timeout
            HTTP->>GS: close callback success
            GS->>Logger: log "Server closed successfully"
            GS->>Proc: process.exit(0)
        else Timeout elapses first
            GS->>Logger: log forced shutdown
            GS->>Proc: process.exit(1)
        end
    end
```

---

## 5.3 TECHNICAL DECISIONS

### 5.3.1 Architecture Style Decisions

The selection of a layered monolithic style with the Application Factory pattern reflects a deliberate evaluation of alternatives against the system's requirements: zero domain business logic, zero external dependencies, and the need for testability and operational robustness.

| Decision | Rejected Alternative | Rationale |
|----------|---------------------|-----------|
| Layered Monolith | Microservices | No domain logic to decompose; introducing service boundaries would increase operational complexity with zero functional benefit |
| Application Factory (app + server split) | Single-file server | The factory boundary is the canonical seam for integration testing without TCP port binding |
| PM2 Cluster Mode | Single-process | Multi-core utilization with linear scaling; PM2 acts as supervisor and load balancer |
| CommonJS Modules | ECMAScript Modules | CJS aligns with the Express 4.x ecosystem maturity baseline and avoids invasive refactoring |
| In-process composition | Containerized sidecars | The codebase has no need for sidecar isolation; in-process composition is simpler and faster |

### 5.3.2 Communication Pattern Choices

The system uses three communication patterns and explicitly rejects several others. The chosen patterns are aligned with the system's synchronous, request/response nature.

| Pattern | Used? | Rationale |
|---------|-------|-----------|
| Synchronous HTTP request/response | Yes | The only inbound interface is HTTP; responses are constructed synchronously |
| In-process function call (middleware chain) | Yes | Express middleware is the canonical synchronous chain |
| Signal-based lifecycle (POSIX) | Yes | Industry-standard mechanism for orchestrator-to-process lifecycle control |
| Async messaging (queues, pub/sub) | No | No background work or event distribution requirements exist |
| RPC (gRPC, JSON-RPC) | No | No inter-service communication |
| WebSockets / Server-Sent Events | No | No streaming or push requirements |
| Webhooks (outbound) | No | No external systems to notify |

### 5.3.3 Data Storage Solution Rationale

The system has **no database** and **no persistent application state**. The rationale is foundational: the application maintains no domain entities, no user-specific data, no session state, and no audit trail beyond log files.

| Storage Need | Mechanism | Rationale |
|--------------|-----------|-----------|
| Runtime configuration | Frozen object built from environment variables | 12-factor compliance; immutability prevents accidental drift |
| Process-local state | Module-scoped singletons (logger, app, server) | Per-worker isolation; no synchronization required |
| Inter-request state | None | Every request is fully self-contained |
| Cross-worker state | None | Statelessness enables linear horizontal scaling |
| Forensic and audit data | Rotating log files in `logs/` | 14d combined, 30d error retention; satisfies operational visibility without a database |

Introducing a database would constitute a fundamental architectural change: it would introduce a new failure mode (connection failures), require connection pooling, mandate health-check augmentation in the readiness endpoint, and break the linear horizontal scaling property. The current design explicitly defers this decision until a domain use case justifies the operational overhead.

### 5.3.4 Caching Strategy Justification

The system implements **no application-level caching**. This is a deliberate architectural decision with the following rationale:

- **No expensive computations**: Every handler is constant-time and side-effect-free.
- **No external data sources**: There is nothing to cache because there are no upstream calls.
- **No session state**: There is no per-user data that would warrant caching.
- **HTTP cache control delegated upstream**: Cache headers (Cache-Control, ETag, etc.) are appropriate concerns for upstream load balancers and CDNs when caching policies are warranted; the application emits no such headers by default.

If a caching need arises (e.g., the introduction of an upstream data source), the appropriate intervention point will be a new middleware stage inserted between stage 3 (compression) and stage 4 (body parsing), or — for HTTP-level caching — a configuration tier at the load balancer.

### 5.3.5 Security Mechanism Selection

Security mechanisms are limited to what is appropriate for an unauthenticated, publicly addressable HTTP service that returns static content. The choices and their justifications are:

| Mechanism | Implementation | Rationale |
|-----------|----------------|-----------|
| HTTP security headers | Helmet middleware (stage 1) | Industry-standard defense-in-depth: CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy |
| Cross-origin policy | CORS middleware (stage 2) | Browser-side enforcement; currently configured permissively, hardenable per-deployment |
| Information disclosure prevention | Error handler masks 5xx details in production | Prevents stack trace leakage to clients |
| Input parsing safety | `express.json()` and `express.urlencoded({extended: true})` with default size limits | Bounded body parsing prevents trivial DoS via oversized payloads |
| Secret management | `.env` file gitignored; environment variables only | 12-factor compliance; no secrets in source control |
| Process privilege | Bind error on `EACCES` → fail-fast exit | Encourages non-privileged-port operation under PM2 |

**Authentication and authorization** are deliberately **out of scope** for this iteration. The system has no protected resources. The introduction of auth would be a non-trivial change: it would add a new middleware layer between CORS and body parsing, require token-validation infrastructure, and likely necessitate the addition of an external identity provider integration — none of which are needed for the current feature set.

### 5.3.6 Architecture Decision Records (ADRs)

The table below records the system's foundational architectural decisions in compact ADR form. Each row captures the context, the decision, and the primary consequence.

| ADR | Decision | Consequence |
|-----|----------|-------------|
| ADR-001 | Separate `server.js` from `src/app.js` (Application Factory) | Enables import-based testing without listener; adds one file to the bootstrap path |
| ADR-002 | Strict 8-stage middleware ordering as a hard constraint | Predictable security/error behavior; reordering requires architectural review |
| ADR-003 | Freeze the runtime configuration object | Prevents accidental mutation; new configuration keys require a coordinated change |
| ADR-004 | Single `gracefulShutdown` funnel for all shutdown triggers | Idempotent shutdown; uniform behavior across operator, container, and runtime errors |
| ADR-005 | PM2 `kill_timeout: 5s` paired with app `SHUTDOWN_TIMEOUT: 30s` | App is expected to drain quickly; PM2 SIGKILL is a safety net, not the primary path |
| ADR-006 | Daily-rotating gzipped log files (combined 14d, error 30d) | Disk-bounded log storage with longer error retention for forensics |
| ADR-007 | JSON logs in production, colorized in development | Machine-ingestible in production; developer-friendly locally |
| ADR-008 | Mount `/health` router before `/` router | Probes remain reachable regardless of API expansion |
| ADR-009 | No in-application retry logic | Recovery delegated to PM2 supervisor; no transient dependency to retry |
| ADR-010 | No database, cache, or session store | Linear horizontal scaling; statelessness is a positive architectural property |

The decision tree below illustrates the cascade of architectural choices triggered by the system's defining property — the absence of external dependencies.

```mermaid
flowchart TD
    Start{Does the system have<br/>external dependencies?}
    Start -->|No| NoState[State is per-request only]
    Start -->|Yes - hypothetical| WithDeps[Add connection pooling,<br/>retry, health checks]
    NoState --> NoCache{Need to cache<br/>computed values?}
    NoCache -->|No - all handlers are O(1)| NoCacheLayer[Skip application cache]
    NoCacheLayer --> NoDB{Need to persist<br/>domain entities?}
    NoDB -->|No| StatelessApp[Stateless application]
    StatelessApp --> Cluster{Need multi-core<br/>throughput?}
    Cluster -->|Yes| PM2Cluster[PM2 cluster mode<br/>instances: max]
    PM2Cluster --> Scaling[Linear horizontal scaling]
    Scaling --> Health{Need health<br/>probes?}
    Health -->|Yes| StaticHealth[Static /health and /health/ready<br/>no dependency checks]
    StaticHealth --> Done([Architecture complete])
```

---

## 5.4 CROSS-CUTTING CONCERNS

### 5.4.1 Monitoring and Observability Approach

Observability is achieved through three signals: **structured logs**, **health probes**, and **PM2 process metrics**. The system intentionally omits APM agents, distributed tracing libraries, and metric exporters; the design assumption is that observability vendors will be integrated downstream via log ingestion rather than via in-process SDKs.

| Signal | Mechanism | Consumer |
|--------|-----------|----------|
| Application logs | Winston with rotating file transports | Future log aggregator (ELK, CloudWatch, etc.) |
| HTTP access logs | Morgan piped to Winston at `http` level | Same as application logs |
| Liveness | `GET /health` returning 200 JSON | Load balancers, container runtimes |
| Readiness | `GET /health/ready` returning 200 JSON | Kubernetes-style orchestrators |
| Process metrics | PM2 supervisor (CPU, memory, restarts) | `pm2 monit`, `pm2 logs`, external PM2 dashboards |

**Explicitly out of scope**: distributed tracing (OpenTelemetry, Zipkin, Jaeger), in-process metrics exporters (Prometheus client, statsd), APM agents (DataDog, New Relic, Dynatrace). These can be added later via Winston transports or by adding middleware without invalidating the existing architecture.

### 5.4.2 Logging and Tracing Strategy

#### 5.4.2.1 Logging Architecture

The logging subsystem is structured as a single Winston singleton fed by three sources: application code (direct `logger.info|warn|error|debug` calls), the error handler (structured `logger.error` with request context), and Morgan (via the `stream` adapter). The singleton fans out to a console transport (always active) and two daily-rotating file transports (active in production or when `LOG_TO_FILE=true`).

**Severity ladder** (custom Winston levels): `error (0) < warn (1) < info (2) < http (3) < debug (4)`. The `http` level is unconventional and reserved exclusively for Morgan output; this allows operators to suppress HTTP noise without suppressing application info messages.

**Format strategy**:
- **Production**: structured JSON, suitable for downstream JSON-aware log aggregators.
- **Development**: timestamp + colorized level + message + metadata, optimized for human readability.

**Rotation policy** (per `src/utils/logger.js`):

| File | Daily Rotation | Size Cap | Retention | Compression |
|------|----------------|----------|-----------|-------------|
| `combined-%DATE%.log` | Yes | 20MB | 14 days | gzip on rotation |
| `error-%DATE%.log` | Yes | 20MB | 30 days | gzip on rotation |

#### 5.4.2.2 Tracing

**No distributed tracing is implemented.** This is consistent with the absence of upstream/downstream service calls. When future integrations introduce cross-service flows, an OpenTelemetry-based tracing layer should be added as a new middleware stage immediately after Helmet (stage 1) to ensure trace context propagation to all subsequent stages.

### 5.4.3 Error Handling Patterns

The system distinguishes three error classes and routes each through a distinct path. The pattern is documented in detail in Section 4.3.2 and summarized below.

| Error Class | Source | Handler | Disposition |
|-------------|--------|---------|-------------|
| Request-bound error | `next(err)` from middleware or route | `errorHandler.js` (stage 8) | Structured log + JSON response |
| Listener bind failure | `server.on('error')` (EACCES, EADDRINUSE) | `server.js` lines 103–125 | Log + `process.exit(1)`; recovery via PM2 |
| Uncaught exception | `process.on('uncaughtException')` | `server.js` ~line 200 | Log + `gracefulShutdown('uncaughtException')` |
| Unhandled rejection | `process.on('unhandledRejection')` | `server.js` ~line 215 | Log + `gracefulShutdown('unhandledRejection')` |

The error handling philosophy can be summarized as: **fail fast on bootstrap errors, drain gracefully on runtime errors, and never attempt to retry**. There is no in-application retry mechanism because there are no external dependencies to retry. Recovery from any process-level failure is delegated to the PM2 supervisor (`autorestart: true`, `restart_delay: 4000ms`, `max_restarts: 10`).

#### 5.4.3.1 Error Flow Diagram

```mermaid
flowchart TD
    Source{Error Source}
    Source -->|next err from pipeline| ExpressErr[Express Error Propagation]
    Source -->|Listener bind failure| ListenErr[server.on error handler]
    Source -->|Uncaught throw| UE[process.on uncaughtException]
    Source -->|Rejected promise| UR[process.on unhandledRejection]

    ExpressErr --> EH[errorHandler.js<br/>Stage 8]
    EH --> ResolveStatus[statusCode = err.statusCode or err.status or 500]
    ResolveStatus --> Log1[logger.error structured with<br/>method, url, ip, userAgent, stack]
    Log1 --> EnvCheck{NODE_ENV<br/>production?}
    EnvCheck -->|Yes| StatusCheck{statusCode greater than<br/>or equal to 500?}
    StatusCheck -->|Yes| Mask[message = Internal server error]
    StatusCheck -->|No| KeepMsg[Preserve err.message]
    EnvCheck -->|No| Verbose[Include stack, code, details]
    Mask --> Respond[res.status JSON]
    KeepMsg --> Respond
    Verbose --> Respond

    ListenErr --> CodeSwitch{error.code}
    CodeSwitch -->|EACCES| AccessLog[Log: requires elevated privileges]
    CodeSwitch -->|EADDRINUSE| InUseLog[Log: port already in use]
    CodeSwitch -->|other| ThrowErr[Log + throw fail-fast]
    AccessLog --> Exit1[process.exit 1]
    InUseLog --> Exit1
    ThrowErr --> Exit1

    UE --> LogUE[logger.error with stack]
    UR --> LogUR[logger.error with reason and promise]
    LogUE --> GS[gracefulShutdown event-name]
    LogUR --> GS
    GS --> Drain[30s drain budget]
    Drain --> ExitG[process.exit 0 or 1]
```

### 5.4.4 Authentication and Authorization Framework

**No authentication or authorization layer is implemented.** The system serves a single unauthenticated, publicly addressable endpoint that returns static content, plus two health endpoints that are designed to be polled without credentials.

The decision to omit auth is consistent with the scope boundary documented in Section 3.4.4: authentication providers (Auth0, Okta, Cognito) and OAuth/SAML/OIDC flows are explicitly out of scope. When auth is required for future endpoints, the appropriate integration point is a new middleware stage inserted between CORS (stage 2) and compression (stage 3), so that authentication failures emit security headers but skip the cost of compressing the response payload.

### 5.4.5 Performance Requirements and SLAs

The performance profile of the service is dominated by the synchronous, side-effect-free nature of its handlers. The de facto SLAs are:

| Operation | Target | Mechanism |
|-----------|--------|-----------|
| `GET /` response time | Sub-millisecond per request | Synchronous handler; no I/O |
| `GET /health`, `GET /health/ready` | Sub-millisecond per request | Synchronous handler; no dependency checks |
| Worker startup time | Bind within `listen_timeout: 8000ms` | Enforced by PM2; failure triggers restart |
| Graceful shutdown | Drain within `SHUTDOWN_TIMEOUT: 30000ms` | App-level timer; PM2 SIGKILL is the safety net at 5000ms |
| Multi-core utilization | One worker per CPU core | `instances: 'max'` in `ecosystem.config.js` |
| Memory ceiling | 1 GB per worker | `max_memory_restart: '1G'`; PM2 restarts on breach |
| Restart stability | At least 10s uptime before counting against budget | `min_uptime: '10s'` |
| Restart budget | At most 10 restarts within the uptime window | `max_restarts: 10` |

Performance hardening is built into the pipeline: `compression` middleware reduces response payload size for clients that advertise `Accept-Encoding: gzip` and exceed the ~1KB default threshold; the lack of body parsing for the `GET /` handler means stages 4 and 5 are no-ops for the dominant request type; and the absence of a database eliminates the most common source of tail latency.

### 5.4.6 Disaster Recovery Procedures

Disaster recovery in this architecture is built on three layers: **process supervision**, **stateless workers**, and **stateless deployment artifacts**.

| Failure Scenario | Recovery Mechanism | Recovery Time |
|------------------|---------------------|---------------|
| Single worker crash | PM2 `autorestart: true` with `restart_delay: 4000ms` | ~4 seconds + worker bootstrap |
| Worker memory leak | `max_memory_restart: '1G'` triggers restart | Immediate on threshold breach |
| Restart storm (pathological loop) | `max_restarts: 10` within `min_uptime: '10s'` halts restarts | Bounded by policy |
| Unrecoverable bind error | `process.exit(1)` + PM2 supervisor escalates | Operator-bounded; PM2 stops further restarts after budget exhausted |
| Whole-host failure | Out of scope at this layer; orchestrator/host-level concern | Delegated to deployment platform |
| Log volume saturation | Daily rotation + 20MB size cap + retention windows | Self-managing within disk budget |
| Configuration error at startup | `validateConfig` throws → process exits → PM2 escalates | Operator must fix `.env` and redeploy |

There is **no backup or restore procedure** at the application layer because there is no application state to back up. The deployment artifact is the source code itself plus the `.env` file; both are recovered by reissuing the deployment.

#### 5.4.6.1 Recovery Decision Flow

```mermaid
flowchart TD
    Incident{Incident Detected}
    Incident -->|Worker crash| WC[PM2 detects worker exit]
    Incident -->|Memory breach| MB[PM2 detects max_memory_restart]
    Incident -->|Hang past kill_timeout| HG[PM2 issues SIGKILL]
    Incident -->|Bind failure| BF[server.js exits 1]

    WC --> Budget1{Restarts in last<br/>10s less than 10?}
    MB --> Budget1
    HG --> Budget1
    BF --> Budget1

    Budget1 -->|Yes| WaitDelay[Wait restart_delay 4000ms]
    Budget1 -->|No| Halt[Halt restart attempts<br/>Escalate to operator]

    WaitDelay --> Spawn[Spawn fresh worker]
    Spawn --> ListenWait{Bind within<br/>listen_timeout 8000ms?}
    ListenWait -->|Yes| Stable[Worker stable]
    ListenWait -->|No| Budget1

    Stable --> Steady([Steady-state operation])
    Halt --> Manual([Manual intervention required])
```

---

## 5.5 References

### 5.5.1 Source Files Examined

- `package.json` — Project manifest establishing dependency versions, scripts, and the Node ≥18.0.0 engine constraint
- `server.js` — HTTP server lifecycle, signal handlers, `gracefulShutdown` function, listener error handler
- `ecosystem.config.js` — PM2 cluster mode configuration including `instances`, `exec_mode`, `kill_timeout`, `listen_timeout`, environment blocks, and log paths
- `src/app.js` — Application Factory; 8-stage middleware pipeline assembly; 404 handler registration
- `src/routes/index.js` — Route aggregator mounting `/health` before `/`
- `src/routes/api.routes.js` — `GET /` Hello World handler
- `src/routes/health.routes.js` — `GET /health` liveness and `GET /health/ready` readiness handlers
- `src/middleware/index.js` — Barrel export for middleware modules
- `src/middleware/errorHandler.js` — Centralized 4-argument error handler with environment-aware response construction
- `src/middleware/requestLogger.js` — Morgan factory with Winston stream adapter
- `src/config/index.js` — Environment loading, `validateConfig`, `Object.freeze` of the runtime config
- `src/config/logger.config.js` — Static Winston configuration constants (levels, colors, formats, rotation policy)
- `src/utils/logger.js` — Winston singleton with console + rotating file transports, custom levels, stream interface

### 5.5.2 Folders Explored

- `/` — Repository root; identified `server.js`, `ecosystem.config.js`, `package.json`, `src/`
- `src/` — Application source root; identified `app.js`, `config/`, `middleware/`, `routes/`, `utils/`
- `src/config/` — `index.js`, `logger.config.js`
- `src/middleware/` — `errorHandler.js`, `index.js`, `requestLogger.js`
- `src/routes/` — `api.routes.js`, `health.routes.js`, `index.js`
- `src/utils/` — `logger.js`

### 5.5.3 Technical Specification Cross-References

- **1.1 EXECUTIVE SUMMARY** — Project context, scope, and stakeholder positioning
- **1.2 SYSTEM OVERVIEW** — Twelve-component inventory, middleware pipeline ordering, success criteria
- **2.3 FEATURE RELATIONSHIPS** — Feature dependency graph, integration points, middleware ordering constraints
- **3.4 THIRD-PARTY SERVICES** — Confirmation of zero external service integrations and the standardized integration contracts inventory
- **3.7 TECHNOLOGY STACK SUMMARY DIAGRAM** — Full stack visualization with versions
- **4.1 SYSTEM WORKFLOWS** — High-level workflow, bootstrap, request pipeline, health, graceful shutdown, logging integration, PM2 lifecycle, environment hydration
- **4.3 TECHNICAL IMPLEMENTATION** — State inventory, state transitions, persistence points, error handling flows, listener errors, process errors, logger self-protection

# 6. SYSTEM COMPONENTS DESIGN

## 6.1 Core Services Architecture

### 6.1.1 Applicability Assessment

**Core Services Architecture is not applicable for this system in the conventional microservices, distributed-services, or service-oriented sense.**

The `hello_world` repository implements a **layered monolithic HTTP service** that ships as a single deployable artifact. There is exactly one logical service in the system; PM2 replicates this single service as N identical worker processes on a single host for CPU parallelism only. The system contains no service boundaries to delineate, no inter-service collaboration to orchestrate, no service discovery requirements, no inter-service circuit breakers, no inter-service retry pathways, and no service mesh participation.

Despite the non-applicability of the canonical "core services architecture" framing, this section provides:

1. The architectural decisions that justify the non-applicability declaration (Section 6.1.2).
2. The single-service worker topology that does exist, including PM2 cluster supervision and OS-level worker dispatch (Section 6.1.3).
3. The operational scaling characteristics intrinsic to PM2 cluster mode, which overlaps with the "scalability design" concern in the prompt (Section 6.1.4).
4. The fault-tolerance and disaster-recovery patterns that govern worker lifecycle, which overlaps with the "resilience patterns" concern in the prompt (Section 6.1.5).
5. A comprehensive non-applicability matrix mapping each prompt sub-topic to its disposition (Section 6.1.6).

Readers seeking related cross-cutting topics should consult Section 5.1 (High-Level Architecture), Section 5.3 (Technical Decisions), Section 5.4 (Cross-Cutting Concerns), and Section 4.1 (System Workflows), which contain the canonical documentation for the underlying decisions and flows that this section summarizes for completeness.

#### 6.1.1.1 Rationale for Non-Applicability

The decision to adopt a monolithic style — and therefore to render the canonical microservices-oriented Core Services Architecture section non-applicable — is documented in Section 5.1.1.1 and Section 5.3.1. The rationale is grounded in five concrete properties of the system:

| Property | Evidence | Implication for Service Architecture |
|----------|----------|--------------------------------------|
| No domain business logic | The sole productive endpoint `GET /` returns the static string `Hello, World!\n`; see `src/routes/api.routes.js` | Nothing to partition into bounded contexts; no candidate service boundaries |
| No external service integrations | Section 5.1.4: "The system has no vendor-specific external service integrations" | No inter-service contracts to govern; no RPC, queue, or webhook surfaces |
| No databases or persistent state | Section 5.3.3: no database, cache, or session store | No data plane to distribute; no consistency model to enforce |
| No retry-relevant dependencies | ADR-009 (Section 5.3.6): "No in-application retry logic" | No circuit breakers, bulkheads, or fallback degradations apply |
| Single-host deployment footprint | Section 1.3.1 (Implementation Boundaries); F-016 constraint | No multi-host failover; no cross-host service discovery |

#### 6.1.1.2 Explicit Out-of-Scope Service Concerns

The following service-architecture concerns are explicitly declared out of scope by the project's scope boundaries (Section 1.3.2) and rejection records (Section 5.3.2):

- **Microservices Decomposition** — listed under Future Phase Considerations.
- **Async messaging** (queues, pub/sub) — rejected pattern; no background work or event distribution requirements.
- **RPC** (gRPC, JSON-RPC) — rejected pattern; no inter-service communication.
- **WebSockets / Server-Sent Events** — rejected pattern; no streaming or push requirements.
- **Webhooks (outbound)** — rejected pattern; no external systems to notify.
- **Service mesh participation** (Istio, Linkerd) — explicitly excluded outbound interface.
- **External authentication providers** (OAuth, SAML, OIDC) — out-of-scope integrations.
- **Message brokers** (RabbitMQ, Kafka, SQS) — out-of-scope integrations.
- **Container orchestrators / sidecars** — rejected in favor of in-process composition per Section 5.3.1.

---

### 6.1.2 Architectural Style and Decomposition Rationale

#### 6.1.2.1 Layered Monolith with Application Factory Pattern

The system is organized as a single in-process composition of four tiers — Bootstrap, Application, Middleware, and Support — assembled at load time through `require()` graph traversal. The boundary between `src/app.js` (Application Factory) and `server.js` (HTTP listener owner) is the single most architecturally significant seam in the system, but it is an **intra-process** seam, not a service boundary. Both modules execute in the same Node.js process and share the same memory space.

This in-process composition is the canonical alternative to service-based decomposition in the small-scale monolith taxonomy. The full architectural decision record table from Section 5.3.1 reproduces below for reference:

| Decision | Rejected Alternative | Rationale |
|----------|---------------------|-----------|
| Layered Monolith | Microservices | No domain logic to decompose; introducing service boundaries would increase operational complexity with zero functional benefit |
| Application Factory (app + server split) | Single-file server | The factory boundary is the canonical seam for integration testing without TCP port binding |
| PM2 Cluster Mode | Single-process | Multi-core utilization with linear scaling; PM2 acts as supervisor and load balancer |
| In-process composition | Containerized sidecars | The codebase has no need for sidecar isolation; in-process composition is simpler and faster |

#### 6.1.2.2 Component Inventory (Single Service, Twelve Modules)

The system contains twelve modules that are collectively composed into one service. These are modules, not services — they share the same process, the same memory, and the same lifecycle. The reader should consult Section 5.1.2 for the full table; the structural summary is reproduced here to emphasize the single-service property:

| Module Tier | Modules | Composition Mechanism |
|-------------|---------|----------------------|
| Bootstrap | `server.js`, `ecosystem.config.js` | Process entry point + PM2 declarative config |
| Application | `src/app.js`, `src/routes/index.js`, `src/routes/api.routes.js`, `src/routes/health.routes.js` | Express factory + router mounting via `require()` |
| Middleware | `src/middleware/errorHandler.js`, `src/middleware/requestLogger.js`, `src/middleware/index.js` | Barrel export consumed by `src/app.js` |
| Support | `src/config/index.js`, `src/config/logger.config.js`, `src/utils/logger.js` | Module-scoped singletons via `require()` |

#### 6.1.2.3 Communication Pattern Choices (and Rejections)

The system uses three intra-process communication patterns and explicitly rejects every pattern that would imply inter-service communication. The decisions are reproduced from Section 5.3.2:

| Pattern | Used? | Rationale |
|---------|-------|-----------|
| Synchronous HTTP request/response | Yes | The only inbound interface is HTTP; responses are constructed synchronously |
| In-process function call (middleware chain) | Yes | Express middleware is the canonical synchronous chain |
| Signal-based lifecycle (POSIX) | Yes | Industry-standard mechanism for orchestrator-to-process lifecycle control |
| Async messaging (queues, pub/sub) | No | No background work or event distribution requirements exist |

The absence of any inter-process or cross-network communication pattern is itself the architectural property that makes the canonical microservices-oriented framing of this section inapplicable.

---

### 6.1.3 Single-Service Worker Topology

Although the system has only one service, that service is deployed as **N worker processes** on a single host, where N is the number of CPU cores. PM2 acts as the host-global supervisor that forks workers, monitors their health, restarts them on failure, and routes inbound TCP connections across them via the OS-level shared listen socket provided by the Node.js `cluster` module.

This topology is **not** a microservices topology and **not** a distributed services topology. It is a **single-host, single-service, multi-process** topology — sometimes called "cluster mode" or "worker pool" — and it exists purely to harness multi-core CPU parallelism. All workers run identical code, perform identical responsibilities, and have no specialization.

#### 6.1.3.1 Worker Topology Diagram

The diagram below depicts the single-service worker topology, including external operational interfaces and the OS-level shared listen socket that PM2 cluster mode establishes. Note that there is exactly one service definition; each worker is a fungible replica.

```mermaid
flowchart TB
    subgraph External["External Operational Surface"]
        LB[Load Balancer or<br/>Container Orchestrator]
        OPER[Operator or PM2 CLI]
        INIT[Operating System Init<br/>SIGTERM, SIGINT]
    end

    subgraph Host["Single Deployment Host"]
        PM2[PM2 Supervisor<br/>Host-Global Process<br/>ecosystem.config.js]

        subgraph SharedSocket["Shared TCP Listen Socket - Cluster Mode"]
            PORT[TCP Port 3000<br/>OS-level round-robin dispatch]
        end

        subgraph WorkerPool["Worker Pool - instances: max"]
            W1[Worker 1<br/>server.js + src/app.js<br/>Identical replica]
            W2[Worker 2<br/>server.js + src/app.js<br/>Identical replica]
            WN[Worker N<br/>server.js + src/app.js<br/>Identical replica]
        end

        subgraph Filesystem["Per-Host Filesystem Sinks"]
            LOGS[logs/ directory<br/>Daily-rotated, gzipped]
            ENV[.env file<br/>Configuration source]
        end
    end

    LB -->|HTTP GET /| PORT
    LB -->|HTTP GET /health liveness| PORT
    LB -->|HTTP GET /health/ready readiness| PORT
    OPER -->|pm2 start / pm2 stop| PM2
    INIT -->|Signal escalation| PM2
    PM2 -->|fork - cluster mode| W1
    PM2 -->|fork - cluster mode| W2
    PM2 -->|fork - cluster mode| WN
    PM2 -->|merge_logs: true| LOGS
    PORT --> W1
    PORT --> W2
    PORT --> WN
    ENV -->|dotenv hydration| W1
    ENV -->|dotenv hydration| W2
    ENV -->|dotenv hydration| WN
    W1 -->|Winston file transports| LOGS
    W2 -->|Winston file transports| LOGS
    WN -->|Winston file transports| LOGS
```

#### 6.1.3.2 Worker-Equivalence Property

Every worker in the pool is functionally identical. This property has the following architectural consequences relevant to the canonical "service components" framing:

| Concern | Disposition for This System |
|---------|-----------------------------|
| Service boundaries | None — one service composed of twelve in-process modules |
| Service responsibilities | All workers are responsibility-equivalent replicas of the same single service |
| Service-to-service authentication | Not applicable — no inter-service traffic |
| Service-specific state | None — every worker is stateless, every request is self-contained |
| Specialization (worker types) | None — no leader/follower, no sharded responsibilities, no role differentiation |

The worker-equivalence property is the foundation of linear horizontal scaling within the host. Per Section 5.1.1.2: "No worker maintains state that another worker would need. This is what enables PM2 `instances: 'max'` to scale linearly across CPU cores without any synchronization machinery."

#### 6.1.3.3 Health Probes as Service Discovery Substitute

This system has **no service registry**, **no DNS-based discovery**, **no Consul/etcd**, and **no Kubernetes Service abstraction** within its scope. Worker addressability is delegated entirely to the OS-level shared listen socket maintained by PM2 cluster mode. Inbound clients (load balancers, orchestrators, operators) reach the service through a single well-known TCP port; PM2's round-robin dispatcher selects an available worker for each connection.

External operational tooling discovers worker readiness via **stateless health probes** that the prompt would otherwise allocate to "service discovery mechanisms." These are summarized below, reproduced from Section 5.1.4:

| Probe Endpoint | Consumer | Response Payload | Dependency Checks |
|----------------|----------|------------------|-------------------|
| `GET /health` | Load balancers, container runtimes | `{status: "ok", timestamp: <ISO8601>}` | None — synchronous return |
| `GET /health/ready` | Kubernetes-style orchestrators | `{status: "ready", timestamp: <ISO8601>}` | None — synchronous return |

Both endpoints are implemented in `src/routes/health.routes.js`, mounted at the `/health` prefix in `src/routes/index.js` **before** the root API router so that probes remain reachable regardless of API expansion (per ADR-008 in Section 5.3.6). Neither endpoint performs dependency checks, which is consistent with the no-database, no-external-integration architecture documented in Section 3.5 and Section 5.1.4.

#### 6.1.3.4 Load Balancing — OS-Level Only

In place of an application-level load balancer or a service mesh data plane, this system relies on the OS-level round-robin dispatch built into the Node.js `cluster` module and orchestrated by PM2. Per Section 5.2.1.2: "The cluster mode supervisor performs round-robin load balancing across workers at the OS level."

| Load Balancing Layer | Status | Mechanism |
|----------------------|--------|-----------|
| OS-level (intra-host) | **Present** | Node.js cluster module + PM2 supervisor; round-robin across workers |
| Application-level | **Absent** | No internal proxy or dispatcher beyond Express's route matcher |
| Reverse proxy (Nginx, HAProxy) | **Out of scope** | Section 3.6.7 excludes reverse proxies from the deployment scope |
| Service mesh (Istio, Linkerd) | **Out of scope** | Section 1.3.2; no sidecar isolation requirement |

External load balancers and orchestrators **are** expected to balance traffic across multiple instances of this service if the system is later deployed on multiple hosts; that concern is delegated to the deployment platform (Section 5.4.6) and is intentionally not addressed at the application layer.

---

### 6.1.4 Operational Scaling Architecture

While the canonical "scalability design" framing addresses cross-service horizontal scaling, this system implements only **intra-host horizontal scaling via PM2 cluster mode** plus **vertical resource bounds per worker**. The strategy is documented in detail in Section 2.4.3, Section 5.2.1.2, and Section 5.4.5; the consolidated view follows.

#### 6.1.4.1 Scaling Approach and Dimensions

The scaling design is captured in the dimensional table below, reproduced from Section 2.4.3:

| Dimension | Strategy | Authority |
|-----------|----------|-----------|
| Horizontal CPU scaling | PM2 cluster mode `instances: 'max'` — one worker per CPU core | F-016 |
| Memory bound per worker | `max_memory_restart: '1G'` triggers restart at 1 GB | F-016 |
| Log file growth | Daily rotation with 14d (combined) / 30d (error) retention and gzip archives | F-015 |
| Stateless application | All handlers stateless; no session storage; no in-memory shared state | F-010, F-011 |
| Multi-host clustering | **Out of scope for current phase (single host only)** | Section 1.3.1 |

There is **no vertical scaling mechanism within the application**: worker memory and CPU caps are enforced reactively by PM2 (memory restart) and by the OS, not adjusted dynamically. There is **no autoscaling mechanism within scope**: the worker count is fixed at startup to the number of CPU cores; horizontal pod autoscaling, metric-based scaling, and queue-depth scaling all require an orchestrator like Kubernetes which Section 3.6.7 places explicitly out of scope.

#### 6.1.4.2 PM2 Cluster Mode Configuration

The complete operational scaling policy is encoded declaratively in `ecosystem.config.js`. The key surface is reproduced from Section 5.2.1.2:

| Setting | Value | Purpose |
|---------|-------|---------|
| `exec_mode` | `'cluster'` | Enables Node.js cluster module for CPU parallelism |
| `instances` | `'max'` | One worker per CPU core (the horizontal scaling unit) |
| `max_memory_restart` | `'1G'` | Memory leak protection; reactive vertical bound |
| `min_uptime` | `'10s'` | Window during which restarts count against the restart budget |
| `max_restarts` | `10` | Prevents pathological restart loops |
| `restart_delay` | `4000` ms | Backoff between restart attempts |
| `kill_timeout` | `5000` ms | Grace period before SIGKILL |
| `listen_timeout` | `8000` ms | Maximum time allotted to bind the listening port |
| `merge_logs` | `true` | All workers append to shared log files |
| `instance_var` | `'NODE_APP_INSTANCE'` | Exposes a unique instance ID to each worker |

#### 6.1.4.3 Scalability Architecture Diagram

The diagram below depicts the cluster-mode scaling flow from operator command through worker stability assessment. It is a focused view derived from Section 4.1.3.2 (PM2 Cluster Lifecycle Flow), retained here for the convenience of readers consulting this section as the canonical reference for scaling behavior.

```mermaid
flowchart TD
    OP([Operator: npm run pm2:start]) --> PMCMD[pm2 start ecosystem.config.js]
    PMCMD --> READ[PM2 reads cluster policy<br/>exec_mode=cluster<br/>instances=max]
    READ --> CPUDET[Detect CPU core count = N]
    CPUDET --> FORK[Fork N worker processes]

    FORK --> WB[Each worker: server.js bootstrap<br/>dotenv → config → logger → app.listen]

    WB --> BIND{Port bind within<br/>listen_timeout 8000ms?}
    BIND -->|No| BUDGET{Restart budget<br/>10 in 10s available?}
    BIND -->|Yes| UP{Uptime greater<br/>than min_uptime 10s?}

    UP -->|Yes| STABLE[Worker marked stable<br/>Joins shared listen socket]
    UP -->|No| BUDGET

    BUDGET -->|Yes| DELAY[Wait restart_delay 4000ms]
    BUDGET -->|No| HALT[Halt restarts<br/>Operator escalation]
    DELAY --> WB

    STABLE --> SERVE[Serve traffic via<br/>OS round-robin dispatch]
    SERVE --> MON{Runtime monitor}

    MON -->|Memory > 1G| MEMREST[max_memory_restart triggered]
    MON -->|Worker crash| CRASH[Exit detected by PM2]
    MON -->|Healthy steady state| SERVE

    MEMREST --> BUDGET
    CRASH --> BUDGET
```

#### 6.1.4.4 Resource Allocation Strategy

Resource allocation is **per-worker and policy-driven**, not dynamic. Each worker is bounded by the limits enumerated below, all enforced by PM2 via `ecosystem.config.js`:

| Resource | Limit | Enforcement Mechanism |
|----------|-------|----------------------|
| Memory | 1 GB | `max_memory_restart: '1G'` triggers restart on breach |
| CPU | 1 worker per CPU core | `instances: 'max'` fixes worker count at startup |
| Port-bind window | 8 seconds | `listen_timeout: 8000` |
| Restart budget | 10 attempts within `min_uptime: '10s'` | `max_restarts: 10` |
| Restart backoff | 4 seconds between attempts | `restart_delay: 4000` |
| Shutdown grace | 5 seconds (PM2-enforced) / 30 seconds (app-enforced) | `kill_timeout: 5000` vs. `SHUTDOWN_TIMEOUT: 30000` |

The asymmetry between PM2's `kill_timeout` (5 s) and the application's `SHUTDOWN_TIMEOUT` (30 s) is intentional and recorded in ADR-005 (Section 5.3.6): the application is expected to drain in well under 5 s under normal operation, and PM2's SIGKILL is the safety net rather than the primary termination path.

#### 6.1.4.5 Performance Optimization Techniques

Performance optimization is built into the middleware pipeline and architectural decisions rather than into a tunable runtime policy. The de facto performance SLAs from Section 5.4.5 reflect these design-time optimizations:

| Operation | Target | Mechanism |
|-----------|--------|-----------|
| `GET /` response time | Sub-millisecond per request | Synchronous handler; no I/O |
| `GET /health`, `GET /health/ready` | Sub-millisecond per request | Synchronous handler; no dependency checks |
| Worker startup time | Bind within `listen_timeout: 8000ms` | Enforced by PM2; failure triggers restart |
| Memory ceiling | 1 GB per worker | `max_memory_restart: '1G'` |
| Multi-core utilization | One worker per CPU core | `instances: 'max'` in cluster mode |

The applied optimization techniques include:

- **Response compression** (Stage 3 of the middleware pipeline) yields ~70–80% size reduction for text payloads above the default ~1 KB threshold (Section 2.4.2).
- **Synchronous, side-effect-free handlers** with no I/O are the primary contributor to sub-millisecond response times (Section 5.4.5).
- **Body parsers are no-ops for `GET` requests** because there is no body to parse; stages 4 and 5 of the pipeline have zero marginal cost for the dominant request type.
- **Absence of a database** eliminates the most common source of tail latency in HTTP services (Section 5.4.5).
- **Per-worker singletons** (Express app, HTTP server, Winston logger) avoid initialization overhead per request.

#### 6.1.4.6 Capacity Planning Guidelines

Capacity planning at the host level is driven by the following heuristics derived from the configuration and SLA tables above:

| Planning Dimension | Heuristic |
|--------------------|-----------|
| Worker count | Equal to host CPU core count (set by `instances: 'max'`) |
| Memory headroom | Provision at least 1 GB × N workers + OS and PM2 overhead |
| Disk capacity for logs | 14 days of `combined-*.log` (20 MB rotation cap) + 30 days of `error-*.log` (20 MB rotation cap), gzipped after rotation |
| Network capacity | Driven by external load characteristics; no internal service-to-service network traffic exists |
| Restart budget consumption | Investigate any worker that consumes the `max_restarts: 10` budget within `min_uptime: '10s'` |

Multi-host capacity planning is not addressed at this layer; per Section 5.4.6, whole-host failure is "delegated to the deployment platform."

---

### 6.1.5 Operational Resilience Patterns

Operational resilience for this system is built around three layers identified in Section 5.4.6: **process supervision**, **stateless workers**, and **stateless deployment artifacts**. There is no in-application resilience machinery (no circuit breakers, no bulkheads, no fallback responses) because there are no external dependencies whose degradation would require such machinery — the system either responds (sub-millisecond) or fails (exits and is restarted by PM2).

#### 6.1.5.1 Fault Tolerance Mechanisms

Fault tolerance is achieved through a small set of complementary mechanisms summarized in the table below. The full classification and error flow are documented in Section 5.4.3.

| Error Class | Source | Handler | Disposition |
|-------------|--------|---------|-------------|
| Request-bound error | `next(err)` from middleware or route | `errorHandler.js` (Stage 8) | Structured log + environment-aware JSON response |
| Listener bind failure | `server.on('error')` (EACCES, EADDRINUSE) | `server.js` lines 103–125 | Log + `process.exit(1)`; PM2 escalates |
| Uncaught exception | `process.on('uncaughtException')` | `server.js` ~line 200 | Log + `gracefulShutdown('uncaughtException')` |
| Unhandled rejection | `process.on('unhandledRejection')` | `server.js` ~line 215 | Log + `gracefulShutdown('unhandledRejection')` |

The error-handling philosophy is stated in Section 5.4.3 as: "**fail fast on bootstrap errors, drain gracefully on runtime errors, and never attempt to retry**." This philosophy is consistent with ADR-009 (no in-application retry logic, Section 5.3.6) and is enabled by the absence of external dependencies that could exhibit transient failure.

##### 6.1.5.1.1 Graceful Shutdown as a Resilience Primitive

Every runtime-class error (uncaught exception, unhandled rejection) and every operator-initiated termination (SIGTERM, SIGINT) funnels through the single `gracefulShutdown(signal)` function in `server.js` (lines 138–179). This function is idempotent via the `isShuttingDown` boolean guard and bounded by a 30-second `SHUTDOWN_TIMEOUT` timer. The four-trigger funnel design is recorded as ADR-004 (Section 5.3.6) and depicted in detail in Section 4.1.2.5.

##### 6.1.5.1.2 Logger Self-Protection

The Winston logger is configured with `exitOnError: false` and per-transport `handleExceptions: true` / `handleRejections: true`, with transport-level error handlers routed to `console.error`. This prevents recursive logging failures from destabilizing a worker (Section 5.2.4.3, Section 5.4.2).

#### 6.1.5.2 Resilience Pattern Implementation Diagram

The diagram below illustrates the integrated resilience model: it shows how each failure class is detected, how recovery is decided (PM2 restart budget vs. graceful shutdown drain), and how the system returns to steady state. This diagram complements the more narrowly scoped recovery decision flow in Section 5.4.6.1 by also showing the graceful-shutdown path that is invoked for runtime exceptions.

```mermaid
flowchart TD
    EVT{Failure or Lifecycle<br/>Trigger Event}

    EVT -->|Worker crash| WC[PM2 detects worker exit]
    EVT -->|Memory greater than 1 GB| MEM[max_memory_restart fires]
    EVT -->|Bind EACCES or EADDRINUSE| BF[server.js process.exit 1]
    EVT -->|SIGTERM from PM2 or K8s| SIG[Signal handler invoked]
    EVT -->|SIGINT from operator| SIG
    EVT -->|uncaughtException| UE[Runtime exception captured]
    EVT -->|unhandledRejection| UR[Promise rejection captured]

    SIG --> GS[gracefulShutdown funnel<br/>Idempotent via isShuttingDown]
    UE --> GS
    UR --> GS

    GS --> DRAIN[server.close drain<br/>SHUTDOWN_TIMEOUT 30s]
    DRAIN --> DR{Drain complete<br/>within 30s?}
    DR -->|Yes| EXIT0[process.exit 0]
    DR -->|No| EXIT1[process.exit 1 - forced]

    EXIT0 --> SUPER[PM2 supervisor evaluates]
    EXIT1 --> SUPER
    WC --> SUPER
    MEM --> SUPER
    BF --> SUPER

    SUPER --> BUDGET{Restarts in<br/>min_uptime 10s<br/>less than max_restarts 10?}
    BUDGET -->|Yes| BACKOFF[Wait restart_delay 4000ms]
    BUDGET -->|No| HALT[Halt restart attempts<br/>Operator escalation required]

    BACKOFF --> SPAWN[Spawn fresh worker]
    SPAWN --> LCHK{Bind within<br/>listen_timeout 8000ms?}
    LCHK -->|Yes| STABLE[Worker stable<br/>Rejoins worker pool]
    LCHK -->|No| BUDGET

    STABLE --> STEADY([Steady-state operation<br/>Serving traffic])
    HALT --> MANUAL([Manual intervention<br/>fix .env, redeploy, etc.])
```

#### 6.1.5.3 Disaster Recovery Procedures

The disaster recovery matrix below is reproduced from Section 5.4.6 and captures the system's recovery posture across each foreseeable failure scenario. Note in particular that whole-host failure is delegated to the deployment platform — at the application layer there is no multi-host failover machinery.

| Failure Scenario | Recovery Mechanism | Recovery Time |
|------------------|---------------------|---------------|
| Single worker crash | PM2 `autorestart: true` with `restart_delay: 4000ms` | ~4 seconds + worker bootstrap |
| Worker memory leak | `max_memory_restart: '1G'` triggers restart | Immediate on threshold breach |
| Restart storm (pathological loop) | `max_restarts: 10` within `min_uptime: '10s'` halts restarts | Bounded by policy |
| Unrecoverable bind error | `process.exit(1)` + PM2 escalates | Operator-bounded |
| Whole-host failure | **Out of scope at this layer; orchestrator concern** | Delegated to deployment platform |
| Log volume saturation | Daily rotation + 20 MB size cap + retention windows | Self-managing within disk budget |
| Configuration error at startup | `validateConfig` throws → process exits → PM2 escalates | Operator must fix `.env` and redeploy |

#### 6.1.5.4 Data Redundancy and Failover

**Neither data redundancy nor application-layer failover is applicable to this system**, for the reasons summarized below.

| Concern | Disposition | Rationale |
|---------|-------------|-----------|
| Data redundancy | **Not applicable** | Section 5.4.6: "There is no backup or restore procedure at the application layer because there is no application state to back up." Section 5.3.3: no database, cache, or session store. |
| Replica failover | **Not applicable** | No replicas exist; workers are fungible. A crashed worker is not failed-over to but replaced. |
| Multi-host failover | **Out of scope** | Section 1.3.1: single-host deployment footprint. |
| Log redundancy | Operator-driven | Logs are local files; downstream aggregation (e.g., CloudWatch, ELK) is the responsibility of an external pipeline per Section 5.1.4. |
| Configuration redundancy | Source-controlled `.env.example` template | Section 2.4.4: `.env` is gitignored; `.env.example` provides the template for re-issuance. |

#### 6.1.5.5 Service Degradation Policies

**Service degradation policies are not implemented or required**, for the reasons documented in Section 5.4.3 and Section 5.3.6 (ADR-009). The relevant facts:

- There are no upstream dependencies whose degradation could trigger application-level fallback behavior.
- There are no tiered response strategies (no "minimal mode," no "read-only mode," no "cached response mode") because all handlers are already constant-time and side-effect-free.
- There are no circuit breakers because there is no downstream call surface.
- The de facto degradation policy is binary: a worker either responds (sub-millisecond) or fails (and is restarted by PM2).

Per Section 4.3.2.6 (referenced via the context provided for this section): "The system intentionally avoids in-application retry and fallback mechanisms because there are no external dependencies to retry."

#### 6.1.5.6 Failover Configurations

No failover configuration exists at the application layer. The PM2 supervisor's role is **replacement**, not **failover** — a failed worker is replaced by an identical fresh worker, not failed over to a hot standby. This distinction is reflected in the PM2 policy table (Section 5.2.1.2) where every restart-related setting (`autorestart`, `max_memory_restart`, `restart_delay`, `min_uptime`, `max_restarts`) is a replacement policy rather than a failover policy.

Multi-host failover, if required, must be configured externally at the deployment platform (e.g., Kubernetes Deployment with `replicas > 1` plus a Service abstraction, or a load balancer fronting two host instances). The application is compatible with this pattern because of its statelessness property, but the application itself does not participate in failover orchestration.

---

### 6.1.6 Non-Applicability Matrix

The table below provides a definitive mapping from each canonical "Core Services Architecture" prompt sub-topic to its disposition in this system. This is the consolidated answer to the section's framing.

#### 6.1.6.1 Service Components Concerns

| Prompt Sub-Topic | Disposition | Justification |
|------------------|-------------|---------------|
| Service boundaries and responsibilities | **Not applicable** (single service) | Section 5.1.1.1 — single deployable artifact; Section 5.3.1 — layered monolith chosen over microservices |
| Inter-service communication patterns | **Not applicable** | Section 5.1.4 — no vendor-specific external integrations; Section 5.3.2 rejects RPC, async messaging, WebSockets, webhooks |
| Service discovery mechanisms | **Not applicable** | No service registry, no DNS-based discovery; health probes substitute (Section 6.1.3.3) |
| Load balancing strategy | **OS-level only** | PM2 cluster mode performs round-robin across workers (Section 5.2.1.2); no app-level LB; reverse proxies out of scope |

#### 6.1.6.2 Resilience and Reliability Concerns

| Prompt Sub-Topic | Disposition | Justification |
|------------------|-------------|---------------|
| Circuit breaker patterns | **Not applicable** | ADR-009 (Section 5.3.6) — no in-application retry logic; no external dependencies to circuit-break |
| Retry and fallback mechanisms | **Not applicable** | ADR-009; Section 4.3.2.6 — "system intentionally avoids in-application retry and fallback" |
| Fault tolerance | **Present** (PM2-driven) | Worker autorestart, memory-bound restart, graceful shutdown; see Section 6.1.5.1 |
| Disaster recovery | **Limited** (single-host) | Worker recovery only; whole-host failure delegated to deployment platform (Section 5.4.6) |

#### 6.1.6.3 Scalability Concerns

| Prompt Sub-Topic | Disposition | Justification |
|------------------|-------------|---------------|
| Horizontal scaling | **Single-host only** (fixed-N workers) | PM2 `instances: 'max'` (Section 2.4.3, Section 5.2.1.2); multi-host out of scope |
| Vertical scaling | **Reactive only** | `max_memory_restart: '1G'` enforces memory ceiling per worker; no dynamic vertical scaling |
| Auto-scaling triggers and rules | **Not applicable** | No orchestrator in scope; `max_memory_restart` is reactive restart, not autoscale-up |
| Resource allocation strategy | **Present** (PM2 limits) | Per-worker memory, CPU, port-bind, restart budget — Section 6.1.4.4 |
| Performance optimization techniques | **Present** (in-pipeline) | Compression, stateless handlers, no DB, per-worker singletons — Section 6.1.4.5 |
| Capacity planning guidelines | **Present** (heuristic) | CPU-count × 1 GB headroom, log disk windows — Section 6.1.4.6 |

#### 6.1.6.4 Additional Resilience Concerns

| Prompt Sub-Topic | Disposition | Justification |
|------------------|-------------|---------------|
| Data redundancy approach | **Not applicable** | No application state; Section 5.4.6 — no backup/restore procedure at app layer |
| Failover configurations | **Not applicable** | Workers are replaced, not failed-over to standbys; multi-host failover delegated to deployment platform |
| Service degradation policies | **Not applicable** | No external dependencies whose degradation could trigger fallback; binary respond-or-restart model |

---

### 6.1.7 Cross-References

For topics adjacent to this section, readers should consult:

| Topic | Canonical Location |
|-------|-------------------|
| Full architectural style declaration and rationale | Section 5.1.1 |
| External integration contracts (health probe consumers, log sinks) | Section 5.1.4 |
| Component-level interaction diagram | Section 5.2.5 |
| Worker state transition diagram | Section 5.2.6 |
| Full ADR catalog (ADR-001 through ADR-010) | Section 5.3.6 |
| Communication pattern rejections | Section 5.3.2 |
| Data storage rationale (no database) | Section 5.3.3 |
| Caching rationale (no cache) | Section 5.3.4 |
| Error handling patterns and flow diagram | Section 5.4.3 |
| Performance SLAs | Section 5.4.5 |
| Disaster recovery decision flow | Section 5.4.6 |
| PM2 cluster lifecycle flow | Section 4.1.3.2 |
| Graceful shutdown workflow | Section 4.1.2.5 |
| Scalability dimensional table | Section 2.4.3 |

---

### 6.1.8 References

#### 6.1.8.1 Source Files Examined

- `server.js` — HTTP server bootstrap; `gracefulShutdown(signal)` funnel function; four signal/event handlers (SIGTERM, SIGINT, uncaughtException, unhandledRejection); listener error handlers for EACCES / EADDRINUSE; 30-second `SHUTDOWN_TIMEOUT` timer.
- `ecosystem.config.js` — PM2 cluster mode declarative configuration including `instances: 'max'`, `exec_mode: 'cluster'`, `max_memory_restart: '1G'`, `min_uptime: '10s'`, `max_restarts: 10`, `restart_delay: 4000`, `kill_timeout: 5000`, `listen_timeout: 8000`, `merge_logs: true`, and environment-specific blocks.
- `src/app.js` — Application Factory pattern; 8-stage middleware pipeline registration; 404 handler; centralized error handler mounting.
- `src/routes/index.js` — Route aggregator mounting `/health` router before root `/` router (per ADR-008).
- `src/routes/api.routes.js` — Single `GET /` handler returning `Hello, World!\n` as `text/plain`.
- `src/routes/health.routes.js` — `GET /health` (liveness) and `GET /health/ready` (readiness); both synchronous, both return JSON with ISO-8601 timestamp, both perform no dependency checks.
- `src/middleware/errorHandler.js` — Environment-aware centralized error handler; 4-argument signature; masks 5xx details in production.
- `src/middleware/requestLogger.js` — Morgan instance piped to Winston via the stream adapter.
- `src/middleware/index.js` — Barrel export for middleware modules.
- `src/utils/logger.js` — Winston singleton with console transport plus optional daily-rotating file transports; `exitOnError: false`; per-transport `handleExceptions` / `handleRejections`.
- `src/config/index.js` — dotenv loading with absolute path; validation of `PORT` (0–65535), `NODE_ENV`, `LOG_LEVEL`; `Object.freeze` on configuration object.
- `src/config/logger.config.js` — Static Winston configuration constants (levels, colors, formats, transports).
- `package.json` — `engines.node` constraint (≥18.0.0); Express 4.21.x and supporting middleware dependencies.

#### 6.1.8.2 Folders Explored

- `/` (repository root) — Contains `server.js`, `ecosystem.config.js`, `package.json`, `README.md`, `.env.example`, `src/`, `blitzy/`.
- `src/` — Application source root: `app.js`, `config/`, `middleware/`, `routes/`, `utils/`.
- `src/routes/` — Three route modules: `index.js` (aggregator), `health.routes.js`, `api.routes.js`.
- `src/middleware/` — Three middleware modules: `errorHandler.js`, `requestLogger.js`, `index.js` (barrel).
- `src/config/` — Two configuration modules: `index.js` (env loader), `logger.config.js` (Winston policy).

#### 6.1.8.3 Technical Specification Sections Referenced

- **Section 1.2 SYSTEM OVERVIEW** — 12-component inventory; middleware pipeline; success criteria; integration patterns.
- **Section 1.3 SCOPE** — Explicit in-scope/out-of-scope boundaries; Microservices Decomposition listed under Future Phase Considerations.
- **Section 2.4 IMPLEMENTATION CONSIDERATIONS** — Technical constraints; scalability dimensional table; security implications; performance expectations.
- **Section 3.5 DATABASES & STORAGE** — Confirms no database; file-based logs only; no caching layer.
- **Section 3.6 DEVELOPMENT & DEPLOYMENT** — PM2 configuration details; excluded technologies (reverse proxies, Docker, Kubernetes).
- **Section 4.1 SYSTEM WORKFLOWS** — Bootstrap workflow; HTTP request pipeline; health probes; graceful shutdown; PM2 cluster lifecycle.
- **Section 4.3 TECHNICAL IMPLEMENTATION** — Error classification; listener error handling; process-level error handling; logger self-protection; retry/fallback summary.
- **Section 5.1 HIGH-LEVEL ARCHITECTURE** — Architectural style declaration; nine principles; system boundaries; external integration contracts.
- **Section 5.2 COMPONENT DETAILS** — Per-component documentation; PM2 ecosystem detailed setting table; component interaction diagram; worker state transition diagram.
- **Section 5.3 TECHNICAL DECISIONS** — Architecture style decisions; communication pattern choices; ADR-001 through ADR-010 (including ADR-009 no-retry and ADR-010 no-database).
- **Section 5.4 CROSS-CUTTING CONCERNS** — Monitoring/observability; logging; error handling patterns; performance SLAs; disaster recovery procedures and recovery decision flow.

## 6.2 Database Design

### 6.2.1 Applicability Assessment

#### 6.2.1.1 Definitive Non-Applicability Statement

**Database Design is not applicable to this system.**

The `hello_world` repository implements a **stateless layered monolithic HTTP service** that ships as a single deployable artifact with **no database, no Object-Relational Mapper (ORM), no cache, no session store, and no persistent application state**. Every HTTP request is fully self-contained, every handler is synchronous and side-effect-free, and the entire data domain is restricted to in-process request/response objects that live only for the duration of a single request.

This non-applicability is not an oversight — it is a **first-class architectural property**, formally recorded as ADR-010 in Section 5.3.6 and confirmed independently across at least six other Technical Specification sections (1.3, 3.5, 5.1, 5.3, 5.4, and 6.1). Introducing a database into this architecture would constitute a fundamental change requiring connection pooling, augmented health checks, additional failure-mode handling, and the surrender of the linear horizontal scaling property that the current design enables.

Because no application data is created, transformed, or persisted, this section cannot meaningfully document the canonical Database Design concerns listed in the prompt:

- **No schema** exists to model — there are no entities, attributes, or relationships.
- **No indexes** exist — there are no queries to optimize.
- **No partitioning** is configured — there is no data volume to distribute.
- **No replication** topology exists — there is nothing to replicate.
- **No migrations** apply — there is no schema to evolve.
- **No caching layer** exists — there are no upstream data sources to cache.
- **No connection pooling** is configured — there are no connections to manage.

The remainder of this section is structured to (1) document the architectural justification for the non-applicability declaration in detail, (2) provide a complete non-applicability matrix mapping each prompt sub-topic to its disposition, (3) describe the **only** persistent data the system writes — operational log files — and explicitly distinguish those from application data, and (4) note the future-phase considerations under which a database might be introduced.

#### 6.2.1.2 Authoritative Source Citations

The non-applicability declaration is supported by independent, mutually reinforcing statements across the Technical Specification. The following table consolidates the primary sources:

| Specification Section | Authoritative Statement |
|----------------------|-------------------------|
| Section 1.3.1 (In-Scope Elements) | Data Domain is defined as "Stateless HTTP request/response only; no persistent data is processed" |
| Section 1.3.2 (Out-of-Scope Elements) | Persistence — "Database connections, ORM, data persistence layer, migrations" — explicitly excluded |
| Section 3.5.1 (Stateless Architecture: No Database) | "A defining architectural property of this system is that it has no database and no persistent data storage layer" |
| Section 5.1.3.4 (Data Stores and Caches) | "The system has no databases, no caches, no session stores, and no in-memory shared state" |
| Section 5.3.3 (Data Storage Solution Rationale) | "The system has no database and no persistent application state" |
| Section 5.3.6 (ADR-010) | "No database, cache, or session store" — formal Architecture Decision Record |
| Section 5.4.6 (Disaster Recovery Procedures) | "There is no backup or restore procedure at the application layer because there is no application state to back up" |
| Section 6.1.1.1 (Rationale for Non-Applicability) | "No databases or persistent state… No data plane to distribute; no consistency model to enforce" |

#### 6.2.1.3 Architectural Rationale Cascade

The decision to operate without a database is the root of a cascade of subordinate design decisions documented in Section 5.3.6. The cascade can be summarized as follows:

| Antecedent Property | Consequent Design Decision |
|---------------------|---------------------------|
| No domain entities to persist | No database, no ORM, no migration tooling |
| No expensive computations | No application-level cache |
| No per-user data | No session store, no auth layer |
| All handlers synchronous and O(1) | No connection pooling, no read/write splitting, no batch processing |
| No external data sources | No retry logic, no circuit breakers, no fallback responses |
| No application state across requests | Linear horizontal scaling via PM2 cluster mode |
| Health probes have no dependencies to verify | Static `/health` and `/health/ready` responses |

The cascade implies that the canonical concerns of Database Design — schema, indexes, partitioning, replication, migration, caching, connection pooling, and read/write splitting — collapse into a single architectural disposition: **not applicable**.

---

### 6.2.2 Schema Design — Not Applicable

The prompt's Schema Design sub-topics each require entity-level persistence to have meaning. Because no entities are persisted, each sub-topic is non-applicable. The table below documents this disposition explicitly.

#### 6.2.2.1 Entity-Relationship Disposition

| Schema Concern | Disposition | Justification |
|----------------|-------------|---------------|
| Entity relationships | Not applicable | No entities exist; `GET /` returns a literal string with no state lookup (`src/routes/api.routes.js`) |
| Data models and structures | Not applicable | The only runtime objects are HTTP `req`/`res` and the frozen configuration object; none persist beyond the request lifecycle |
| Indexing strategy | Not applicable | No queries exist to optimize; no datastore exists to index |
| Partitioning approach | Not applicable | No data volume exists to distribute across partitions, shards, or tablespaces |
| Replication configuration | Not applicable | No primary/replica topology; PM2 workers are fungible replicas of the **service**, not data replicas |
| Backup architecture | Not applicable | Section 5.4.6 — "no backup or restore procedure at the application layer because there is no application state to back up" |

#### 6.2.2.2 Entity-Relationship Diagram

Because the system has no domain entities, a conventional Entity-Relationship Diagram (ERD) cannot be drawn. The diagram below illustrates the **null entity domain** for completeness: the system has exactly one transient, in-memory object class (`HTTP Request/Response Pair`) which is not persisted to any datastore.

```mermaid
erDiagram
    HTTP_REQUEST_RESPONSE_PAIR {
        string method "Transient - never persisted"
        string url "Transient - never persisted"
        object headers "Transient - never persisted"
        object body "Transient - parsed but never stored"
        number statusCode "Transient - in response only"
        string responseBody "Transient - emitted to client"
        string timestamp "Computed at handler execution"
    }
    NO_DATASTORE {
        string note "This system has no datastore"
    }
    HTTP_REQUEST_RESPONSE_PAIR ||..|| NO_DATASTORE : "no persistence relationship exists"
```

The diagram is intentionally a single-entity, no-relationship structure to communicate the architectural absence of persistence. The `HTTP_REQUEST_RESPONSE_PAIR` class is destroyed by the JavaScript garbage collector when the request handler returns and the response is flushed.

#### 6.2.2.3 Indexes and Constraints Inventory

| Index/Constraint | Database | Disposition |
|-----------------|----------|-------------|
| Primary keys | — | Not applicable: no tables exist |
| Foreign keys | — | Not applicable: no tables exist |
| Unique constraints | — | Not applicable: no tables exist |
| Check constraints | — | Not applicable: no tables exist |
| Secondary indexes | — | Not applicable: no tables exist |
| Composite indexes | — | Not applicable: no tables exist |
| Full-text indexes | — | Not applicable: no tables exist |
| Partial indexes | — | Not applicable: no tables exist |

The only validation constraints in the system are applied to environment variables at bootstrap time by `validateConfig` in `src/config/index.js` — these are configuration constraints, not data constraints, and are documented in Section 5.1.3.1 (Configuration Hydration Flow).

---

### 6.2.3 Data Management — Not Applicable

#### 6.2.3.1 Migration, Versioning, and Archival

| Data Management Concern | Disposition | Justification |
|-------------------------|-------------|---------------|
| Migration procedures | Not applicable | No schema exists to migrate; no migration tooling (Knex, Flyway, Liquibase) is present in the dependency manifest |
| Versioning strategy | Not applicable | No data versioning is required because no data is persisted |
| Archival policies | Not applicable (for application data) | No application data exists to archive; log file rotation is documented separately in Section 6.2.6 |
| Data storage mechanism | Not applicable | No durable storage mechanism is provisioned for application data |
| Data retrieval mechanism | Not applicable | No retrieval is performed; handlers return computed or literal values synchronously |
| Caching policies | Not applicable | Section 5.3.4 — "the system implements no application-level caching" |

#### 6.2.3.2 Storage and Retrieval Mechanisms Across the System

While no **database** storage exists, the system does employ several **in-memory** and **filesystem** storage mechanisms for orthogonal concerns. The complete inventory is reproduced from Section 5.3.3:

| Storage Need | Mechanism | Lifetime |
|--------------|-----------|----------|
| Runtime configuration | Frozen object built from environment variables (`src/config/index.js`) | Per-worker process lifetime |
| Process-local state | Module-scoped singletons — logger, app, server | Per-worker process lifetime |
| Inter-request state | None | No persistence between requests |
| Cross-worker state | None | No shared memory between PM2 workers |
| Forensic and audit data | Rotating log files in `logs/` directory | 14-day combined / 30-day error retention |

Each row above is either transient (configuration, singletons), absent (inter-request, cross-worker), or operational rather than application data (log files). None of these constitutes a "database" in the conventional sense.

#### 6.2.3.3 Caching Policy Disposition

Section 5.3.4 documents that no caching layer is present in scope, with the following explicit rationale:

| Reason | Detail |
|--------|--------|
| No expensive computations | Every handler is constant-time and side-effect-free |
| No external data sources | There is nothing to cache because there are no upstream calls |
| No session state | There is no per-user data that would warrant caching |
| HTTP cache control delegated upstream | Cache-Control and ETag headers are appropriate concerns for upstream load balancers and CDNs |

The explicitly excluded caching technologies per Section 3.5 and Section 1.3.2 include Redis, Memcached, etcd, `node-cache`, `lru-cache`, and HTTP response caching middleware. None of these dependencies are present in `package.json`.

---

### 6.2.4 Compliance Considerations

Although the system has no application database, several compliance-adjacent concerns from the prompt do apply to **operational data** (log files) and are documented here in their applicable form.

#### 6.2.4.1 Data Retention Rules

The system writes no personally identifiable information, no business records, and no transactional data. The **only** retention policy that applies is for log files, which contain operational telemetry rather than application data:

| Log Stream | Retention Window | Rotation Trigger |
|------------|------------------|------------------|
| Combined application log (`combined-*.log`) | 14 days | Daily boundary or 20 MB size cap, whichever first |
| Error-level log (`error-*.log`) | 30 days | Daily boundary or 20 MB size cap, whichever first |
| PM2 stdout (`out.log`) | Operator-controlled | PM2 manual rotation only |
| PM2 stderr/merged (`error.log`, `combined.log`) | Operator-controlled | PM2 manual rotation only |

The Winston-managed retention is enforced automatically by `winston-daily-rotate-file` per the configuration in `src/utils/logger.js`. Compressed (`gzip`) archives are produced on rotation to bound disk consumption while preserving forensic depth.

#### 6.2.4.2 Backup and Fault Tolerance Policies

Per Section 5.4.6:

| Concern | Disposition | Rationale |
|---------|-------------|-----------|
| Application data backup | Not applicable | No application state to back up |
| Application data restore | Not applicable | No application state to restore |
| Configuration backup | Out-of-band (source-controlled `.env.example`) | `.env` is gitignored; the template lives in version control |
| Deployment artifact backup | Out-of-band (source-controlled code) | The deployable artifact is the repository itself |
| Log file backup | Operator-driven | Downstream aggregation (CloudWatch, ELK, etc.) is outside the application boundary |

Fault tolerance at the worker layer is documented in detail in Section 5.4.6 and Section 6.1.5: PM2 provides `autorestart: true`, `max_memory_restart: '1G'`, `min_uptime: '10s'`, `max_restarts: 10`, and `restart_delay: 4000` ms. These are **process-level** resilience mechanisms, not data-level fault tolerance mechanisms (which do not apply).

#### 6.2.4.3 Privacy Controls

| Privacy Concern | Disposition |
|----------------|-------------|
| PII storage | Not applicable — no PII is collected or stored |
| Data subject access requests (DSARs) | Not applicable — no subject data exists |
| Right to erasure (GDPR Article 17) | Not applicable to application data; log files containing IP addresses are subject to the rotation policy above |
| Data encryption at rest | Not applicable — no application data is at rest |
| Data masking | Stack traces are masked in 5xx error responses when `NODE_ENV=production` per `src/middleware/errorHandler.js` |
| Cross-border data transfer | Not applicable — no application data is transferred |

The error handler in `src/middleware/errorHandler.js` does implement one privacy-relevant mechanism: when `NODE_ENV=production`, 5xx error responses are masked to "Internal server error" to prevent stack trace leakage. This is documented in Section 5.3.5 (Security Mechanism Selection) and is the only data-disclosure control in the system.

#### 6.2.4.4 Audit Mechanisms

The system implements no application-level audit log (no audit table, no immutable audit stream). The **substitute** for a database-backed audit log is the structured operational log stream:

| Audit Surface | Mechanism | Limitation |
|---------------|-----------|------------|
| HTTP access audit | Morgan-formatted entries piped to Winston at the `http` log level | Records request line and metadata only; no business-event semantics |
| Error audit | Structured `logger.error` entries with `method`, `url`, `ip`, `userAgent`, `stack` | Per-request error context; subject to 30-day retention |
| Configuration change audit | None — `.env` changes are tracked in deployment tooling, not in the application | Audit surface depends on operator practices |
| User action audit | Not applicable | The system has no authenticated users and no user-driven state changes |

Audit-class log entries are subject to the same retention policy as other Winston entries (14 days combined, 30 days error). For compliance regimes that require immutable, tamper-evident audit logs, the appropriate intervention is downstream log aggregation (CloudWatch, ELK, Splunk) with write-once-read-many (WORM) storage — out of scope at the application layer per Section 5.1.4.

#### 6.2.4.5 Access Controls

| Access Control Layer | Disposition | Justification |
|---------------------|-------------|---------------|
| Database access controls | Not applicable | No database exists |
| Row-level security | Not applicable | No tables exist |
| Column-level security | Not applicable | No columns exist |
| Application-layer authentication | Not implemented | Section 5.4.4: "No authentication or authorization layer is implemented" |
| Application-layer authorization | Not implemented | Same as above |
| Log file access control | Filesystem permissions only | `logs/` directory is writable by the Node.js process user; operator policy governs read access |
| Configuration access control | Filesystem permissions; `.env` gitignored | Per Section 5.3.5 secret management approach |

The absence of authentication (Section 5.4.4) is consistent with the static, unauthenticated, publicly addressable nature of the system. When authentication is introduced in a future phase, the documented integration point is a new middleware stage between CORS (Stage 2) and Compression (Stage 3) of the 8-stage pipeline.

---

### 6.2.5 Performance Optimization — Not Applicable

#### 6.2.5.1 Query, Pooling, Splitting, and Batch Concerns

| Performance Concern | Disposition | Justification |
|--------------------|-------------|---------------|
| Query optimization patterns | Not applicable | No queries exist; no SQL or NoSQL execution paths are present |
| Caching strategy | Not applicable | Section 5.3.4 — "the system implements no application-level caching" |
| Connection pooling | Not applicable | No connections to databases or external services exist |
| Read/write splitting | Not applicable | No primary/replica topology exists |
| Batch processing approach | Not applicable | No background workers, no queue consumers, no scheduled jobs |

The system's performance profile is dominated instead by the synchronous, side-effect-free nature of the request handlers. The relevant performance optimizations — documented in Section 5.4.5 and Section 6.1.4.5 — are pipeline-level rather than database-level:

| Performance Mechanism | Layer | Effect |
|----------------------|-------|--------|
| Response compression | Middleware Stage 3 (`compression`) | ~70–80% size reduction for text payloads above ~1 KB |
| Synchronous handlers | Routes layer | Sub-millisecond response time |
| No-op body parsing for `GET` requests | Stages 4–5 | Zero marginal cost for dominant request type |
| Absence of database | Application boundary | Eliminates the most common source of tail latency |
| Per-worker singletons | Logger, app, server | No initialization overhead per request |
| PM2 cluster mode | Process supervisor | One worker per CPU core; OS-level round-robin dispatch |

#### 6.2.5.2 Why Database-Class Optimizations Do Not Apply

Database-class performance optimizations all presuppose the presence of a database. Because the system has none, the optimization techniques most commonly associated with database performance work — query plan analysis, index tuning, partition pruning, materialized views, connection pool sizing, read replica routing, batch insert/update strategies, and prepared statement caching — have no analog in this codebase. Future introduction of a database would necessitate revisiting all of these concerns; the present architecture explicitly defers that complexity until a domain use case justifies it (per Section 5.3.3).

---

### 6.2.6 Operational Data Persistence: Log File Storage

The system writes exactly one class of persistent data: **rotating log files** to the local filesystem. These files exist for **observability**, not for serving user requests or maintaining domain state. This section documents the log file architecture for completeness and explicitly distinguishes operational logs from application data persistence.

#### 6.2.6.1 Storage Location and File Inventory

Per Section 3.5.2 and `src/utils/logger.js`, the storage configuration is:

| Attribute | Value |
|-----------|-------|
| Base directory | `logs/` under `process.cwd()` |
| Directory creation | Automatic at logger initialization if missing |
| File system | Local node filesystem (no remote storage) |
| Permissions | Writable by Node.js process user |

The complete inventory of files written by the system:

| File Pattern | Writer | Content |
|-------------|--------|---------|
| `logs/combined-YYYY-MM-DD.log` | Winston via `winston-daily-rotate-file` | All log levels at or above `LOG_LEVEL` |
| `logs/error-YYYY-MM-DD.log` | Winston via `winston-daily-rotate-file` | `error` level only |
| `logs/combined.log` | PM2 (via `ecosystem.config.js`) | Merged stdout from cluster workers |
| `logs/error.log` | PM2 (via `ecosystem.config.js`) | Merged stderr from cluster workers |
| `logs/out.log` | PM2 (via `ecosystem.config.js`) | PM2 process output |

#### 6.2.6.2 Rotation and Retention Policies

The file storage strategy uses time-based and size-based rotation with differentiated retention by severity:

| Setting | Combined Logs | Error Logs |
|---------|---------------|------------|
| Max file size | 20 MB | 20 MB |
| Retention | 14 days | 30 days |
| Date pattern | `YYYY-MM-DD` | `YYYY-MM-DD` |
| Compression | gzip (`zippedArchive: true`) | gzip (`zippedArchive: true`) |

File transports are activated when `NODE_ENV=production` or `LOG_TO_FILE=true`. Rotation events are themselves logged at the `info` level, allowing operators to observe rotation cadence in the combined log stream.

#### 6.2.6.3 Operational Log Data Flow Diagram

The diagram below depicts the flow of data through the system, illustrating that **no path leads to a database** — only to log files for observability. This is the closest analog to a "data flow diagram" that the system supports.

```mermaid
flowchart LR
    CLIENT([HTTP Client]) -->|GET / or /health| EXPRESS[Express Pipeline<br/>8 Stages]

    EXPRESS -->|Stage 6: Morgan| MORGAN[Morgan Formatter<br/>combined or dev format]
    EXPRESS -->|Stage 7: Routes| HANDLER[Synchronous Handler<br/>No I/O, No DB Access]
    EXPRESS -->|Stage 8: Errors| ERRH[Error Handler<br/>Structured Log]

    HANDLER -->|Static response| RESP([HTTP Response<br/>Hello World or Health JSON])
    HANDLER -.->|No path to DB| NODB[(No Database<br/>Exists)]
    HANDLER -.->|No path to cache| NOCACHE[(No Cache<br/>Exists)]

    MORGAN -->|stream.write| WINSTON[Winston Singleton<br/>src/utils/logger.js]
    ERRH -->|logger.error| WINSTON

    WINSTON -->|All envs| CONSOLE[Console Transport<br/>stdout / stderr]
    WINSTON -->|prod or LOG_TO_FILE| FILEC[combined-DATE.log<br/>14d retention, gzip]
    WINSTON -->|prod or LOG_TO_FILE| FILEE[error-DATE.log<br/>30d retention, gzip]

    CONSOLE -->|PM2 captures stdout| PM2OUT[out.log / combined.log]
    CONSOLE -->|PM2 captures stderr| PM2ERR[error.log]

    style NODB stroke-dasharray: 5 5
    style NOCACHE stroke-dasharray: 5 5
    style FILEC fill:#fef3c7
    style FILEE fill:#fef3c7
    style PM2OUT fill:#fef3c7
    style PM2ERR fill:#fef3c7
```

The dashed lines emphasize that no path from the request handler reaches a database or cache. The yellow-tinted nodes represent the only filesystem persistence in the system, which is operational rather than application-data persistence.

#### 6.2.6.4 Distinguishing Operational Logs from Application Data

The log files written by Winston and PM2 are emphatically **not** an application database. The distinction matters because the prompt's Database Design concerns assume an application-data context that this system does not have. The differences are summarized below:

| Characteristic | Application Database (Absent) | Log Files (Present) |
|----------------|-------------------------------|---------------------|
| Purpose | Serve user requests; maintain business state | Operational telemetry; forensic visibility |
| Read pattern | Real-time during request handling | Post-hoc by operators or log aggregators |
| Query language | SQL, NoSQL DSL, etc. | Line-oriented; grep, jq, log aggregator queries |
| Schema enforcement | Strong (DDL) | None (free-form JSON or text lines) |
| Transactional semantics | ACID or BASE | Append-only file writes |
| Required for request handling | Yes (if present) | No — requests succeed even if file transports are disabled |
| Failure impact | Service down | Console transport always available; degraded observability only |

The absence of a database means request handling has no failure mode dependent on data-tier availability — a property that is the foundation of the system's linear horizontal scaling and sub-millisecond response SLA (per Section 5.4.5).

---

### 6.2.7 Pseudo-Replication Architecture (Worker Replication, Not Data Replication)

The prompt requires a Replication Architecture diagram. Because no data replication exists, the closest analog is the **worker replication** topology established by PM2 cluster mode. This is process replication for CPU parallelism, **not** data replication for durability or read scaling. The diagram below makes this distinction explicit.

```mermaid
flowchart TB
    subgraph ExternalLayer["External Layer"]
        LB[Load Balancer or<br/>Container Orchestrator]
    end

    subgraph HostLayer["Single Host - PM2 Cluster Mode"]
        PM2[PM2 Supervisor]

        subgraph SharedSocket["OS-Level Shared TCP Listen Socket - Port 3000"]
            DISPATCH[Round-robin worker dispatch]
        end

        subgraph WorkerReplicas["Worker Replicas - Identical Service Instances"]
            W1[Worker 1<br/>Stateless<br/>No DB Connection]
            W2[Worker 2<br/>Stateless<br/>No DB Connection]
            WN[Worker N<br/>Stateless<br/>No DB Connection]
        end

        subgraph LogSinks["Shared Log File Sinks - Filesystem"]
            COMBINED[combined-DATE.log<br/>14d, gzipped]
            ERRORS[error-DATE.log<br/>30d, gzipped]
        end

        subgraph AbsentDataLayer["Absent Data Tier - For Reference Only"]
            NODB[(No Database<br/>No Primary)]
            NOREPLICA[(No Read Replica)]
            NOCACHE[(No Cache)]
        end
    end

    LB -->|HTTP requests| DISPATCH
    PM2 -->|fork cluster mode| W1
    PM2 -->|fork cluster mode| W2
    PM2 -->|fork cluster mode| WN

    DISPATCH --> W1
    DISPATCH --> W2
    DISPATCH --> WN

    W1 -->|merge_logs: true| COMBINED
    W2 -->|merge_logs: true| COMBINED
    WN -->|merge_logs: true| COMBINED
    W1 -->|error level only| ERRORS
    W2 -->|error level only| ERRORS
    WN -->|error level only| ERRORS

    W1 -.->|No connection exists| NODB
    W2 -.->|No connection exists| NODB
    WN -.->|No connection exists| NODB

    style NODB stroke-dasharray: 5 5
    style NOREPLICA stroke-dasharray: 5 5
    style NOCACHE stroke-dasharray: 5 5
    style AbsentDataLayer stroke-dasharray: 5 5
```

Key observations from the diagram:

- **Workers are service replicas, not data replicas.** Each worker runs the same code, accepts the same inputs, and produces the same outputs. There is no leader/follower distinction, no primary/secondary distinction, and no shard ownership.
- **The log files are shared between workers via filesystem semantics**, not via a replication protocol. `merge_logs: true` in `ecosystem.config.js` causes PM2 to direct all worker stdout/stderr to common log files.
- **The absent data tier is shown only for reference.** The dashed boundary around it signals that none of those components exist in the deployed system.

---

### 6.2.8 Database Decision Tree

The diagram below is reproduced from Section 5.3.6 (the canonical source for the architectural decision cascade) and shows why the system intentionally arrives at a database-less, cache-less, session-less architecture.

```mermaid
flowchart TD
    Start{Does the system have<br/>external dependencies?}
    Start -->|No| NoState[State is per-request only]
    Start -->|Yes - hypothetical| WithDeps[Add connection pooling,<br/>retry, health checks]
    NoState --> NoCache{Need to cache<br/>computed values?}
    NoCache -->|No - all handlers are O 1| NoCacheLayer[Skip application cache]
    NoCacheLayer --> NoDB{Need to persist<br/>domain entities?}
    NoDB -->|No| StatelessApp[Stateless application]
    StatelessApp --> Cluster{Need multi-core<br/>throughput?}
    Cluster -->|Yes| PM2Cluster[PM2 cluster mode<br/>instances: max]
    PM2Cluster --> Scaling[Linear horizontal scaling]
    Scaling --> Health{Need health<br/>probes?}
    Health -->|Yes| StaticHealth[Static /health and /health/ready<br/>no dependency checks]
    StaticHealth --> Done([Architecture complete<br/>No database needed])
```

This decision flow shows the architectural waterfall that justifies each absence: starting from the absence of external dependencies, the system progressively concludes that no cache is needed, no database is needed, and the resulting statelessness enables PM2 cluster mode and static health probes — completing the architecture without persistence concerns.

---

### 6.2.9 Comprehensive Non-Applicability Matrix

The table below provides a definitive mapping from each prompt sub-topic to its disposition. This matrix is the consolidated answer to Section 6.2's framing.

#### 6.2.9.1 Schema Design Sub-Topics

| Prompt Sub-Topic | Disposition | Canonical Reference |
|------------------|-------------|--------------------|
| Entity relationships | Not applicable | Sections 1.3.1, 3.5.1, 5.3.3 |
| Data models and structures | Not applicable | Section 5.1.3.4 |
| Indexing strategy | Not applicable | Section 3.5.1 |
| Partitioning approach | Not applicable | Section 3.5.5 |
| Replication configuration | Not applicable | Section 6.1.5.4 |
| Backup architecture | Not applicable | Section 5.4.6 |

#### 6.2.9.2 Data Management Sub-Topics

| Prompt Sub-Topic | Disposition | Canonical Reference |
|------------------|-------------|--------------------|
| Migration procedures | Not applicable | Section 1.3.2 (out-of-scope) |
| Versioning strategy | Not applicable | Section 5.3.3 |
| Archival policies | Operational logs only (not application data) | Section 3.5.3 |
| Data storage and retrieval mechanisms | Configuration and singletons only | Section 5.3.3 |
| Caching policies | Not applicable | Section 5.3.4 |

#### 6.2.9.3 Compliance Sub-Topics

| Prompt Sub-Topic | Disposition | Canonical Reference |
|------------------|-------------|--------------------|
| Data retention rules | Log files only (14d / 30d) | Section 3.5.3 |
| Backup and fault tolerance | Application-data backup not applicable; worker fault tolerance present | Sections 5.4.6, 6.1.5 |
| Privacy controls | 5xx stack trace masking only | Section 5.3.5 |
| Audit mechanisms | Log-based; no database-backed audit | Section 5.4.2 |
| Access controls | Filesystem and process-level only | Section 5.3.5 |

#### 6.2.9.4 Performance Optimization Sub-Topics

| Prompt Sub-Topic | Disposition | Canonical Reference |
|------------------|-------------|--------------------|
| Query optimization | Not applicable | Section 5.3.3 |
| Caching strategy | Not applicable | Section 5.3.4 |
| Connection pooling | Not applicable | Section 5.3.3 |
| Read/write splitting | Not applicable | Section 6.1.5.4 |
| Batch processing | Not applicable | Section 5.3.2 |

---

### 6.2.10 Future-Phase Considerations

Per Section 1.3.2 (Future Phase Considerations) and the rationale documented in Section 5.3.3, the decision to operate without a database is **deferred** rather than **permanent**. The following considerations apply if a domain use case in a future phase justifies database introduction:

| Consideration | Implication for the Current Architecture |
|---------------|------------------------------------------|
| Health probe augmentation | `/health/ready` would need to verify database connectivity, breaking its current static, dependency-free response |
| Connection pooling | A new failure mode (connection exhaustion) would need to be added to the error handling matrix in Section 5.4.3 |
| Linear horizontal scaling | Statelessness property would be partially compromised; shared database becomes the new scaling bottleneck |
| Middleware pipeline | Database transaction middleware would likely need to be inserted around route handlers (between Stages 6 and 7) |
| Configuration surface | Database connection strings would need to be added to the environment variable contract and `validateConfig` logic |
| Backup and DR | Section 5.4.6 would require a substantive expansion to cover RPO/RTO, backup retention, and restore procedures |
| ADR-010 | Would need formal supersession by a new ADR documenting the decision to adopt persistence |

The integration point for any future database tier is documented in Section 5.3.4 as a new middleware stage; the same architectural location is appropriate for caching, authentication, and rate limiting, all of which similarly defer to future phases.

Until such a future phase, the system's architectural identity is defined by what it does **not** contain — a property that is itself the source of its operational simplicity, sub-millisecond response time, and linear scaling characteristics.

---

### 6.2.11 References

#### 6.2.11.1 Source Files Examined

- `package.json` — Production dependency manifest; verified to contain zero database clients, ORMs, cache libraries, message brokers, or persistence libraries
- `.env.example` — Environment variable template; contains only `PORT`, `NODE_ENV`, and `LOG_LEVEL` — no database connection strings, cache URLs, or broker addresses
- `server.js` — HTTP server bootstrap; contains no database connection logic
- `ecosystem.config.js` — PM2 cluster mode configuration; only `logs/` filesystem paths for output, no database-related environment injection
- `src/app.js` — Application Factory; 8-stage middleware pipeline with no database connection, ORM initialization, cache client, or session middleware
- `src/routes/index.js` — Route aggregator; no database initialization
- `src/routes/api.routes.js` — `GET /` handler returning the literal string `Hello, World!\n` with no state lookup
- `src/routes/health.routes.js` — `GET /health` and `GET /health/ready` handlers returning static JSON with ISO-8601 timestamp; no dependency checks
- `src/config/index.js` — Configuration loader and validator; only three environment variables (`PORT`, `NODE_ENV`, `LOG_LEVEL`)
- `src/config/logger.config.js` — Static Winston configuration; no database-adjacent transport
- `src/middleware/errorHandler.js` — Centralized error handler; environment-aware 5xx masking is the only data-disclosure control
- `src/middleware/requestLogger.js` — Morgan instance piped to Winston via stream adapter
- `src/utils/logger.js` — Winston singleton; daily-rotating file transports; the only file persistence in the system

#### 6.2.11.2 Folders Explored

- `/` (repository root) — Confirmed Node.js Express project structure; no database directories
- `src/` — Application source root; subdivided into routes, middleware, config, utils
- `src/routes/` — Three route modules; none perform any persistence
- `src/middleware/` — Three middleware modules; none touch a database or cache
- `src/config/` — Two configuration modules; no database connection settings
- `src/utils/` — Single logger utility; only filesystem writer in the codebase
- `logs/` — Runtime-created log directory; the only persistence target in the system

#### 6.2.11.3 Technical Specification Sections Referenced

- **Section 1.3 SCOPE** — In-scope/out-of-scope boundaries; "Data Domain: Stateless HTTP request/response only; no persistent data is processed"; Persistence category explicitly excluded
- **Section 3.5 DATABASES & STORAGE** — Dedicated section confirming "no database, no persistent data storage layer"; log file inventory and retention policy
- **Section 5.1 HIGH-LEVEL ARCHITECTURE** — System overview, principles, boundaries; data flow description confirming "no databases, no caches, no session stores, and no in-memory shared state"
- **Section 5.3 TECHNICAL DECISIONS** — Architecture style; communication patterns; ADR-010 (no database, cache, or session store); ADR-009 (no in-application retry); data storage solution rationale; caching strategy justification; database decision tree diagram
- **Section 5.4 CROSS-CUTTING CONCERNS** — Logging architecture; rotation policies; error handling; performance SLAs; disaster recovery — "no backup or restore procedure at the application layer because there is no application state to back up"
- **Section 6.1 CORE SERVICES ARCHITECTURE** — Single-service worker topology; non-applicability matrix structure used as a template; data redundancy and failover not applicable

## 6.3 Integration Architecture

### 6.3.1 Applicability Assessment

#### 6.3.1.1 Hybrid Applicability Declaration

**Integration Architecture, as conventionally framed, is largely non-applicable for this system but has a narrow band of applicable concerns that warrant comprehensive documentation.**

The `hello_world` repository implements a **stateless layered monolithic HTTP service** that has **zero outbound integrations** with external services. It does not call third-party APIs, does not connect to databases, does not participate in any message broker, does not consume cloud platform SDKs, and does not integrate with authentication providers, secrets managers, or service meshes. Consequently, the canonical Integration Architecture concerns — message queue architecture, stream processing, batch processing, third-party integration patterns, legacy system interfaces, and API gateway configuration — are each non-applicable to this system in their conventional form.

However, three categories of integration concern **are** applicable and are documented in full below:

1. **API Design** — A minimal three-endpoint HTTP surface exists and is consumed by external HTTP clients (browsers, curl, load balancers, orchestrators). The protocol, endpoint inventory, current authentication/authorization posture (none), rate limiting posture (none), versioning posture (none), and documentation posture must each be characterized precisely.
2. **Error Handling Strategy** — Although message processing is absent, the system implements a sophisticated three-class error-routing architecture that constitutes the "error handling" concern of the Message Processing prompt sub-topic.
3. **Standardized Integration Contracts** — The system exposes and consumes vendor-agnostic integration contracts (HTTP health probes, POSIX signal-based lifecycle, file-based log sinks, environment-variable configuration) that allow it to participate in conventional enterprise operational tooling without coupling to any specific vendor.

This section therefore takes a **hybrid documentation approach**: it documents in full what is present, explicitly declares what is non-applicable, and provides Mermaid diagrams that visually communicate both the active integration surface and the deliberate absence of message-processing and outbound-integration tiers.

#### 6.3.1.2 Authoritative Source Citations

The hybrid applicability declaration is supported by independent, mutually reinforcing statements across the Technical Specification:

| Specification Section | Authoritative Statement |
|----------------------|-------------------------|
| Section 5.1.1.3 (System Boundaries) | Lists inbound HTTP/signals/env vars and outbound stdout/logs only; "Outbound HTTP/HTTPS calls (no third-party API clients)" explicitly absent |
| Section 5.1.4 (External Integration Points) | "The system has no vendor-specific external service integrations" |
| Section 3.4.1 (Third-Party Services) | "A foundational characteristic of this system is its complete absence of third-party service integrations" |
| Section 5.3.2 (Communication Pattern Choices) | Rejects async messaging, RPC, WebSockets/SSE, and outbound webhooks |
| Section 5.4.4 (Authentication and Authorization) | "No authentication or authorization layer is implemented" |
| Section 6.1.1.1 (Rationale for Non-Applicability) | "No external service integrations… no inter-service contracts to govern; no RPC, queue, or webhook surfaces" |
| ADR-009 (Section 5.3.6) | "No in-application retry logic" — no external dependencies require retry/circuit-breaker machinery |

#### 6.3.1.3 Architectural Property Summary

The system's integration posture is governed by five concrete architectural properties:

| Property | Evidence | Implication for Integration Architecture |
|----------|----------|------------------------------------------|
| Single inbound protocol | HTTP/1.1 over TCP via Express on default port 3000 (`src/app.js`, `server.js`) | API design is the only "outward-facing" integration concern |
| Zero outbound HTTP calls | No HTTP client (axios, node-fetch, got) in `package.json`; no fetch usage in source | Third-party integration, API gateway, and legacy interface concerns do not apply |
| No message broker dependencies | No amqplib, kafkajs, sqs, or pubsub libraries in `package.json` | Message queue architecture, stream processing, and batch processing do not apply |
| Synchronous handlers only | All routes return responses inline with no I/O wait | Event-driven and asynchronous messaging patterns do not apply |
| Vendor-agnostic operational contracts | HTTP probes, POSIX signals, JSON log files, dotenv config | Standardized integration contracts substitute for vendor-specific integrations |

---

### 6.3.2 API Design (Applicable — Limited Scope)

#### 6.3.2.1 Protocol Specifications

##### 6.3.2.1.1 Network Protocol and Transport

The system exposes a single network protocol surface, deliberately narrow in scope:

| Protocol Attribute | Value | Source |
|--------------------|-------|--------|
| Application protocol | HTTP/1.1 | Standard Node.js `http` module wrapped by Express |
| Transport protocol | TCP | Inherited from Node.js HTTP listener |
| Default port | `3000` | `src/config/index.js` default; configurable via `PORT` env var |
| Port validation range | `0` – `65535` | `validateConfig` in `src/config/index.js` |
| TLS / HTTPS | **Not terminated** by application | Delegated to upstream infrastructure (load balancer, reverse proxy) |
| Content negotiation | `text/plain` and `application/json` only | Endpoint-specific; no `Accept`-driven content negotiation |

The decision to expose plain HTTP rather than HTTPS is consistent with the deployment model documented in Section 3.6.7: the application is expected to operate behind TLS-terminating infrastructure (load balancer, ingress controller, or reverse proxy) rather than serve HTTPS itself.

##### 6.3.2.1.2 Explicitly Rejected Protocols

Per Section 5.3.2, the following protocols are **rejected** by deliberate architectural decision rather than by omission:

| Rejected Protocol | Rationale |
|-------------------|-----------|
| HTTPS in-process | TLS termination delegated to upstream infrastructure |
| WebSockets / Server-Sent Events | No streaming or push requirements |
| gRPC | No inter-service communication; no binary-protocol consumer needs |
| GraphQL | Single-string response payload makes a query language unnecessary |
| JSON-RPC | Same as gRPC; no RPC surface required |
| HTTP/2, HTTP/3 (QUIC) | Out of scope; Express 4.x defaults to HTTP/1.1 |

#### 6.3.2.2 API Endpoint Inventory

The system exposes exactly **three** HTTP endpoints. This inventory is complete and authoritative:

| Method & Path | Response Format | Purpose |
|---------------|-----------------|---------|
| `GET /` | `text/plain` body `Hello, World!\n` | Backward-compatible root endpoint (F-010) — preserves byte-for-byte parity with the original 5-line `server.js` |
| `GET /health` | `application/json` body `{status:"ok", timestamp:<ISO8601>}` | Liveness probe (F-011) — consumed by load balancers and container runtimes |
| `GET /health/ready` | `application/json` body `{status:"ready", timestamp:<ISO8601>}` | Readiness probe (F-011) — consumed by Kubernetes-style orchestrators |

The route aggregator in `src/routes/index.js` mounts the `/health` router **before** the root `/` router (per ADR-008 in Section 5.3.6). This ordering is mandatory: because Express matches routes in registration order, mounting `/health` first guarantees liveness and readiness probes remain reachable even if root-level routing is later expanded.

Any request that does not match one of the three endpoints above is routed to the **404 handler** registered in `src/app.js` immediately before the centralized error handler. The 404 handler synthesizes an `Error` with `statusCode = 404` and forwards it to the error middleware via `next(error)`, which emits a JSON error response.

#### 6.3.2.3 Authentication and Authorization Framework

##### 6.3.2.3.1 Current Posture

**No authentication or authorization layer is implemented.** All three endpoints are publicly addressable and respond to any unauthenticated HTTP client.

| Concern | Disposition | Source |
|---------|-------------|--------|
| Authentication scheme | None | Section 5.4.4: "The system serves a single unauthenticated, publicly addressable endpoint that returns static content" |
| Session management | None | No session middleware, no cookies, no JWT |
| Token validation | None | No bearer-token or API-key middleware |
| Authorization model | None | No RBAC, no ABAC, no policy engine |
| Identity provider integration | None | Section 3.4.4 excludes Auth0, Okta, Cognito, and OAuth/SAML/OIDC |

##### 6.3.2.3.2 Future Integration Point

When authentication is required by a future endpoint, the documented integration point is a **new middleware stage inserted between CORS (stage 2) and compression (stage 3)** of the 8-stage pipeline. The rationale per Section 5.4.4 is that authentication failures should still receive security headers (Helmet) and CORS evaluation but should not consume the cost of response compression.

#### 6.3.2.4 Rate Limiting Strategy

**No rate limiting is implemented.** Per Section 1.3.2, rate limiters and request validators (e.g., `express-rate-limit`, Joi, `express-validator`) are explicitly out of scope for the current phase. The `package.json` dependency manifest contains no rate-limiting library.

Rate limiting, if required, must be applied either:

- **Upstream of the application** by a reverse proxy, load balancer, or API gateway (none of which exist in scope per Section 3.6.7), or
- **In a future phase** as a new middleware stage inserted into the 8-stage pipeline (the same integration point recommended for authentication).

#### 6.3.2.5 Versioning Approach

**No API versioning is currently implemented.** Per Section 1.3.2, API versioning is listed under "Future Phase Considerations" with the specific proposal of introducing `/v1`, `/v2` route prefixes for backward-compatible API evolution.

| Versioning Mechanism | Status | Notes |
|----------------------|--------|-------|
| URL path versioning (`/v1`, `/v2`) | Not implemented | Listed as future-phase candidate |
| Header-based versioning (`Accept` or custom header) | Not implemented | Not under consideration |
| Query-parameter versioning (`?v=1`) | Not implemented | Not under consideration |
| Media-type versioning (`application/vnd.example.v1+json`) | Not implemented | Not under consideration |

The current endpoint contracts (`GET /`, `GET /health`, `GET /health/ready`) are considered stable and unversioned for the present phase. The byte-for-byte response contract of `GET /` is documented in Section 1.2.3 as a hard backward-compatibility constraint.

#### 6.3.2.6 Documentation Standards

**No formal API specification artifact exists.** Per Section 1.3.2, OpenAPI/Swagger specifications, Postman collections, and automated documentation generation are explicitly excluded from the current scope.

| Documentation Artifact | Status | Substitute |
|------------------------|--------|------------|
| OpenAPI / Swagger spec | Not generated | Endpoint table in this section and Section 5.1.2 |
| Postman collection | Not maintained | Manual `curl` examples in `README.md` |
| API reference site | Not published | `README.md` "API Endpoints" section |
| Inline annotations | Present | JSDoc comments in `src/routes/api.routes.js` and `src/routes/health.routes.js` |

Because the API surface comprises only three endpoints with deterministic, fixed-shape responses, the cost of a formal specification artifact is judged disproportionate to the value it would provide at the current phase. Section 1.3.2 explicitly anticipates the introduction of OpenAPI in a future phase if the endpoint count or contract complexity grows.

#### 6.3.2.7 Security Middleware Pipeline (Cross-Cutting Integration Concern)

While the system has no authentication or rate-limiting integration, the request pipeline includes a **comprehensive security middleware stack** that constitutes the system's primary integration with HTTP security standards. The 8-stage pipeline registered in `src/app.js` is documented below; stages 1–6 are cross-cutting concerns applied to every request, stage 7 is route dispatch, and stage 8 is the centralized error handler.

| Stage | Middleware | Package & Version | Role |
|-------|------------|-------------------|------|
| 1 | `helmet()` | helmet@8.1.0 | Sets CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy headers |
| 2 | `cors()` | cors@2.8.5 | Cross-origin policy (default: wildcard — hardening pending per Section 2.4.6) |
| 3 | `compression()` | compression@1.8.1 | gzip response compression above ~1 KB threshold |
| 4 | `express.json()` | Express 4.22.1 built-in | JSON body parsing for `application/json` |
| 5 | `express.urlencoded({extended: true})` | Express built-in | URL-encoded form body parsing |
| 6 | `morgan(format, {stream})` | morgan@1.10.1 | HTTP access logging — `combined` (prod) / `dev` (other) |
| 7 | Route Aggregator | — | Route matching: `/health` first, then `/` |
| 8 | Error Handler | — | 4-argument signature error funnel (`errorHandler.js`) |

The stage order is an **architectural constraint, not a stylistic preference**. Helmet must be first to ensure security headers apply to every response (including error responses); the centralized error handler must be last so that errors propagated via `next(err)` from any prior middleware are funneled into a single response path.

#### 6.3.2.8 API Architecture Diagram

The diagram below depicts the complete API architecture: the 8-stage middleware pipeline, the route aggregator's two-router structure, and the funneling of unmatched routes into the centralized error handler.

```mermaid
flowchart TB
    CLIENT([External HTTP Client<br/>browser, curl, load balancer,<br/>orchestrator])

    subgraph EXPRESS["Express Application - src/app.js"]
        S1[Stage 1: Helmet<br/>CSP, HSTS, X-Frame-Options,<br/>X-Content-Type-Options, Referrer-Policy]
        S2[Stage 2: CORS<br/>Default: wildcard origins<br/>Hardening pending]
        S3[Stage 3: Compression<br/>gzip above ~1 KB threshold]
        S4[Stage 4: express.json<br/>application/json bodies]
        S5[Stage 5: express.urlencoded<br/>extended: true]
        S6[Stage 6: Morgan<br/>combined / dev format<br/>stream into Winston http level]

        subgraph ROUTER["Stage 7: Route Aggregator - src/routes/index.js"]
            HEALTH_ROUTER[Health Router mounted at /health<br/>src/routes/health.routes.js]
            API_ROUTER[API Router mounted at /<br/>src/routes/api.routes.js]
            H404[404 Handler<br/>Error with statusCode 404]
        end

        S8[Stage 8: Error Handler<br/>src/middleware/errorHandler.js<br/>4-argument signature, MUST be last]
    end

    CLIENT -->|HTTP/1.1 request| S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> HEALTH_ROUTER
    HEALTH_ROUTER -->|miss| API_ROUTER
    API_ROUTER -->|miss| H404
    H404 -->|next error| S8
    HEALTH_ROUTER -->|GET /health or /health/ready<br/>application/json| CLIENT
    API_ROUTER -->|GET / text/plain<br/>Hello, World!| CLIENT
    S8 -->|JSON error response<br/>masked in production| CLIENT
```

---

### 6.3.3 Message Processing (Non-Applicable, Except Error Handling)

#### 6.3.3.1 Definitive Non-Applicability Statement

**Message processing, as conventionally framed, is not applicable to this system.** The system has no event-driven flows, no message broker dependencies, no stream processing framework, no background workers, and no scheduled jobs.

This declaration is supported directly by Section 5.3.2's rejection table, which explicitly rejects async messaging on the grounds that "no background work or event distribution requirements exist," and by Section 1.3.2, which lists "No message queue integration (RabbitMQ, Kafka, SQS)" among the explicit out-of-scope items.

#### 6.3.3.2 Non-Applicability Matrix for Message Processing

| Prompt Sub-Topic | Disposition | Justification |
|------------------|-------------|---------------|
| Event processing patterns | **Not applicable** | No event sources or sinks; all flows are synchronous request/response |
| Message queue architecture | **Not applicable** | No RabbitMQ, Kafka, SQS, or Pub/Sub client in `package.json` |
| Stream processing design | **Not applicable** | No stream processing framework; the only "stream" usage is Morgan→Winston log adapter |
| Batch processing flows | **Not applicable** | No scheduled jobs, no queue workers, no cron tasks; no `node-cron` or `bull`/`bullmq` dependencies |
| Error handling strategy | **Applicable** | Three-class error routing exists and is documented in Section 6.3.3.3 below |

#### 6.3.3.3 Error Handling Strategy (Applicable)

Although message processing is absent, the system implements a sophisticated **three-class error-routing architecture** that operates as the cross-cutting integration layer for all failure events. The architecture is documented in detail in Section 5.4.3 and reproduced here in the integration-architecture lens.

##### 6.3.3.3.1 Error Class Routing Table

| Error Class | Source | Handler | Disposition |
|-------------|--------|---------|-------------|
| Request-bound error | `next(err)` from middleware or route | `errorHandler.js` (Stage 8) | Structured log + environment-aware JSON response |
| Listener bind failure | `server.on('error')` (EACCES, EADDRINUSE) | `server.js` lines 103–125 | Log + `process.exit(1)`; PM2 supervisor escalates |
| Uncaught exception | `process.on('uncaughtException')` | `server.js` ~line 200 | Log + `gracefulShutdown('uncaughtException')` |
| Unhandled rejection | `process.on('unhandledRejection')` | `server.js` ~line 215 | Log + `gracefulShutdown('unhandledRejection')` |

##### 6.3.3.3.2 Error Response Construction (`src/middleware/errorHandler.js`)

The centralized error handler resolves the HTTP status code from `err.statusCode || err.status || 500` and constructs the response body in an environment-aware manner:

| Environment | 5xx Response Body | 4xx Response Body |
|-------------|-------------------|-------------------|
| `production` | `{status: "error", message: "Internal server error"}` (masked) | `{status: "error", message: err.message}` |
| Non-production | `{status: "error", message, stack, statusCode, code?, details?}` | Same — verbose for development convenience |

Every request-bound error is logged with the structured context `{method, url, ip, userAgent, stack, timestamp}` via the Winston singleton at the `error` level. This logging is the substitute for a message-queue-based error event stream: errors are captured, structured, and emitted to the log sink rather than to a broker topic.

##### 6.3.3.3.3 Error Handling Philosophy and Retry Posture

The error-handling philosophy (Section 5.4.3) is stated as: **"fail fast on bootstrap errors, drain gracefully on runtime errors, and never attempt to retry."**

Per ADR-009 in Section 5.3.6, **no in-application retry logic** is implemented because there are no external dependencies that could exhibit transient failure. This is the architecturally defining decision that distinguishes this system from systems with integration retry/backoff/circuit-breaker requirements:

| Resilience Pattern | Status | Rationale |
|--------------------|--------|-----------|
| In-application retry | **Not implemented** | ADR-009; no external dependencies to retry |
| Exponential backoff | **Not implemented** | No retry to back off |
| Circuit breaker | **Not implemented** | No downstream call surface to circuit-break |
| Bulkhead isolation | **Not implemented** | No concurrent downstream calls to isolate |
| Fallback responses | **Not implemented** | Binary respond-or-restart model (Section 6.1.5.5) |
| Dead-letter queue | **Not applicable** | No queue exists |

#### 6.3.3.4 Message Flow Diagram (Documenting Absence)

Because the system has no message processing tier, a conventional message flow diagram cannot be drawn. The diagram below depicts the system's **synchronous request-response flow** and explicitly marks the absent message-processing components with dashed boundaries for documentary clarity.

```mermaid
flowchart LR
    CLIENT([HTTP Client]) -->|Synchronous<br/>HTTP/1.1 request| EXPRESS[Express Pipeline<br/>8 Stages]

    EXPRESS -->|Stage 6 Morgan<br/>stream.write| WINSTON[Winston Logger<br/>Singleton]
    EXPRESS -->|Stage 7 Route Match| HANDLER[Synchronous Handler<br/>Hello / Health / Ready]
    EXPRESS -->|Stage 8 Error| ERRH[Error Handler<br/>Structured log + JSON]

    HANDLER -->|Synchronous response| CLIENT
    ERRH -->|JSON error response| CLIENT
    ERRH -->|logger.error| WINSTON

    WINSTON -->|Console transport| STDOUT[stdout / stderr]
    WINSTON -->|File transports<br/>prod or LOG_TO_FILE| LOGFILE[logs/combined-DATE.log<br/>logs/error-DATE.log]

    subgraph ABSENT["Absent Message Processing Tier - For Reference Only"]
        QUEUE[(No Message Queue<br/>RabbitMQ / Kafka / SQS)]
        STREAM[(No Stream Processor<br/>Kafka Streams / Kinesis)]
        BATCH[(No Batch Workers<br/>Cron / Queue Consumers)]
        EVENTBUS[(No Event Bus<br/>EventEmitter for cross-process)]
    end

    HANDLER -.->|No path exists| QUEUE
    HANDLER -.->|No path exists| STREAM
    HANDLER -.->|No path exists| BATCH
    HANDLER -.->|No path exists| EVENTBUS

    style QUEUE stroke-dasharray: 5 5
    style STREAM stroke-dasharray: 5 5
    style BATCH stroke-dasharray: 5 5
    style EVENTBUS stroke-dasharray: 5 5
    style ABSENT stroke-dasharray: 5 5
    style LOGFILE fill:#fef3c7
```

Key observations from the diagram:

- The **only stream-style integration in the system** is the Morgan→Winston `stream.write` adapter, which is a stylistic Node.js stream interface used to bridge a text-line producer (Morgan) to a structured logger (Winston). It is not a stream processor in the data-engineering sense.
- The dashed boundary around the "Absent Message Processing Tier" emphasizes that none of those components exist in the deployed system.
- The yellow-tinted log files are the **only** durable persistence in the system; they are operational logs, not application data, and they are produced by the synchronous request flow as a side effect rather than as a primary data product.

---

### 6.3.4 External Systems (Largely Non-Applicable)

#### 6.3.4.1 Third-Party Integration Patterns

**Third-party integrations are entirely absent from the system.** Per Section 3.4.1: "A foundational characteristic of this system is its complete absence of third-party service integrations."

The following service categories are explicitly excluded from the integration surface per Section 3.4.4:

| Excluded Category | Examples | Status |
|-------------------|----------|--------|
| Authentication Providers | Auth0, Okta, Cognito, OAuth/SAML/OIDC providers | Not integrated |
| Cloud Platform SDKs | AWS, GCP, Azure SDKs | Not integrated |
| APM / Observability Vendors | New Relic, DataDog, Dynatrace, AppDynamics | Not integrated |
| Message Queues / Event Brokers | RabbitMQ, Kafka, AWS SQS, Google Pub/Sub | Not integrated |
| External Secrets Management | HashiCorp Vault, AWS Secrets Manager, Azure Key Vault | Not integrated |
| Service Mesh | Istio, Linkerd, Consul Connect | Not integrated |
| Third-Party APIs | Any external HTTP API client | Not integrated |
| AI/ML Frameworks | Langchain, OpenAI SDK, Anthropic SDK | Not integrated |

No outbound HTTP client library (`axios`, `node-fetch`, `got`, `request`, native `fetch`) appears in the `package.json` dependency manifest, confirming the absence of third-party API consumption.

#### 6.3.4.2 Legacy System Interfaces

**Legacy system integration is not applicable.** The `hello_world` repository is itself a **migration target** (replacing the original 5-line `server.js`) per Section 1.1.2, not a system that integrates with legacy infrastructure. There are no:

- Mainframe interfaces (no IBM MQ, no z/OS connectors)
- Legacy database interfaces (no Oracle, no Sybase, no DB2)
- File-based EDI or batch exchange interfaces (no FTP/SFTP polling, no flat-file ingestion)
- COM/CORBA/SOAP-based legacy service consumption
- Direct TCP socket protocols (other than HTTP itself)

The system communicates exclusively via standard HTTP/1.1 and POSIX signals — both modern, vendor-neutral mechanisms that do not constitute "legacy" interfaces in the integration-architecture sense.

#### 6.3.4.3 API Gateway Configuration

**No API gateway is configured at the application layer.** Per Section 3.6.7, reverse proxies (Nginx, HAProxy, Traefik, Caddy) and API gateway products (Kong, Ambassador, AWS API Gateway) are explicitly out of scope for the current phase.

| API Gateway Concern | Disposition | Source |
|---------------------|-------------|--------|
| Gateway product (Kong, Ambassador, AWS API Gateway) | Not configured | Section 3.6.7 excludes reverse proxies and gateways |
| Ingress controller (nginx-ingress, Traefik) | Not configured | Same |
| Service mesh sidecar (Envoy, Istio) | Not configured | Section 3.4.4 excludes service mesh |
| TLS termination | Delegated upstream | Section 6.3.2.1.1 |
| Load balancing | OS-level only | PM2 cluster mode round-robin (Section 6.1.3.4) |
| Cross-cutting policy (authn, rate limit, IP filtering) | Application middleware future-phase | Section 6.3.2.3, Section 6.3.2.4 |

Load balancing across worker processes is performed by **OS-level round-robin dispatch** built into the Node.js `cluster` module and orchestrated by PM2 (per Section 6.1.3.4). This is not an API gateway in any conventional sense; it is a process-level traffic distributor with no awareness of HTTP semantics.

External load balancers and orchestrators **are expected** to front the application if it is deployed to multiple hosts; that concern is delegated to the deployment platform and is intentionally not addressed at the application layer.

#### 6.3.4.4 Standardized Integration Contracts (Applicable)

Although vendor-specific integrations are absent, the system exposes and consumes a small set of **standardized, vendor-agnostic integration contracts** that allow it to participate in conventional enterprise operational tooling without coupling to any specific provider. These contracts are reproduced from Section 3.4.2 and Section 5.1.4:

| Contract | Mechanism | Consumer |
|----------|-----------|----------|
| Liveness probe | `GET /health` → `{status:"ok", timestamp:<ISO8601>}` | Load balancers, container runtimes |
| Readiness probe | `GET /health/ready` → `{status:"ready", timestamp:<ISO8601>}` | Kubernetes-style orchestrators |
| Process management | PM2 cluster mode declared in `ecosystem.config.js` | PM2 supervisor; operations tooling |
| Log aggregation sink | Winston JSON-line file transports writing to `logs/` | Future log aggregator (ELK, CloudWatch, DataDog, Splunk) |
| Environment configuration | `.env` file loaded via dotenv at bootstrap | Configuration management tooling (Ansible, Kubernetes ConfigMap, etc.) |
| Signal-based lifecycle | SIGTERM/SIGINT trigger graceful shutdown via single funnel | PM2, Docker, Kubernetes, init systems |

These contracts are designed to be **vendor-agnostic**: any HTTP-aware load balancer can poll `/health`, any process supervisor that delivers POSIX signals can orchestrate graceful shutdown, any log aggregator capable of tailing JSON log files can consume `logs/` output, and any configuration management tool that can place a `.env` file or set environment variables can configure the application.

#### 6.3.4.5 Inbound and Outbound Interface Summary

The complete interface inventory of the system is reproduced below from Section 5.1.1.3:

##### 6.3.4.5.1 Inbound Interfaces

| Interface | Protocol/Format | Source |
|-----------|-----------------|--------|
| HTTP requests | HTTP/1.1 over TCP, default port 3000 | External clients |
| Lifecycle control | POSIX signals (SIGTERM, SIGINT) | Operators, PM2, Docker, Kubernetes |
| Configuration | KEY=VALUE format via `.env` + dotenv | Filesystem at process start |

##### 6.3.4.5.2 Outbound Interfaces

| Interface | Mechanism | Destination |
|-----------|-----------|-------------|
| Standard output (stdout) | `console.log` and Winston console transport | Process stdout (captured by PM2 → `logs/out.log`, `logs/combined.log`) |
| Standard error (stderr) | `console.error` and Winston console transport | Process stderr (captured by PM2 → `logs/error.log`) |
| File-based logs | Winston daily-rotating file transports | `logs/combined-YYYY-MM-DD.log`, `logs/error-YYYY-MM-DD.log` |

##### 6.3.4.5.3 Explicitly Absent Interfaces

The following interfaces are **deliberately absent** and constitute the integration boundaries of the system per Section 5.1.1.3:

| Absent Interface | Status |
|------------------|--------|
| Outbound HTTP/HTTPS calls | Not implemented; no HTTP client library present |
| Database connections | Not implemented; no driver present (per ADR-010) |
| Message queue / broker participation | Not implemented; no broker client present |
| Service mesh sidecars or proxies | Not deployed |
| Email / SMS / push notification dispatch | Not implemented |
| Webhook delivery (outbound) | Not implemented |

#### 6.3.4.6 Integration Flow Diagram

The diagram below depicts the complete integration surface of the system: inbound HTTP from external clients (potentially routed through external infrastructure), PM2 process supervision, signal-based lifecycle, and the log file persistence as the only outbound side effect. Crucially, **no arrow exits the worker pool toward any external service** — this is the architectural property that renders most Integration Architecture concerns non-applicable.

```mermaid
flowchart TB
    subgraph ExternalActors["External Operational Actors"]
        BROWSER[Browser / curl<br/>End-user HTTP client]
        LB[Load Balancer<br/>HTTP-aware]
        K8S[Kubernetes / Orchestrator<br/>Health probe consumer]
        OPER[Operator / PM2 CLI<br/>Lifecycle control]
        OS[OS Init System<br/>Signal source]
    end

    subgraph DeploymentHost["Single Deployment Host"]
        PM2SUP[PM2 Supervisor<br/>ecosystem.config.js<br/>exec_mode: cluster]

        subgraph SharedSocket["Shared TCP Listen Socket - Port 3000"]
            DISPATCH[OS-level round-robin<br/>Node.js cluster module]
        end

        subgraph WorkerPool["Worker Pool - instances: max"]
            W1[Worker 1<br/>server.js + src/app.js<br/>Stateless]
            W2[Worker 2<br/>server.js + src/app.js<br/>Stateless]
            WN[Worker N<br/>server.js + src/app.js<br/>Stateless]
        end

        subgraph Persistence["Log File Persistence - Only outbound side effect"]
            COMBINED_LOG[logs/combined-DATE.log<br/>14d retention, gzip]
            ERROR_LOG[logs/error-DATE.log<br/>30d retention, gzip]
            PM2_LOGS[logs/out.log, logs/error.log<br/>PM2-managed]
        end

        ENV[.env file<br/>dotenv hydration]
    end

    subgraph AbsentExternalTier["Absent External Integration Tier - For Reference Only"]
        DB[(No Database)]
        BROKER[(No Message Broker)]
        APM[(No APM Vendor)]
        AUTH[(No Identity Provider)]
        VAULT[(No Secrets Manager)]
        EXT_API[(No External API)]
    end

    BROWSER -->|HTTP GET /| DISPATCH
    LB -->|HTTP GET /health liveness| DISPATCH
    K8S -->|HTTP GET /health/ready readiness| DISPATCH
    OPER -->|pm2 start / stop / restart| PM2SUP
    OS -->|SIGTERM / SIGINT| PM2SUP

    PM2SUP -->|fork cluster mode| W1
    PM2SUP -->|fork cluster mode| W2
    PM2SUP -->|fork cluster mode| WN
    PM2SUP -->|Signal propagation| W1
    PM2SUP -->|Signal propagation| W2
    PM2SUP -->|Signal propagation| WN

    DISPATCH --> W1
    DISPATCH --> W2
    DISPATCH --> WN

    ENV -->|Per-worker hydration| W1
    ENV -->|Per-worker hydration| W2
    ENV -->|Per-worker hydration| WN

    W1 -->|Winston file transports| COMBINED_LOG
    W2 -->|Winston file transports| COMBINED_LOG
    WN -->|Winston file transports| COMBINED_LOG
    W1 -->|error-level only| ERROR_LOG
    W2 -->|error-level only| ERROR_LOG
    WN -->|error-level only| ERROR_LOG
    PM2SUP -->|merge_logs: true| PM2_LOGS

    W1 -.->|No connection exists| DB
    W1 -.->|No connection exists| BROKER
    W1 -.->|No connection exists| APM
    W1 -.->|No connection exists| AUTH
    W1 -.->|No connection exists| VAULT
    W1 -.->|No connection exists| EXT_API

    style DB stroke-dasharray: 5 5
    style BROKER stroke-dasharray: 5 5
    style APM stroke-dasharray: 5 5
    style AUTH stroke-dasharray: 5 5
    style VAULT stroke-dasharray: 5 5
    style EXT_API stroke-dasharray: 5 5
    style AbsentExternalTier stroke-dasharray: 5 5
    style COMBINED_LOG fill:#fef3c7
    style ERROR_LOG fill:#fef3c7
    style PM2_LOGS fill:#fef3c7
```

Observations:

- **Five inbound integration paths** exist: end-user HTTP, load-balancer liveness, orchestrator readiness, operator CLI commands, and OS init signal delivery.
- **The only outbound side effects** are log file writes and stdout/stderr emissions; no arrow exits the worker pool toward any external service.
- **The dashed external tier** is shown only for reference and explicitly contradicts the prompt's default assumption that external systems exist.

---

### 6.3.5 Key Sequence Diagrams

The two sequence diagrams below depict the principal integration flows: a successful synchronous HTTP request from external client to response, and the signal-based graceful shutdown funnel triggered by orchestrator-initiated termination.

#### 6.3.5.1 Request-Response Sequence (HTTP Integration Path)

```mermaid
sequenceDiagram
    autonumber
    participant Client as External HTTP Client
    participant LB as Load Balancer<br/>(optional)
    participant PM2 as PM2 Supervisor<br/>+ OS Listen Socket
    participant Worker as Worker Process<br/>(Express App)
    participant Pipeline as 8-Stage Middleware<br/>(Helmet→...→Morgan)
    participant Router as Route Aggregator
    participant Logger as Winston Singleton
    participant Files as logs/ Filesystem

    Client->>LB: HTTP/1.1 GET /health
    LB->>PM2: HTTP/1.1 GET /health (TCP port 3000)
    PM2->>Worker: Round-robin dispatch to worker
    Worker->>Pipeline: Request enters Stage 1 (Helmet)
    Pipeline->>Pipeline: Stage 2 CORS evaluation
    Pipeline->>Pipeline: Stage 3 Compression wrapper installed
    Pipeline->>Pipeline: Stages 4-5 Body parsers (no-op for GET)
    Pipeline->>Logger: Stage 6 Morgan logs request line at http level
    Logger->>Files: Append to logs/combined-DATE.log
    Pipeline->>Router: Stage 7 Route match
    Router->>Router: /health prefix matched, dispatch to handler
    Router->>Worker: Handler returns {status:"ok",timestamp:ISO}
    Worker->>Pipeline: Response with security headers + compression
    Pipeline->>PM2: HTTP/1.1 200 application/json
    PM2->>LB: HTTP/1.1 200 application/json
    LB->>Client: HTTP/1.1 200 application/json
```

#### 6.3.5.2 Graceful Shutdown Signal Funnel (Lifecycle Integration Path)

```mermaid
sequenceDiagram
    autonumber
    participant Orchestrator as Orchestrator<br/>(PM2 / K8s / Docker)
    participant PM2 as PM2 Supervisor
    participant Worker as Worker Process<br/>(server.js)
    participant Funnel as gracefulShutdown<br/>Single Funnel
    participant Server as HTTP Server<br/>(server.close)
    participant Logger as Winston Singleton
    participant Files as logs/ Filesystem

    Orchestrator->>PM2: Initiate stop (pm2 stop / K8s preStop)
    PM2->>Worker: Send SIGTERM
    Worker->>Funnel: process.on SIGTERM triggers funnel
    Funnel->>Funnel: Check isShuttingDown guard (idempotent)
    Funnel->>Funnel: Set isShuttingDown = true
    Funnel->>Logger: Log "Received SIGTERM, starting graceful shutdown"
    Logger->>Files: Append shutdown log
    Funnel->>Funnel: Start 30s SHUTDOWN_TIMEOUT timer
    Funnel->>Server: server.close(callback) - drain connections
    Server->>Server: Stop accepting new TCP connections
    Server->>Server: Wait for in-flight requests to complete
    alt Drain completes within 30s
        Server->>Funnel: Close callback invoked (success)
        Funnel->>Logger: Log "Server closed successfully"
        Logger->>Files: Append success log
        Funnel->>Worker: process.exit(0)
    else Drain exceeds 30s
        Funnel->>Logger: Log timeout warning
        Logger->>Files: Append timeout log
        Funnel->>Worker: process.exit(1) - forced
    end
    Worker->>PM2: Process exit reported
    PM2->>Orchestrator: Worker stopped (within kill_timeout 5s)
```

The 30-second `SHUTDOWN_TIMEOUT` versus PM2's `kill_timeout: 5000ms` asymmetry is intentional and acknowledged in ADR-005 (Section 5.3.6): the application is expected to drain in well under 5 seconds under normal operation, and PM2's SIGKILL is the safety net rather than the primary termination path.

---

### 6.3.6 Outstanding Integration-Related Work

Per Section 2.4.6 (Implementation Considerations — Outstanding Work), the following integration-adjacent items are tracked for completion prior to production deployment:

| # | Task | Effort | Impact |
|---|------|--------|--------|
| 3 | CORS Configuration Review — replace wildcard with explicit origin allow-list | 0.5h | Production hardening; tightens Stage 2 of the middleware pipeline |
| 4 | Log Aggregation Setup — wire `logs/combined-*.log` to CloudWatch / ELK / equivalent | 1.5h | External observability integration via the standardized log sink contract |
| 6 | Security Audit — review Helmet defaults and CORS posture | 1.0h | Hardens Stages 1–2 of the pipeline |

These tasks do **not** introduce new external integration dependencies; they refine the configuration of integration contracts that already exist (CORS policy, log sink consumer wiring, security header defaults).

---

### 6.3.7 Cross-References

For topics adjacent to this section, readers should consult:

| Topic | Canonical Location |
|-------|-------------------|
| System boundaries and inbound/outbound interface inventory | Section 5.1.1.3 |
| External integration contract registry | Section 5.1.4 |
| Third-party service exclusion list | Section 3.4.4 |
| Architectural style and Application Factory pattern | Section 5.1.1.1 |
| Middleware pipeline component details | Section 5.2 |
| Communication pattern decision record (rejections) | Section 5.3.2 |
| ADR-008 (Health router precedence) | Section 5.3.6 |
| ADR-009 (No in-application retry) | Section 5.3.6 |
| ADR-010 (No database) | Section 5.3.6 |
| Authentication / authorization (current posture: absent) | Section 5.4.4 |
| Error handling architecture detail | Section 5.4.3 |
| HTTP request lifecycle workflow | Section 4.1.2.2 |
| Graceful shutdown workflow | Section 4.1.2.5 |
| Logging integration flow (Morgan → Winston → Filesystem) | Section 4.1.3.1 |
| PM2 cluster lifecycle and worker topology | Section 4.1.3.2, Section 6.1.3 |
| Environment variable hydration flow | Section 4.1.3.3 |
| Performance SLAs for the API surface | Section 5.4.5 |
| Worker fault tolerance and resilience | Section 6.1.5 |

---

### 6.3.8 References

#### 6.3.8.1 Source Files Examined

- `server.js` — HTTP server bootstrap; single `gracefulShutdown(signal)` funnel; four signal/event handlers (SIGTERM, SIGINT, uncaughtException, unhandledRejection); listener error handlers for EACCES / EADDRINUSE; 30-second `SHUTDOWN_TIMEOUT` timer.
- `ecosystem.config.js` — PM2 cluster mode declarative configuration; integration with PM2 supervisor; log file paths; environment-specific blocks for dev/prod/staging.
- `src/app.js` — Application Factory pattern; 8-stage middleware pipeline registration (helmet → cors → compression → json → urlencoded → morgan → routes → errorHandler); 404 handler.
- `src/routes/index.js` — Route aggregator mounting `/health` router before root `/` router per ADR-008.
- `src/routes/api.routes.js` — `GET /` endpoint returning `Hello, World!\n` as `text/plain`.
- `src/routes/health.routes.js` — `GET /health` (liveness) and `GET /health/ready` (readiness) endpoints; both return JSON with ISO-8601 timestamp; no dependency checks performed.
- `src/middleware/errorHandler.js` — Environment-aware 4-argument error handler; 5xx masking in production; structured logging with `{method, url, ip, userAgent, stack, timestamp}` context.
- `src/middleware/requestLogger.js` — Morgan factory with environment-aware format selection; Winston stream adapter integration.
- `src/middleware/index.js` — Barrel export for error handler and request logger middleware modules.
- `src/config/index.js` — dotenv loading; `validateConfig` for PORT (0–65535), NODE_ENV regex, LOG_LEVEL enum; `Object.freeze` on configuration object.
- `src/config/logger.config.js` — Static Winston configuration constants (custom levels, colors, formats, transports).
- `src/utils/logger.js` — Winston singleton; console transport plus optional daily-rotating file transports; `exitOnError: false`; per-transport `handleExceptions` / `handleRejections`.
- `package.json` — Production dependency manifest (helmet@8.1.0, cors@2.8.5, compression@1.8.1, morgan@1.10.1, winston@3.19.0, express@4.22.1); confirmed absence of database, broker, HTTP-client, and auth-provider dependencies; `engines.node >= 18.0.0`.
- `package-lock.json` — Lockfile (version 3, 141 packages, 0 vulnerabilities); confirmed transitive dependency surface contains no integration libraries.
- `.env.example` — Environment variable template with PORT, NODE_ENV, LOG_LEVEL only; no broker URLs, database connection strings, or third-party credentials.
- `README.md` — Documentation including endpoint list, environment variables, scripts, and deployment instructions.

#### 6.3.8.2 Folders Explored

- `/` (repository root) — Bootstrap files (`server.js`, `ecosystem.config.js`), configuration files (`package.json`, `.env.example`), documentation (`README.md`), source tree (`src/`).
- `src/` — Application source root: `app.js`, `config/`, `middleware/`, `routes/`, `utils/`.
- `src/routes/` — Three route modules: `index.js` (aggregator), `health.routes.js`, `api.routes.js`.
- `src/middleware/` — Three middleware modules: `errorHandler.js`, `requestLogger.js`, `index.js` (barrel).
- `src/config/` — Two configuration modules: `index.js` (env loader and validator), `logger.config.js` (Winston policy).
- `src/utils/` — Single logger utility (`logger.js`) implementing the Winston singleton.

#### 6.3.8.3 Technical Specification Sections Referenced

- **Section 1.1 EXECUTIVE SUMMARY** — Project overview and integration baseline.
- **Section 1.2 SYSTEM OVERVIEW** — Integration matrix, 12-component inventory, success criteria.
- **Section 1.3 SCOPE** — In-scope/out-of-scope boundaries; explicit exclusion of message queues, rate limiting, OpenAPI/Swagger, API versioning, and third-party APIs.
- **Section 2.1 FEATURE CATALOG** — Features F-010 (Hello World), F-011 (Health probes), F-012 (404 handler), F-013 (error middleware), F-014 (env config), F-015 (logging), F-016 (PM2 cluster).
- **Section 2.4 IMPLEMENTATION CONSIDERATIONS** — Outstanding work table (CORS hardening, log aggregation setup, security audit).
- **Section 3.2 FRAMEWORKS & LIBRARIES** — Express 4.22.1, Helmet 8.1.0, CORS 2.8.5, Compression 1.8.1, Morgan 1.10.1, Winston 3.19.0.
- **Section 3.4 THIRD-PARTY SERVICES** — Definitive non-integration statement; standardized contract registry; explicitly excluded service categories.
- **Section 3.6 DEVELOPMENT & DEPLOYMENT** — PM2 details; excluded technologies (Docker, Kubernetes, reverse proxies).
- **Section 4.1 SYSTEM WORKFLOWS** — HTTP request pipeline, bootstrap flow, integration flows (logging, PM2 cluster, env hydration), graceful shutdown.
- **Section 4.3 TECHNICAL IMPLEMENTATION** — Error classification, retry/fallback rationale (none).
- **Section 5.1 HIGH-LEVEL ARCHITECTURE** — Boundaries, integration patterns, external integration points, data flow.
- **Section 5.2 COMPONENT DETAILS** — Per-component documentation including request and shutdown sequence diagrams.
- **Section 5.3 TECHNICAL DECISIONS** — Architecture style decisions; communication pattern rejections; ADR-008 (health router precedence), ADR-009 (no retry), ADR-010 (no database).
- **Section 5.4 CROSS-CUTTING CONCERNS** — Observability, logging, error patterns, authentication (none), performance SLAs.
- **Section 6.1 Core Services Architecture** — Single-service worker topology; OS-level load balancing; non-applicability framing template.
- **Section 6.2 DATABASE DESIGN** — Stateless property; no persistence; non-applicability framing template adapted for this section.

## 6.4 Security Architecture

### 6.4.1 Applicability Assessment

#### 6.4.1.1 Hybrid Applicability Declaration

**Detailed Security Architecture, as conventionally framed around Authentication Framework, Authorization System, and full Data Protection sub-topics, is not applicable for this system.** The `hello_world` repository implements a **stateless, unauthenticated, publicly addressable HTTP service** that exposes exactly three endpoints (`GET /`, `GET /health`, `GET /health/ready`), each of which returns static content with no protected resources, no user accounts, no domain data, and no persistent state.

However, a substantial set of **standard security practices** ARE implemented as defense-in-depth measures at the HTTP, process, configuration, and filesystem layers. This section therefore takes a **hybrid documentation approach**:

1. It explicitly declares non-applicability for the canonical Authentication Framework, Authorization System, and database-class Data Protection sub-topics, with authoritative source citations.
2. It documents in full the standard security practices that ARE present (Helmet security headers, CORS policy, information disclosure prevention, secrets management, input validation, process-level fail-fast semantics, and restart-budget protections).
3. It provides the required Mermaid diagrams (authentication flow, authorization flow, security zones) that visually communicate both the active defensive surface and the deliberate absence of identity tiers.
4. It documents the compliance disposition and operational audit-logging architecture.

#### 6.4.1.2 Authoritative Non-Applicability Citations

The non-applicability declaration for AuthN/AuthZ is supported by independent, mutually reinforcing statements across the Technical Specification:

| Specification Section | Authoritative Statement |
|----------------------|-------------------------|
| Section 5.4.4 | "No authentication or authorization layer is implemented. The system serves a single unauthenticated, publicly addressable endpoint that returns static content, plus two health endpoints that are designed to be polled without credentials." |
| Section 5.3.5 | "Authentication and authorization are deliberately out of scope for this iteration. The system has no protected resources." |
| Section 3.4.4 | Authentication Providers (Auth0, Okta, Cognito), OAuth/SAML/OIDC flows, and External Secrets Management are explicitly excluded from third-party integrations |
| Section 1.3.2 | Out-of-Scope: user authentication, JWT, session management, RBAC, rate limiters, request validation libraries |
| Section 6.3.2.3 | "All three endpoints are publicly addressable and respond to any unauthenticated HTTP client" |
| Section 6.2.4.3 | "PII storage: Not applicable — no PII is collected or stored" |
| ADR-010 (Section 5.3.6) | "No database, cache, or session store" — eliminates the substrate for session management |

#### 6.4.1.3 Standard Security Practices Implemented

The security mechanisms that ARE present in the codebase, all sourced from `src/app.js`, `src/middleware/errorHandler.js`, `src/config/index.js`, `server.js`, and `ecosystem.config.js`, are summarized below and elaborated in Sections 6.4.5 through 6.4.8:

| Practice | Implementation Surface | Layer |
|----------|------------------------|-------|
| HTTP security headers | Helmet middleware (Stage 1 of 8-stage pipeline) | HTTP response layer |
| Cross-origin policy | CORS middleware (Stage 2 of 8-stage pipeline) | HTTP request layer |
| Information disclosure prevention | Error handler with environment-aware 5xx masking | Error response layer |
| Bounded body parsing | `express.json()` default ~100KB body size limit | HTTP request layer |
| Secrets management | `.env` file gitignored; dotenv environment loading | Configuration layer |
| Configuration input validation | `validateConfig` with port range, NODE_ENV regex, LOG_LEVEL enum | Configuration layer |
| Configuration immutability | `Object.freeze` applied to configuration object | Configuration layer |
| Process privilege fail-fast | EACCES error → `process.exit(1)` | Process layer |
| Graceful shutdown protection | Single funnel with idempotency guard and 30s timeout | Process layer |
| Restart-loop suppression | PM2 `max_restarts: 10` within `min_uptime: '10s'` | Process supervisor |

---

### 6.4.2 Authentication Framework — Not Applicable

#### 6.4.2.1 Definitive Non-Applicability Statement

**No authentication framework is implemented or required by this system.** The system has no concept of user identity, no login flows, no credentials, no tokens, no sessions, and no integration with any identity provider. Every endpoint is publicly addressable by any unauthenticated HTTP client.

This is consistent with Section 5.4.4's authoritative declaration and with the explicit out-of-scope boundary documented in Section 1.3.2 (Security & Identity exclusions).

#### 6.4.2.2 Authentication Sub-Topic Disposition Matrix

The table below maps each prompt-defined sub-topic of the Authentication Framework to its disposition in this system.

| Authentication Sub-Topic | Disposition | Justification |
|-------------------------|-------------|---------------|
| Identity management | Not applicable | No user accounts exist; no identity store is configured |
| Multi-factor authentication | Not applicable | No primary authentication factor exists to layer MFA upon |
| Session management | Not applicable | No session middleware, cookies, or token store; ADR-010 eliminates the session substrate |
| Token handling | Not applicable | No JWT, bearer-token, or API-key middleware; no `jsonwebtoken` or `passport` dependency in `package.json` |
| Password policies | Not applicable | No credentials are accepted, stored, or validated by the application |
| Identity provider integration | Not applicable | Section 3.4.4 excludes Auth0, Okta, Cognito, OAuth/SAML/OIDC |
| Credential transport security | Not applicable | No credentials traverse the application |

#### 6.4.2.3 Authentication Flow Diagram (Documenting Absence)

Because no authentication exists, a conventional authentication sequence cannot be drawn. The diagram below depicts the **actual unauthenticated request flow** and explicitly marks the **future integration point** documented in Section 5.4.4 where authentication middleware would be inserted if introduced in a future phase.

```mermaid
flowchart TB
    CLIENT([Any HTTP Client<br/>No credentials required])

    subgraph PIPELINE["Express 8-Stage Middleware Pipeline - src/app.js"]
        S1[Stage 1: Helmet<br/>Security headers applied unconditionally]
        S2[Stage 2: CORS<br/>Cross-origin policy evaluation]
        AUTH_GAP{{"Future Auth Insertion Point<br/>per Section 5.4.4 - NOT PRESENT"}}
        S3[Stage 3: Compression]
        S4[Stage 4: express.json]
        S5[Stage 5: express.urlencoded]
        S6[Stage 6: Morgan request logging]
        S7[Stage 7: Route Aggregator<br/>health routes then root]
        S8[Stage 8: Error Handler]
    end

    HANDLER[Synchronous Handler<br/>Returns response with no identity check]

    CLIENT -->|HTTP/1.1 request<br/>No Authorization header expected| S1
    S1 --> S2
    S2 -.->|Auth middleware would<br/>be inserted here| AUTH_GAP
    AUTH_GAP -.->|Currently no-op:<br/>request passes through| S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> S7
    S7 --> HANDLER
    HANDLER -->|HTTP 200 response<br/>No identity-linked data| CLIENT
    S7 -.->|Unmatched route| S8
    S8 -->|JSON error response| CLIENT

    style AUTH_GAP stroke-dasharray: 5 5,stroke:#f59e0b
```

The dashed `Future Auth Insertion Point` node visually communicates the architectural decision documented in Section 5.4.4: when authentication is required by a future endpoint, the appropriate integration point is a new middleware stage inserted between CORS (Stage 2) and Compression (Stage 3) of the pipeline. This positioning ensures that:

- Authentication failures still receive Helmet security headers (Stage 1 applies first).
- Authentication failures still pass through CORS evaluation (Stage 2 applies first).
- Authentication failures **skip the cost of compressing** the (likely small) failure response payload.

#### 6.4.2.4 Verification Evidence

The absence of authentication is independently verifiable from the source artifacts:

| Verification Source | Evidence |
|--------------------|----------|
| `src/app.js` (lines 39–100) | The 8-stage middleware registration contains no authentication middleware (no `passport.initialize()`, no `expressJwt`, no `express-session`) |
| `package.json` | Contains zero authentication-related dependencies (`passport`, `jsonwebtoken`, `express-session`, `oauth`, `oidc-client`, etc.) |
| `src/routes/api.routes.js` | `GET /` handler has no credential extraction or validation logic |
| `src/routes/health.routes.js` | `GET /health` and `GET /health/ready` handlers have no credential extraction or validation logic |
| `.env.example` | Contains no auth-related environment variables (no `JWT_SECRET`, `OAUTH_CLIENT_ID`, `SESSION_SECRET`) |

---

### 6.4.3 Authorization System — Not Applicable

#### 6.4.3.1 Definitive Non-Applicability Statement

**No authorization system is implemented or required by this system.** Authorization presupposes the existence of (a) authenticated subjects, (b) protected resources, and (c) policy rules that govern subject-resource interactions. None of these exist in the present system: there are no authenticated subjects (per Section 6.4.2), no protected resources (all three endpoints are public by design), and no policy substrate (no RBAC engine, no ABAC framework, no policy file).

#### 6.4.3.2 Authorization Sub-Topic Disposition Matrix

| Authorization Sub-Topic | Disposition | Justification |
|------------------------|-------------|---------------|
| Role-based access control (RBAC) | Not applicable | No roles defined; no role assignment store; no policy enforcement points |
| Permission management | Not applicable | No permission catalog; no permission grants or revocations |
| Resource authorization | Not applicable | All resources (the three endpoints) are public; no per-resource policy |
| Policy enforcement points (PEPs) | Not applicable | No middleware enforces access policy; no `req.user` context exists to evaluate |
| Policy decision points (PDPs) | Not applicable | No policy engine (OPA, Casbin, etc.) is integrated |
| Audit logging of authorization decisions | Not applicable | No decisions are made; HTTP access logs document request reception only |

#### 6.4.3.3 Authorization Flow Diagram (Documenting Public Access)

The diagram below depicts the system's effective authorization model: **unconditional public access** to all three endpoints. The diagram contrasts this with the conventional authorization decision flow (Subject → Policy Decision Point → Permit/Deny) which is absent from the system.

```mermaid
flowchart LR
    REQ([HTTP Request<br/>No identity attached])

    subgraph CURRENT["Current Authorization Model"]
        PUBLIC[Public Endpoint<br/>No policy check]
        DECISION{{"Effective Decision:<br/>PERMIT - always"}}
    end

    subgraph ABSENT["Absent Authorization Tier - For Reference Only"]
        PEP[(No Policy<br/>Enforcement Point)]
        PDP[(No Policy<br/>Decision Point)]
        PIP[(No Policy<br/>Information Point)]
        ROLES[(No Role Store)]
    end

    RESP([HTTP 200 Response<br/>Static content])

    REQ --> PUBLIC
    PUBLIC --> DECISION
    DECISION -->|Always Permit| RESP

    REQ -.->|No path exists| PEP
    PEP -.->|No path exists| PDP
    PDP -.->|No path exists| PIP
    PIP -.->|No path exists| ROLES

    style PEP stroke-dasharray: 5 5
    style PDP stroke-dasharray: 5 5
    style PIP stroke-dasharray: 5 5
    style ROLES stroke-dasharray: 5 5
    style ABSENT stroke-dasharray: 5 5
```

Observations from the diagram:

- The **effective authorization decision is unconditional PERMIT** for every request reaching the route layer.
- The **dashed Absent Authorization Tier** is shown only for reference; none of those components exist in the deployed system.
- The only request rejection path is the **404 handler** (which is a routing concern, not an authorization concern) for unmatched URLs.

#### 6.4.3.4 Future Integration Point

When authorization is required for a future endpoint, the appropriate integration point is the same architectural location identified for authentication (Section 6.4.2.3): a new middleware stage inserted between CORS (Stage 2) and Compression (Stage 3). The authorization middleware would typically be registered immediately after the authentication middleware so that authorization decisions can consume an established `req.user` context.

---

### 6.4.4 Data Protection (Limited Applicability)

#### 6.4.4.1 Data Protection Sub-Topic Disposition Matrix

The prompt's Data Protection sub-topics each require either application data at rest, cryptographic material managed by the application, or sensitive data fields that warrant masking. The system's stateless architecture renders most of these non-applicable, with the notable exceptions of secure communication (delegated upstream) and a narrow data masking implementation in the error handler.

| Data Protection Sub-Topic | Disposition | Canonical Reference |
|--------------------------|-------------|---------------------|
| Encryption at rest | Not applicable | Section 6.2.4.3: "no application data is at rest" |
| Key management | Not applicable | No cryptographic keys managed by the application; Section 3.4.4 excludes external secrets managers |
| Data masking rules | Applicable (narrow) | 5xx error responses masked in production; documented in Section 6.4.4.4 |
| Secure communication | Delegated upstream | TLS terminated by upstream infrastructure per Section 6.3.2.1.1 |
| Compliance controls | Limited applicability | GDPR/PII disposition in Section 6.4.9 |

#### 6.4.4.2 Encryption at Rest

**Not applicable.** The system has no database, no object storage, no message broker, and no caching tier. Per Section 6.2.4.3, "Data encryption at rest" is dispositioned as "Not applicable — no application data is at rest."

The only data on disk is the log file set in the `logs/` directory:

| Persistence Point | Encryption Status | Rationale |
|-------------------|-------------------|-----------|
| `logs/combined-YYYY-MM-DD.log` | Plaintext on local filesystem | Operational telemetry, not application data; encryption is a filesystem-layer concern |
| `logs/error-YYYY-MM-DD.log` | Plaintext on local filesystem | Same as above |
| Rotated archives (`.gz`) | gzip-compressed plaintext | Compression is for space, not confidentiality |
| `.env` configuration | Plaintext on local filesystem | Gitignored; filesystem permissions govern read access |

Filesystem-level encryption (e.g., LUKS, dm-crypt, EBS encryption) is a deployment-platform concern and is intentionally out of scope at the application layer.

#### 6.4.4.3 Encryption in Transit (TLS Delegation)

**The application does not terminate TLS.** Per Section 6.3.2.1.1, the TLS/HTTPS protocol attribute is documented as "Not terminated by application — Delegated to upstream infrastructure (load balancer, reverse proxy)." The application speaks **HTTP/1.1 over TCP only** on its listening port (default `3000`).

The rationale for delegating TLS termination is documented in Section 6.3.2.1.2 and reproduced below:

| Concern | Disposition | Owner |
|---------|-------------|-------|
| TLS certificate provisioning | Out of scope at application layer | Upstream infrastructure operator |
| TLS protocol version (TLS 1.2/1.3) | Out of scope at application layer | Upstream infrastructure operator |
| Cipher suite selection | Out of scope at application layer | Upstream infrastructure operator |
| Certificate rotation | Out of scope at application layer | Upstream infrastructure operator |
| HTTPS redirect | Out of scope at application layer | Upstream infrastructure operator |

Helmet's **Strict-Transport-Security (HSTS)** header is applied to all responses (per Section 6.4.5.1), which instructs browser clients to enforce HTTPS at the user-agent layer even when the application itself responds over HTTP. This is an explicit defense-in-depth control that compensates for the lack of in-process TLS.

#### 6.4.4.4 Data Masking Implementation

The system implements exactly **one data masking control**: production-environment masking of 5xx error response payloads in `src/middleware/errorHandler.js`. The control prevents stack trace and internal error detail leakage to HTTP clients.

| Masking Dimension | Behavior |
|-------------------|----------|
| Trigger condition | `NODE_ENV === 'production'` |
| Affected error class | HTTP 5xx (server errors) |
| Original `err.message` | Replaced with literal string `"Internal server error"` |
| Stack trace exposure | Omitted from response body |
| `err.code` exposure | Omitted from response body |
| `err.details` exposure | Omitted from response body |
| 4xx error messages | Preserved (client errors are non-sensitive) |
| Server-side logging | Full error context preserved at `error` log level |

Per Section 5.3.5, this masking is the sole "Information disclosure prevention" control in the system. The asymmetry between client-visible content and server-side log content is intentional: operators retain full diagnostic visibility via Winston logs while clients receive only the minimum information needed to interpret the failure.

#### 6.4.4.5 Key Management

**Not applicable.** The application manages no cryptographic keys of any kind:

| Key Class | Status | Justification |
|-----------|--------|---------------|
| TLS private keys | Not managed | TLS termination delegated upstream |
| JWT signing keys | Not managed | No JWT authentication implemented |
| API keys (inbound) | Not managed | No API key authentication implemented |
| API keys (outbound) | Not managed | No outbound HTTP calls per Section 5.1.1.3 |
| Database credentials | Not managed | No database per ADR-010 |
| Encryption-at-rest keys | Not managed | No encrypted storage per Section 6.4.4.2 |
| Secrets manager integration | Not configured | Section 3.4.4 excludes Vault, AWS Secrets Manager, Azure Key Vault |

The only configuration secret-handling mechanism in the system is the gitignored `.env` file (documented in Section 6.4.5.5), which manages plaintext environment variables rather than cryptographic material.

---

### 6.4.5 Standard Security Practices (Applicable)

This subsection documents the security mechanisms that ARE present in the codebase. Each practice is mapped to its source file, feature ID, and architectural rationale.

#### 6.4.5.1 HTTP Security Headers (Helmet — Stage 1 of Middleware Pipeline)

**Feature ID**: F-004 (Security category, Critical priority, Completed status per Section 2.1.5).

**Implementation**: The `helmet@^8.0.0` middleware (resolved to version `8.1.0` per the lockfile) is registered as the **first** middleware in the 8-stage pipeline at `src/app.js`. This position is an **architectural constraint, not a stylistic preference** (per ADR-002 in Section 5.3.6): Helmet must be first to ensure security headers are present on every response, including 4xx and 5xx error responses generated by downstream middleware.

The headers applied by Helmet's default configuration are summarized below:

| Header | Defense Purpose |
|--------|-----------------|
| Content-Security-Policy (CSP) | Mitigates Cross-Site Scripting (XSS) and content-injection attacks |
| Strict-Transport-Security (HSTS) | Enforces HTTPS at the user-agent layer (compensates for application-layer TLS delegation) |
| X-Frame-Options | Mitigates clickjacking by restricting iframe embedding |
| X-Content-Type-Options | Prevents browsers from MIME-sniffing responses |
| Referrer-Policy | Controls Referer header transmission to mitigate information leakage |

Helmet provides defense-in-depth against XSS, clickjacking, MIME-sniffing, and downgrade attacks at zero implementation cost, satisfying baseline security audit requirements per F-004's stated business value (Section 2.1.5).

#### 6.4.5.2 Cross-Origin Resource Sharing (CORS — Stage 2 of Middleware Pipeline)

**Feature ID**: F-005 (Security category, High priority, **In Development** status per Section 2.1.6).

**Implementation**: The `cors@^2.8.5` middleware (resolved to version `2.8.5`) is registered as the **second** middleware in the 8-stage pipeline, currently using the default configuration. The middleware ordering constraint requires CORS to follow Helmet (Stage 1) and precede Compression (Stage 3).

**Current Posture and Outstanding Work**:

| Attribute | Current State | Production Target |
|-----------|---------------|-------------------|
| Allowed origins | Wildcard (default) | Explicit allow-list per deployment |
| Allowed methods | Defaults | Reviewed against endpoint inventory |
| Credentials | Default (disabled) | Confirmed disabled in absence of auth |
| Hardening task | Pending — 0.5 hours | Task #3 in Section 2.4.6 |

The status flag of "In Development" reflects the pending **CORS Configuration Review** task (#3 in the outstanding-work table of Section 2.4.6), which is tracked at 0.5 hours of effort and Medium priority. The task scope is the replacement of the wildcard origin configuration with an explicit allow-list before production deployment.

#### 6.4.5.3 Information Disclosure Prevention (Error Handler — Stage 8 of Middleware Pipeline)

**Feature ID**: F-013 (Error Handling category, Critical priority, Completed status per Section 2.1.14).

**Implementation**: A four-argument Express error middleware in `src/middleware/errorHandler.js` is registered **last** in the 8-stage pipeline. The handler resolves the HTTP status code from `err.statusCode || err.status || 500`, logs the error with structured context through Winston, and emits an environment-aware JSON response.

The response construction follows the environment-aware branching documented in Section 5.4.3:

| Environment | 5xx Response Body Shape | 4xx Response Body Shape |
|-------------|------------------------|------------------------|
| `production` | `{status: "error", message: "Internal server error"}` (masked) | `{status: "error", message: err.message}` |
| Non-production | `{status, message, stack, statusCode, code?, details?}` (full) | Same — verbose for developer convenience |

The server-side logging context captured for every request-bound error includes the structured fields `{method, url, ip, userAgent, stack, timestamp}` via the Winston singleton at the `error` log level. This logging is preserved unconditionally regardless of the client-visible response masking, ensuring operators retain full diagnostic visibility.

#### 6.4.5.4 Bounded Body Parsing (Stages 4 and 5 of Middleware Pipeline)

**Feature ID**: F-007 (Application Framework category, High priority, Completed status per Section 2.1.8).

**Implementation**: Express built-in body parsers are registered at positions 4 and 5 of the pipeline:
- `express.json()` — parses `application/json` request bodies
- `express.urlencoded({ extended: true })` — parses URL-encoded form bodies

The parsers operate with **Express default body size limits (~100 KB JSON)** per Section 2.4.4, providing implicit protection against trivial denial-of-service attacks via oversized payloads. Per Section 5.3.5, this is documented as the system's "Input parsing safety" control — bounded body parsing prevents trivial DoS via oversized payloads.

Although the current `GET /` and `GET /health` workflows do not exercise body parsing (these are GET requests with no request bodies), the parsers are present as architectural stubs for future endpoints and contribute defensive properties to the pipeline as configured.

#### 6.4.5.5 Secrets Management

**Feature ID**: F-014 (Configuration category, Critical priority, Completed status per Section 2.1.15).

**Implementation**: The system follows 12-factor configuration principles for secret handling. The mechanism comprises three components working together:

| Component | Role | Source File |
|-----------|------|-------------|
| `dotenv` loader | Hydrates `process.env` from `.env` at process spawn | `server.js` (loaded before any other module) |
| Config validator | Validates and freezes the configuration object | `src/config/index.js` |
| `.gitignore` policy | Prevents `.env` files from entering version control | `.gitignore` (excludes `.env`, `.env.local`, `.env.*.local`) |

The `.env.example` template committed to the repository contains exemplar variable names but no actual secret values:

| Variable | Default | Sensitivity |
|----------|---------|-------------|
| `PORT` | `3000` | Non-sensitive |
| `NODE_ENV` | `development` | Non-sensitive |
| `LOG_LEVEL` | `info` | Non-sensitive |

Per Section 5.3.5, the secret management approach is summarized as "`.env` file gitignored; environment variables only — 12-factor compliance; no secrets in source control." Because the application has no authentication, no database, no third-party API integrations, and no cryptographic keys, the current configuration surface intentionally contains no sensitive variables. The mechanism is, however, ready to handle sensitive variables (e.g., a future `DATABASE_URL` or `JWT_SECRET`) without architectural changes.

#### 6.4.5.6 Configuration Input Validation

**Implementation**: The `validateConfig` function in `src/config/index.js` enforces structural invariants on environment variables at startup. Validation failures are treated as fail-fast errors that prevent the application from binding to its listening port.

| Variable | Validation Rule | Failure Behavior |
|----------|-----------------|------------------|
| `PORT` | Numeric integer in range `[0, 65535]` | Throws — bootstrap fails |
| `NODE_ENV` | Matches regex `/^[a-zA-Z0-9_-]+$/` | Throws — bootstrap fails |
| `LOG_LEVEL` | Member of set `{error, warn, info, http, verbose, debug, silly}` | Warns and defaults to `info` |
| `PORT` missing in production | Production-mode warning emitted | Continues with default `3000` |
| `LOG_LEVEL` missing in production | Production-mode warning emitted | Continues with default `info` |

After validation succeeds, the configuration object is frozen via `Object.freeze()` (per ADR-003 in Section 5.3.6), preventing any downstream code path from mutating the configuration surface at runtime. This is the system's implementation of the "Immutable Runtime Configuration" architectural principle (Section 5.1.1.2).

#### 6.4.5.7 Process-Level Security

**Feature IDs**: F-002 (HTTP Server Bootstrap), F-003 (Graceful Shutdown), per Sections 2.1.3 and 2.1.4.

The bootstrap module `server.js` implements three process-level security mechanisms documented in Section 5.3.5:

##### 6.4.5.7.1 Privileged Port Bind Fail-Fast

When `app.listen(PORT)` fails with an `EACCES` error (insufficient privilege to bind to the requested port, typically ports below 1024), the listener error handler logs an actionable diagnostic ("PORT requires elevated privileges") and calls `process.exit(1)`. Per Section 5.3.5, this mechanism "encourages non-privileged-port operation under PM2" by making privilege-related failures loud and immediate rather than silently degrading.

##### 6.4.5.7.2 Port Conflict Fail-Fast

When `app.listen(PORT)` fails with an `EADDRINUSE` error (the port is already bound by another process), the listener error handler logs "PORT is already in use" and calls `process.exit(1)`. This prevents the application from entering an indeterminate state when port allocation contention occurs.

##### 6.4.5.7.3 Uncaught Exception and Unhandled Rejection Handling

Per Section 5.4.3, the system funnels four distinct trigger events through a single `gracefulShutdown(signal)` function:

| Trigger | Source | Disposition |
|---------|--------|-------------|
| `SIGTERM` | Orchestrator (PM2, Kubernetes, Docker) | Drain via `gracefulShutdown('SIGTERM')` |
| `SIGINT` | Operator (Ctrl+C) | Drain via `gracefulShutdown('SIGINT')` |
| `uncaughtException` | Synchronous code throw without catch | Log and drain via `gracefulShutdown('uncaughtException')` |
| `unhandledRejection` | Promise rejection without `.catch()` | Log and drain via `gracefulShutdown('unhandledRejection')` |

Per Section 2.4.4, this mechanism is the system's defense for "Process integrity on uncaught errors" — uncaught exceptions and unhandled rejections trigger graceful shutdown rather than allowing the process to continue in an undefined state. The shutdown function includes an `isShuttingDown` idempotency guard and a 30-second `SHUTDOWN_TIMEOUT` for forced exit if drain cannot complete cleanly.

#### 6.4.5.8 Restart Loop Prevention (PM2 Supervisor)

**Feature ID**: F-016 (Deployment category, High priority, In Development status per Section 2.1.17).

**Implementation**: The PM2 cluster-mode configuration in `ecosystem.config.js` enforces a restart budget that prevents pathological crash loops from consuming host resources:

| Setting | Value | Defensive Purpose |
|---------|-------|-------------------|
| `min_uptime` | `'10s'` | Worker must survive ≥10 seconds to be considered "stable" |
| `max_restarts` | `10` | Maximum restart attempts within the uptime window |
| `restart_delay` | `4000` ms | Backoff between restart attempts |
| `max_memory_restart` | `'1G'` | Worker restarted if RSS exceeds 1 GB (defends against memory leaks) |

Per Section 2.4.4, this configuration defends against "Unbounded restart loops" by halting restart attempts after the budget is exhausted, escalating to manual operator intervention rather than entering an infinite loop. The recovery decision flow in Section 5.4.6.1 documents the budget-checking logic.

---

### 6.4.6 Security Zone Architecture

#### 6.4.6.1 Trust Boundary Inventory

The system's trust boundaries are defined by the inbound and outbound interfaces documented in Section 5.1.1.3. The system has a small, well-defined attack surface because it intentionally maintains no outbound connections to third-party services.

| Zone | Trust Level | Interface |
|------|-------------|-----------|
| External Network | Untrusted | HTTP/1.1 inbound on TCP port 3000 |
| Operator Channel | Privileged | POSIX signals (SIGTERM, SIGINT) from operators or orchestrators |
| Configuration Source | Trusted (deployment-time) | `.env` file loaded via dotenv at process start |
| Worker Process | Isolated | Stateless, per-worker singletons; no shared memory across workers |
| Filesystem Sink | Local (trusted) | `logs/` directory; only outbound persistence path |

#### 6.4.6.2 Security Zone Diagram

The diagram below depicts the complete security zone architecture. The dashed boundary marks the **TLS termination boundary** which is deliberately outside the application's scope. The yellow-tinted nodes are the application's defensive surface (Helmet, CORS, error handler). The orange-tinted boundary marks the **only outbound side effect** (log file persistence).

```mermaid
flowchart TB
    subgraph UNTRUSTED["Untrusted Zone - External Network"]
        EXT_CLIENT([External HTTP Client<br/>Browser, curl, scanner, etc.])
        EXT_LB([Optional Load Balancer<br/>or Reverse Proxy])
        EXT_K8S([Optional Orchestrator<br/>Kubernetes / Docker])
    end

    subgraph TLS_BOUNDARY["TLS Termination Boundary - Out of Scope"]
        TLS_TERM[TLS/HTTPS Termination<br/>Delegated to upstream<br/>per Section 6.3.2.1.1]
    end

    subgraph APP_ZONE["Application Trust Zone - Worker Process"]
        HELMET[Stage 1: Helmet<br/>CSP, HSTS, X-Frame-Options,<br/>X-Content-Type-Options, Referrer-Policy]
        CORS_MW[Stage 2: CORS<br/>Cross-origin policy<br/>Wildcard pending hardening]
        BODY[Stages 4-5: Body Parsers<br/>~100KB default size limit]
        ROUTES[Stage 7: Route Aggregator<br/>Public endpoints only]
        ERRH[Stage 8: Error Handler<br/>5xx masking in production]
    end

    subgraph PROCESS_ZONE["Process Trust Zone"]
        BOOTSTRAP[server.js Bootstrap<br/>EACCES/EADDRINUSE fail-fast]
        SHUTDOWN[Graceful Shutdown Funnel<br/>Idempotent, 30s timeout]
        VALIDATOR[Config Validator<br/>Frozen configuration]
    end

    subgraph PRIVILEGED["Privileged Operator Channel"]
        SIGNALS[POSIX Signals<br/>SIGTERM, SIGINT]
        PM2_SUP[PM2 Supervisor<br/>max_restarts: 10<br/>min_uptime: 10s]
    end

    subgraph CONFIG_ZONE["Configuration Trust Zone - Deployment-time"]
        ENV_FILE[.env File<br/>Gitignored<br/>Filesystem permissions only]
        ENV_VARS[process.env<br/>Read once at bootstrap]
    end

    subgraph LOG_SINK["Outbound Log Sink - Only Persistence Path"]
        LOG_COMB[logs/combined-DATE.log<br/>14d retention, gzip]
        LOG_ERR[logs/error-DATE.log<br/>30d retention, gzip]
    end

    EXT_CLIENT -->|HTTP request| EXT_LB
    EXT_LB -.->|HTTPS upstream| TLS_TERM
    EXT_K8S -->|Health probes| EXT_LB
    TLS_TERM -->|HTTP/1.1 plaintext<br/>after termination| HELMET
    EXT_CLIENT -.->|Direct HTTP<br/>development only| HELMET

    HELMET --> CORS_MW
    CORS_MW --> BODY
    BODY --> ROUTES
    ROUTES --> ERRH

    SIGNALS --> PM2_SUP
    PM2_SUP --> SHUTDOWN
    BOOTSTRAP --> VALIDATOR
    VALIDATOR --> HELMET

    ENV_FILE -->|dotenv hydration| ENV_VARS
    ENV_VARS --> VALIDATOR

    ERRH -->|Structured log:<br/>method, url, ip, userAgent, stack| LOG_COMB
    ERRH -->|error-level entries| LOG_ERR
    ROUTES -->|Morgan access log| LOG_COMB
    SHUTDOWN -->|Lifecycle events| LOG_COMB

    style HELMET fill:#fef3c7
    style CORS_MW fill:#fef3c7
    style ERRH fill:#fef3c7
    style LOG_COMB fill:#fed7aa
    style LOG_ERR fill:#fed7aa
    style TLS_BOUNDARY stroke-dasharray: 5 5
```

#### 6.4.6.3 Worker Process Isolation

Per Section 5.1.1.2's "Per-Worker Statelessness" principle, each PM2-spawned worker is **stateless and process-isolated**. No worker maintains state that another worker would need to consume. The security implications are:

| Isolation Property | Security Implication |
|--------------------|---------------------|
| No shared memory between workers | A compromise in one worker cannot directly affect peer workers' in-memory state |
| No inter-worker IPC channels | No covert-channel attack surface across worker processes |
| Stateless request handling | No session-fixation or session-stealing attack surface (no sessions exist) |
| Per-worker configuration freeze | Configuration tampering within one worker does not propagate |
| Independent crash domains | A crash in one worker does not affect peer workers; PM2 respawns the failed worker only |

#### 6.4.6.4 Inbound and Outbound Surface Summary

The complete trust-boundary inventory is reproduced from Section 5.1.1.3 to emphasize the system's narrow attack surface:

| Direction | Surface | Trust Treatment |
|-----------|---------|-----------------|
| Inbound | HTTP/1.1 on TCP port 3000 | Treated as untrusted; defended by Helmet, CORS, body-parse limits, error masking |
| Inbound | POSIX signals (SIGTERM, SIGINT) | Treated as privileged; assumed delivered by trusted process supervisor |
| Inbound | `.env` configuration file | Treated as deployment-time trusted; validated by `validateConfig` |
| Outbound | stdout / stderr | Local OS-level; captured by PM2 |
| Outbound | Filesystem writes to `logs/` | Local OS-level; sized and rotated |
| **Absent** | Outbound HTTP/HTTPS calls | Not implemented (no HTTP client library) |
| **Absent** | Database connections | Not implemented (no driver) |
| **Absent** | Message queue connections | Not implemented (no broker client) |

The deliberate absence of outbound network connections is a defining security property of the system: there is no exfiltration channel through which a compromised request handler could reach external services. This property is enforced architecturally (by the absence of HTTP-client libraries in `package.json`) rather than through runtime policy.

---

### 6.4.7 Audit Logging Architecture

#### 6.4.7.1 Audit Log Sources

The system implements no application-level audit log (no audit table, no immutable audit stream). Per Section 6.2.4.4, the **substitute** for a database-backed audit log is the structured operational log stream produced by Winston.

| Audit Surface | Mechanism | Limitation |
|---------------|-----------|------------|
| HTTP access audit | Morgan-formatted entries piped to Winston at the `http` log level | Records request line and metadata only; no business-event semantics |
| Error audit | Structured `logger.error` entries with `{method, url, ip, userAgent, stack, timestamp}` | Per-request error context; subject to 30-day retention |
| Configuration change audit | Not implemented — `.env` changes are tracked in deployment tooling | Audit surface depends on operator practices |
| User action audit | Not applicable | No authenticated users and no user-driven state changes |
| Lifecycle audit | `logger.info` entries on startup, shutdown, signal receipt | Operationally useful; non-tamper-evident |

#### 6.4.7.2 Log Retention Policy (Compliance-Relevant)

Per Section 5.4.2.1 and the configuration in `src/utils/logger.js`, the retention policy is differentiated by severity:

| Log File Class | Retention Window | Size Cap | Archive Compression |
|---------------|------------------|----------|---------------------|
| `combined-YYYY-MM-DD.log` | 14 days | 20 MB | gzip on rotation |
| `error-YYYY-MM-DD.log` | 30 days | 20 MB | gzip on rotation |
| PM2 `out.log` | Operator-controlled | — | Manual rotation only |
| PM2 `error.log` / `combined.log` | Operator-controlled | — | Manual rotation only |

Rotation is enforced automatically by `winston-daily-rotate-file` on whichever boundary occurs first — daily or size cap. Compressed archives bound disk consumption while preserving forensic depth. For compliance regimes requiring immutable, tamper-evident audit logs, the appropriate intervention is downstream log aggregation (CloudWatch, ELK, Splunk) with write-once-read-many (WORM) storage — explicitly out of scope at the application layer per Section 5.1.4.

#### 6.4.7.3 Privacy-Relevant Log Content

Application logs capture the following privacy-relevant fields per request:

| Field | Source | Privacy Classification |
|-------|--------|------------------------|
| `req.ip` | Express-derived client IP | Potentially identifying (under GDPR Recital 30) |
| `req.headers['user-agent']` | HTTP header | Quasi-identifying |
| `method` and `url` | Request line | Generally non-sensitive |
| `timestamp` | Server clock | Non-sensitive |
| `stack` (errors only) | JavaScript exception object | May contain code paths; not user data |

**No PII is intentionally captured** because the system has no user accounts, no form submissions are processed in the current endpoint set, and no business data flows through the application. The IP and User-Agent fields are operational telemetry rather than collected personal data; their retention is bounded by the 14-day combined-log and 30-day error-log retention windows documented above.

---

### 6.4.8 Security Control Matrix

The matrix below consolidates every security control implemented in the system, mapping each control to its mechanism, implementation status, and authoritative source. This is the definitive control-inventory reference for security audits.

#### 6.4.8.1 HTTP-Layer Controls

| Control | Mechanism | Implementation Status |
|---------|-----------|----------------------|
| Content Security Policy | Helmet default CSP header | Active (F-004 Completed) |
| HTTP Strict Transport Security | Helmet default HSTS header | Active (F-004 Completed) |
| Clickjacking protection | Helmet X-Frame-Options header | Active (F-004 Completed) |
| MIME-sniffing protection | Helmet X-Content-Type-Options header | Active (F-004 Completed) |
| Referrer leakage control | Helmet Referrer-Policy header | Active (F-004 Completed) |
| Cross-origin policy enforcement | CORS middleware (default config) | Active with pending hardening (F-005 In Development) |
| Response body size bounding | `express.json()` ~100KB default | Active (F-007 Completed) |
| 5xx error message masking | Error handler env-aware branching | Active in production (F-013 Completed) |
| Stack trace suppression | Error handler env-aware branching | Active in production (F-013 Completed) |

#### 6.4.8.2 Process-Layer Controls

| Control | Mechanism | Implementation Status |
|---------|-----------|----------------------|
| Privileged port fail-fast | `EACCES` handler in `server.js` | Active (F-002 Completed) |
| Port conflict fail-fast | `EADDRINUSE` handler in `server.js` | Active (F-002 Completed) |
| Uncaught exception drain | `process.on('uncaughtException')` → graceful shutdown | Active (F-003 Completed) |
| Unhandled rejection drain | `process.on('unhandledRejection')` → graceful shutdown | Active (F-003 Completed) |
| Shutdown idempotency | `isShuttingDown` guard in `gracefulShutdown` | Active (F-003 Completed) |
| Shutdown timeout enforcement | 30-second `SHUTDOWN_TIMEOUT` | Active (F-003 Completed) |
| Restart loop suppression | PM2 `max_restarts: 10` / `min_uptime: '10s'` | Active (F-016 In Development) |
| Memory leak containment | PM2 `max_memory_restart: '1G'` | Active (F-016 In Development) |
| Worker isolation | PM2 cluster mode per-worker processes | Active (F-016 In Development) |

#### 6.4.8.3 Configuration-Layer Controls

| Control | Mechanism | Implementation Status |
|---------|-----------|----------------------|
| Configuration input validation | `validateConfig` function in `src/config/index.js` | Active (F-014 Completed) |
| Configuration immutability | `Object.freeze` after validation | Active (F-014 Completed) |
| Secrets exclusion from VCS | `.gitignore` excludes `.env`, `.env.local`, `.env.*.local` | Active (F-014 Completed) |
| Configuration template publication | `.env.example` with no secret values | Active (F-014 Completed) |
| 12-factor configuration compliance | dotenv-based environment loading | Active (F-014 Completed) |

#### 6.4.8.4 Observability-Layer Controls

| Control | Mechanism | Implementation Status |
|---------|-----------|----------------------|
| Structured request logging | Morgan piped to Winston at `http` level | Active (F-008 Completed) |
| Structured error logging | `logger.error` with full request context | Active (F-013 Completed) |
| Log file retention enforcement | `winston-daily-rotate-file` with 14d/30d retention | Active (F-015 Completed) |
| Log file size bounding | 20 MB size cap per file | Active (F-015 Completed) |
| Log archive compression | gzip on rotation (`zippedArchive: true`) | Active (F-015 Completed) |
| Logger fault isolation | Transport errors surfaced via `console.error` to prevent recursion | Active (F-015 Completed) |

---

### 6.4.9 Compliance Posture

#### 6.4.9.1 Privacy and Data Protection Compliance

Per Section 6.2.4.3, the compliance disposition for privacy and data protection concerns is documented below. The system's stateless, no-PII-collected design renders most regulatory data-handling concerns inapplicable at the application layer:

| Compliance Concern | Disposition | Rationale |
|--------------------|-------------|-----------|
| PII storage | Not applicable | No personal data is collected or stored |
| Data subject access requests (DSARs) | Not applicable | No subject data exists to retrieve |
| Right to erasure (GDPR Article 17) | Not applicable to application data | No application data exists; log files containing IP addresses subject to retention policy |
| Data encryption at rest | Not applicable | No application data is at rest |
| Data masking | Implemented narrowly | Stack traces masked in 5xx responses when `NODE_ENV=production` |
| Cross-border data transfer | Not applicable | No application data is transferred |
| Consent management | Not applicable | No consent collection points exist |
| Data breach notification | Operationally driven | No data classification system in scope at application layer |

#### 6.4.9.2 Operationally Enforced Compliance Practices

While the system has no formal compliance regime applicable to its application data (because it has none), the following operational practices align with conventional security and configuration-management standards:

| Practice | Standard Alignment | Evidence |
|----------|-------------------|----------|
| 12-factor configuration | The Twelve-Factor App | dotenv-based environment variable injection per Section 5.3.5 |
| Secrets excluded from VCS | OWASP secrets management baseline | `.gitignore` excludes `.env*` per Section 6.4.5.5 |
| Dependency vulnerability auditing | npm audit baseline | "0 vulnerabilities" reported per Section 1.2.3 (141 packages audited) |
| Defense-in-depth HTTP headers | OWASP Secure Headers Project | Helmet middleware per Section 6.4.5.1 |
| Information disclosure prevention | OWASP A05:2021 (Security Misconfiguration) | 5xx masking per Section 6.4.5.3 |
| Fail-fast on privilege errors | Defense-in-depth process hardening | EACCES/EADDRINUSE handlers per Section 6.4.5.7 |
| Bounded resource consumption | DoS protection baseline | Body parser size limits, PM2 memory restart per Sections 6.4.5.4, 6.4.5.8 |
| Bounded log retention | Data minimization principle | 14d combined / 30d error retention per Section 6.4.7.2 |

#### 6.4.9.3 Out-of-Scope Compliance Frameworks

The following compliance frameworks are not addressed at the application layer because the system's scope does not include the regulated data types or operational contexts they govern:

| Framework | Disposition | Justification |
|-----------|-------------|---------------|
| PCI-DSS | Not applicable | No cardholder data is collected, processed, or stored |
| HIPAA | Not applicable | No protected health information is collected, processed, or stored |
| SOC 2 (data security TSC) | Application-layer not applicable | No customer data is processed; full posture is an organizational concern |
| GDPR (full programme) | Application-layer narrow | Log retention applies; broader programme is organizational |
| ISO 27001 (control set) | Application-layer narrow | Specific controls (A.12.4 logging, A.14 secure development) are partially addressed |

---

### 6.4.10 Outstanding Security Work

Per Section 2.4.6, the following security-adjacent tasks are tracked for completion prior to production deployment. These tasks refine the configuration of existing security mechanisms rather than introducing new security capabilities:

| Task ID | Description | Effort | Priority |
|---------|-------------|--------|----------|
| #3 | CORS Configuration Review — replace wildcard origin with explicit allow-list | 0.5 hours | Medium |
| #6 | Security Audit — review Helmet defaults and CORS posture against deployment context | 1.0 hours | Low |

Completion of Task #3 transitions F-005 (CORS) from "In Development" to "Completed" per Section 2.1.6. Task #6 produces no source-code change by default but may surface configuration recommendations for the CSP, HSTS, or CORS settings based on the deployment environment.

#### 6.4.10.1 Future Integration Points

The architectural locations for inserting future security capabilities are documented authoritatively across the specification and consolidated below:

| Future Capability | Insertion Point | Source |
|-------------------|-----------------|--------|
| Authentication middleware | Between CORS (Stage 2) and Compression (Stage 3) | Section 5.4.4, Section 6.4.2.3 |
| Authorization middleware | Immediately after authentication middleware | Section 6.4.3.4 |
| Rate limiting middleware | Between CORS (Stage 2) and Compression (Stage 3) | Section 6.3.2.4 |
| TLS termination | Upstream infrastructure (load balancer, reverse proxy, ingress) | Section 6.3.2.1.1 |
| Distributed tracing | New middleware stage immediately after Helmet (Stage 1) | Section 5.4.2.2 |
| Secrets manager integration | Replaces dotenv at bootstrap; requires `validateConfig` extension | Section 3.4.4 |

Each insertion point preserves the architectural property that authentication failures emit security headers (because Helmet runs first) and that the centralized error handler funnels all error paths uniformly (because it runs last). This consistency is the foundation of the system's defense-in-depth posture as the security surface evolves.

---

### 6.4.11 References

#### 6.4.11.1 Source Files Examined

- `server.js` — HTTP server bootstrap; loads dotenv before any other module; registers EACCES/EADDRINUSE listener-error handlers with `process.exit(1)`; implements single-funnel `gracefulShutdown(signal)` with `isShuttingDown` idempotency guard and 30-second `SHUTDOWN_TIMEOUT`; registers SIGTERM, SIGINT, uncaughtException, and unhandledRejection handlers
- `src/app.js` — Application Factory; registers the 8-stage middleware pipeline (helmet → cors → compression → json → urlencoded → morgan → routes → errorHandler); position 1 (Helmet) and position 8 (error handler) are architectural constraints
- `src/middleware/errorHandler.js` — Centralized 4-argument error middleware; environment-aware response construction; 5xx masking when `NODE_ENV=production`; structured Winston logging with `{method, url, ip, userAgent, stack, timestamp}` context
- `src/middleware/requestLogger.js` — Morgan factory with environment-aware format selection (combined/dev); Winston stream adapter integration
- `src/middleware/index.js` — Barrel export aggregating middleware modules
- `src/config/index.js` — Environment variable loading via dotenv; `validateConfig` for PORT (0–65535), NODE_ENV (regex), LOG_LEVEL (enum); `Object.freeze` applied to exported configuration
- `src/config/logger.config.js` — Static Winston configuration constants
- `src/routes/index.js` — Route aggregator confirming no authentication middleware; mounts `/health` before root `/` per ADR-008
- `src/routes/api.routes.js` — `GET /` handler returning `Hello, World!\n` with no identity check or credential extraction
- `src/routes/health.routes.js` — `GET /health` and `GET /health/ready` handlers; no identity checks
- `src/utils/logger.js` — Winston singleton with daily-rotating file transports; 14-day combined and 30-day error retention; 20 MB size caps; gzip archives; `exitOnError: false`
- `package.json` — Dependency manifest confirming absence of `passport`, `jsonwebtoken`, `express-session`, and other authentication libraries; presence of `helmet@^8.0.0`, `cors@^2.8.5`, `dotenv@^16.4.5`
- `package-lock.json` — Lockfile confirming resolved versions (helmet@8.1.0, cors@2.8.5); 141 packages, 0 vulnerabilities per npm audit
- `ecosystem.config.js` — PM2 cluster mode configuration with `max_restarts: 10`, `min_uptime: '10s'`, `restart_delay: 4000`, `max_memory_restart: '1G'`, `kill_timeout: 5000`, `listen_timeout: 8000`
- `.env.example` — Environment variable template containing only `PORT`, `NODE_ENV`, `LOG_LEVEL` — no secret values, no auth-related variables
- `.gitignore` — Excludes `.env`, `.env.local`, `.env.*.local` from version control
- `README.md` — Documentation including the "Security Features" subsection

#### 6.4.11.2 Folders Explored

- `/` (repository root) — Bootstrap files (`server.js`, `ecosystem.config.js`), dependency manifest (`package.json`), configuration template (`.env.example`), VCS exclusion (`.gitignore`)
- `src/` — Application source root
- `src/middleware/` — Three middleware modules; confirmed no authentication/authorization middleware present
- `src/routes/` — Three route modules; confirmed no per-route credential extraction or authorization checks
- `src/config/` — Two configuration modules; confirmed no auth-related variable handling
- `src/utils/` — Single logger utility; the only filesystem-writing component in the codebase

#### 6.4.11.3 Technical Specification Sections Referenced

- **Section 1.1 EXECUTIVE SUMMARY** — Project context and security stakeholders
- **Section 1.2 SYSTEM OVERVIEW** — Helmet noted as a capability, integration matrix
- **Section 1.3 SCOPE** — Security & Identity exclusions (authentication/JWT/session/RBAC) and rate-limiter exclusions
- **Section 2.1 FEATURE CATALOG** — F-004 Helmet (Critical), F-005 CORS (High, In Development), F-013 Error Handler (Critical), F-014 Configuration (Critical), F-016 PM2 (High, In Development)
- **Section 2.4 IMPLEMENTATION CONSIDERATIONS** — Section 2.4.4 Security Implications matrix; Section 2.4.6 Outstanding Work items (#3 CORS, #6 Security Audit)
- **Section 3.2 FRAMEWORKS & LIBRARIES** — Helmet 8.1.0 and CORS 2.8.5 version details, middleware positioning
- **Section 3.4 THIRD-PARTY SERVICES** — Authentication providers, secrets managers, APM vendors, and message brokers explicitly excluded
- **Section 3.5 DATABASES & STORAGE** — No data at rest; log retention policies
- **Section 5.1 HIGH-LEVEL ARCHITECTURE** — System boundaries (Section 5.1.1.3), worker statelessness principle, external integration points (Section 5.1.4)
- **Section 5.2 COMPONENT DETAILS** — Middleware pipeline component documentation
- **Section 5.3 TECHNICAL DECISIONS** — Section 5.3.5 Security Mechanism Selection (canonical security control source); ADR-002, ADR-003, ADR-009, ADR-010
- **Section 5.4 CROSS-CUTTING CONCERNS** — Section 5.4.3 Error Handling Patterns; Section 5.4.4 Authentication and Authorization Framework (canonical non-applicability source); Section 5.4.6 Disaster Recovery
- **Section 6.1 Core Services Architecture** — Worker isolation; non-applicability framing template
- **Section 6.2 Database Design** — Section 6.2.4.3 Privacy Controls (canonical privacy disposition source); Section 6.2.4.4 Audit Mechanisms
- **Section 6.3 Integration Architecture** — Section 6.3.2.1 TLS delegation; Section 6.3.2.3 Authentication Posture; Section 6.3.2.7 Security Middleware Pipeline

## 6.5 Monitoring and Observability

### 6.5.1 Applicability Assessment

**Detailed Monitoring Architecture is not applicable for this system** in the conventional enterprise sense of a platform integrated with APM vendors, distributed tracing collectors, in-process metric exporters, alert-routing services (PagerDuty, Opsgenie), and managed dashboards (Grafana, DataDog, New Relic). The `hello_world` service is a stateless, single-host Express HTTP service with no domain business logic, no external dependencies, no persistent data store, and a binary degradation model in which a worker either responds in sub-millisecond time or is replaced by PM2. These properties intentionally render the canonical "metrics collection / distributed tracing / alert management / dashboard design" framing inapplicable.

What this section therefore documents are the **basic monitoring practices** that are in scope and operationally relevant:

1. The three-signal observability model — structured logs, HTTP health probes, and PM2 process metrics (Section 6.5.2).
2. The logging infrastructure — Winston singleton, Morgan HTTP access logs, daily file rotation, JSON production format (Section 6.5.3).
3. The health probe architecture — liveness and readiness endpoints suitable for load balancers and container orchestrators (Section 6.5.4).
4. The PM2 process supervision metrics — CPU, memory, restart counts surfaced through `pm2 monit` (Section 6.5.5).
5. Performance SLAs and capacity tracking thresholds (Section 6.5.6).
6. The incident response posture — operator-driven log inspection, no automated alert routing in scope (Section 6.5.7).
7. Future integration points for downstream log aggregation, APM, and tracing (Section 6.5.8).

A consolidated **non-applicability matrix** in Section 6.5.9 maps each canonical monitoring prompt sub-topic to its disposition in this system.

#### 6.5.1.1 Rationale for the Minimal Observability Posture

The decision to ship a minimal observability footprint rather than a full-featured monitoring platform follows from five concrete properties of the system, each documented elsewhere in this specification:

| Property | Implication for Observability |
|----------|-------------------------------|
| No external dependencies (Section 5.1.4) | No transient failures to monitor; no upstream/downstream latency to correlate |
| Synchronous, side-effect-free handlers (Section 5.4.5) | No tail latency distribution to characterize; SLAs are sub-millisecond by design |
| No database, cache, or session store (ADR-010, Section 5.3.6) | No slow-query analysis, connection-pool saturation, or cache hit-ratio metrics |
| No domain business logic (Section 6.1.1.1) | No business metrics (conversions, transactions, user actions) to track |
| Stateless workers (Section 6.1.3.2) | No inter-worker correlation needed; no session affinity to monitor |

Per Section 5.4.1: APM agents, distributed tracing libraries, and metric exporters are explicitly omitted on the design assumption that observability vendors will be integrated downstream via log ingestion rather than via in-process SDKs. Per Section 6.1.5.5: "The de facto degradation policy is binary: a worker either responds (sub-millisecond) or fails (and is restarted by PM2)."

#### 6.5.1.2 Explicit Out-of-Scope Observability Concerns

The following observability concerns are declared out of scope by the project's scope boundaries (Section 1.3.2) and integration exclusions (Section 3.4.4):

- **APM / Observability Vendors** — New Relic, DataDog, Dynatrace, AppDynamics, Elastic APM.
- **Distributed Tracing** — OpenTelemetry SDKs, Zipkin clients, Jaeger agents, Lightstep, Honeycomb.
- **In-Process Metric Exporters** — Prometheus client libraries (`prom-client`), statsd clients, OpenMetrics.
- **Alert Routing Platforms** — PagerDuty, Opsgenie, VictorOps, Splunk On-Call.
- **Synthetic Monitoring Vendors** — Pingdom, Datadog Synthetics, New Relic Synthetics.
- **Custom Performance Testing Tooling** — load test rigs (k6, JMeter) and performance regression dashboards.

These exclusions are recorded in the dependency manifest itself: `package.json` contains no APM SDK, no `prom-client`, and no OpenTelemetry packages. The absence is intentional and architecturally significant.

---

### 6.5.2 Three-Signal Observability Model

The system observes itself through exactly three signals. Together they constitute the complete monitoring surface in scope.

#### 6.5.2.1 Signal Inventory

| Signal | Mechanism | Primary Consumer |
|--------|-----------|------------------|
| Application logs | Winston singleton with rotating file transports | Future log aggregator (ELK, CloudWatch, etc.) |
| HTTP access logs | Morgan piped to Winston `http` level via stream adapter | Same as application logs |
| Liveness probe | `GET /health` returning HTTP 200 + JSON | Load balancers, container runtimes |
| Readiness probe | `GET /health/ready` returning HTTP 200 + JSON | Kubernetes-style orchestrators |
| Process metrics | PM2 supervisor (CPU, memory, restart counts) | `pm2 monit`, `pm2 logs`, `pm2 list` |

#### 6.5.2.2 Monitoring Architecture Diagram

The diagram below depicts the end-to-end observability flow from request ingress through signal emission to consumer surfaces. It illustrates how the three signals coexist without integration with any external monitoring vendor.

```mermaid
flowchart TB
    subgraph Clients["External Surface"]
        LB[Load Balancer or<br/>Container Orchestrator]
        OPER[Operator or<br/>PM2 CLI]
        FAGG[Future Log Aggregator<br/>ELK / CloudWatch / Splunk]
    end

    subgraph Host["Single Deployment Host"]
        PM2S[PM2 Supervisor<br/>Process Metrics: CPU, Memory, Restarts]

        subgraph Worker["Worker Process - Replica of N"]
            subgraph MW["8-Stage Middleware Pipeline"]
                MOR[Morgan<br/>Stage 6: HTTP Access Logs]
                EH[Error Handler<br/>Stage 8: Structured Error Logs]
            end

            subgraph Routes["Route Layer"]
                H1[GET /health<br/>Liveness Probe]
                H2[GET /health/ready<br/>Readiness Probe]
                R1[GET /<br/>Static Response]
            end

            WLOG[Winston Singleton<br/>exitOnError: false<br/>handleExceptions: true]
        end

        subgraph FileSinks["Filesystem Log Sinks"]
            CLOG[logs/combined-DATE.log<br/>14d retention, 20MB cap, gzip]
            ELOG[logs/error-DATE.log<br/>30d retention, 20MB cap, gzip]
            PLOG[logs/combined.log<br/>logs/error.log<br/>logs/out.log<br/>PM2-merged streams]
        end

        CONS[Console Transport<br/>Always Active]
    end

    LB -->|HTTP /health| H1
    LB -->|HTTP /health/ready| H2
    LB -->|HTTP /| R1
    MOR -->|stream.write http level| WLOG
    EH -->|logger.error structured context| WLOG
    R1 --> MOR
    H1 --> MOR
    H2 --> MOR

    WLOG --> CONS
    WLOG -->|Production OR LOG_TO_FILE=true| CLOG
    WLOG -->|level: error| ELOG
    PM2S --> PLOG
    PM2S -->|fork + merge_logs: true| Worker

    OPER -->|pm2 monit / pm2 logs / pm2 list| PM2S
    CLOG -.->|Future ingestion - out of scope| FAGG
    ELOG -.->|Future ingestion - out of scope| FAGG
    PLOG -.->|Future ingestion - out of scope| FAGG
```

#### 6.5.2.3 Signal Boundaries

Each signal is intentionally bounded to a narrow responsibility. The boundaries are reinforced by the absence of cross-signal correlation infrastructure (no trace IDs, no request IDs, no shared context propagation) — a deliberate consequence of the no-distributed-tracing decision in Section 5.4.2.2.

| Signal | In Scope | Out of Scope |
|--------|----------|--------------|
| Application logs | Structured JSON in production; severity-tagged; daily-rotated to disk | Forwarding to external sink, structured query, retention beyond local disk |
| HTTP access logs | Apache combined format in prod; dev format locally; Morgan→Winston pipe | Per-route latency histograms; user agent analytics; geolocation enrichment |
| Liveness/Readiness | HTTP 200 with synchronous JSON response; ISO-8601 timestamp | Dependency checks; cascading health (no DB, no upstream services exist) |
| Process metrics | PM2 supervisor: per-worker CPU%, memory bytes, restart counter, uptime | Custom application gauges, counters, histograms; exporter endpoints |

---

### 6.5.3 Logging Infrastructure

The logging subsystem is the principal observability backbone. It is implemented as a single Winston singleton in `src/utils/logger.js`, configured by static constants in `src/config/logger.config.js`, and fed by three sources: direct application calls, the centralized error handler, and the Morgan HTTP access logger.

#### 6.5.3.1 Winston Logger Configuration

##### 6.5.3.1.1 Custom Severity Ladder

The logger uses a custom five-level severity ladder. The unconventional `http` level is reserved exclusively for Morgan output, which allows operators to suppress HTTP noise without suppressing application info messages.

| Level | Numeric | Color (logger.js) | Reserved For |
|-------|---------|-------------------|--------------|
| `error` | 0 | red | Errors caught by handler, bootstrap failures, process exceptions |
| `warn` | 1 | yellow | Recoverable anomalies, deprecation notices |
| `info` | 2 | green | Server startup, rotation events, graceful shutdown milestones |
| `http` | 3 | magenta | Morgan HTTP access log output via stream adapter |
| `debug` | 4 | cyan | Verbose diagnostics in development |

##### 6.5.3.1.2 Default Log Level Behavior

| Environment Condition | Default `LOG_LEVEL` | Override Mechanism |
|-----------------------|---------------------|--------------------|
| `NODE_ENV=development` | `debug` | `LOG_LEVEL` environment variable |
| `NODE_ENV=production` | `info` | `LOG_LEVEL` environment variable |
| `LOG_LEVEL` explicitly set | Honors the provided value | Validated by `src/config/index.js` |

##### 6.5.3.1.3 Format Strategy

The output format is environment-aware to balance machine-ingestibility against developer readability (recorded as ADR-007 in Section 5.3.6).

| Environment | Format | Optimization Goal |
|-------------|--------|-------------------|
| Production | `winston.format.json()` — newline-delimited JSON | Direct ingestion by ELK, CloudWatch, DataDog, Splunk |
| Development | Timestamp + colorized printf | Human readability during local development |
| Timestamps | `YYYY-MM-DD HH:mm:ss` (Winston) / `YYYY-MM-DD HH:mm:ss Z` (PM2) | Consistent local-time ordering |

#### 6.5.3.2 Transport Architecture

Three transports compose the Winston singleton. The console transport is always active; the two file transports activate only under production conditions to avoid polluting developer workstations with log files.

| Transport | Activation Condition | Self-Protection |
|-----------|----------------------|-----------------|
| Console | Always | `handleExceptions: true`, `handleRejections: true` |
| Combined daily-rotate file | `NODE_ENV=production` OR `LOG_TO_FILE=true` | `on('error')` routes to `console.error` |
| Error daily-rotate file | `NODE_ENV=production` OR `LOG_TO_FILE=true` | `on('error')` routes to `console.error` |

##### 6.5.3.2.1 File Rotation Policy

Differentiated retention by severity balances disk usage against forensic depth (ADR-006, Section 5.3.6):

| Setting | `combined-%DATE%.log` | `error-%DATE%.log` |
|---------|----------------------|--------------------|
| Daily rotation | Yes (`YYYY-MM-DD` pattern) | Yes (`YYYY-MM-DD` pattern) |
| Size cap | 20 MB | 20 MB |
| Retention | 14 days | 30 days |
| Compression | gzip on rotation | gzip on rotation |

Rotation events are themselves logged at the `info` level, allowing operators to observe the rotation cadence in the combined log stream.

##### 6.5.3.2.2 Logger Self-Protection

The logger is configured to never destabilize a worker through its own failure modes:

- `exitOnError: false` — the logger never terminates the process on transport failure.
- Per-transport `on('error')` handlers route errors to `console.error` to break recursion.
- Per-transport `handleExceptions: true` / `handleRejections: true` ensures uncaught events still reach the console transport.

#### 6.5.3.3 HTTP Access Logging (Morgan)

Morgan operates as Stage 6 in the 8-stage middleware pipeline and emits one log line per HTTP request, formatted differently by environment:

| Environment | Morgan Format | Example Output |
|-------------|---------------|----------------|
| Production | `combined` (Apache combined log format) | `::1 - - [01/Jan/2025:12:00:00 +0000] "GET / HTTP/1.1" 200 13 "-" "Mozilla/5.0"` |
| Non-production | `dev` (concise colorized) | `GET / 200 5.432 ms - 13` |

The Morgan output is piped to the Winston `http` level via a stream adapter (`logger.stream.write`) implemented in `src/utils/logger.js`. This unifies HTTP access logs with application logs at the same destination, enabling a single downstream log aggregator to ingest both.

A `skipHealthChecks` flag is supported in `src/middleware/requestLogger.js` to filter `/health` URLs from the access log stream when health probes are polled at high frequency by load balancers.

#### 6.5.3.4 Structured Error Logging

Every request-bound error captured by `src/middleware/errorHandler.js` (Stage 8 of the pipeline) emits a structured log entry at the `error` level with the following context fields:

| Field | Source | Purpose |
|-------|--------|---------|
| `message` | `err.message` | Human-readable error description |
| `stack` | `err.stack` | Full stack trace for diagnosis |
| `statusCode` | `err.statusCode` or `err.status` or 500 | HTTP response status |
| `method` | `req.method` | HTTP verb for request correlation |
| `url` | `req.originalUrl` | Path including query string |
| `timestamp` | `new Date().toISOString()` | ISO-8601 timestamp |
| `ip` | `req.ip` | Client address |
| `userAgent` | `req.get('User-Agent')` | Client identification |

Production responses mask 5xx error details to prevent information disclosure (Section 5.3.5); development responses include the full stack and any `code`/`details` fields for fast diagnosis.

#### 6.5.3.5 Process Lifecycle Logging

The bootstrap and shutdown phases emit structured logs to mark significant lifecycle events. From `server.js`:

| Event | Log Level | Contextual Fields |
|-------|-----------|-------------------|
| Server started | `info` | `port`, `environment`, `production`, `pid` |
| Listener `EACCES` error | `error` | Descriptive message about elevated privileges |
| Listener `EADDRINUSE` error | `error` | Descriptive message about port conflict |
| `SIGTERM` or `SIGINT` received | `info` | Signal name; entry into `gracefulShutdown` funnel |
| `uncaughtException` | `error` | Full stack trace; routes to `gracefulShutdown` |
| `unhandledRejection` | `error` | Reason and promise; routes to `gracefulShutdown` |
| Graceful drain complete | `info` | Confirms `server.close` callback |

---

### 6.5.4 Health Check Architecture

The system implements two static HTTP health endpoints. Both are synchronous, perform no dependency checks (because no dependencies exist), and return HTTP 200 with a JSON payload. They are the principal external observability surface for orchestrators.

#### 6.5.4.1 Endpoint Specification

| Endpoint | Purpose | Response Payload | Consumer |
|----------|---------|------------------|----------|
| `GET /health` | Liveness — process is running | `{"status":"ok","timestamp":"<ISO8601>"}` | Load balancers, container runtimes |
| `GET /health/ready` | Readiness — process is accepting traffic | `{"status":"ready","timestamp":"<ISO8601>"}` | Kubernetes-style orchestrators |

Both endpoints are defined in `src/routes/health.routes.js` and mounted at the `/health` prefix in `src/routes/index.js` **before** the root API router. The mount precedence is recorded as ADR-008 (Section 5.3.6): probes must remain reachable regardless of API expansion.

#### 6.5.4.2 Probe Properties

| Property | Value | Rationale |
|----------|-------|-----------|
| HTTP method | `GET` only | Idempotent; safe for high-frequency polling |
| Response status | HTTP 200 (always when worker is responsive) | Binary up/down semantics |
| Response media type | `application/json` | Structured payload for orchestrator parsing |
| Synchronicity | Fully synchronous handler | Sub-millisecond response time |
| Dependency checks | **None** | No DB, cache, or upstream service exists to check |
| Authentication | **None** | Probes designed to be polled without credentials |
| Probe polling cadence | Determined by external orchestrator | Application places no upper bound |

#### 6.5.4.3 Health Probe Compatibility Matrix

The endpoints conform to widely accepted health check conventions and integrate with the following orchestrators without modification:

| Orchestrator | Configuration Point | Endpoint to Use |
|--------------|---------------------|-----------------|
| Kubernetes | `livenessProbe.httpGet.path` | `/health` |
| Kubernetes | `readinessProbe.httpGet.path` | `/health/ready` |
| AWS ECS / ALB | Target Group `HealthCheckPath` | `/health` |
| Docker | `HEALTHCHECK CMD curl -f` | `/health` |
| HAProxy | `option httpchk GET` | `/health` |

---

### 6.5.5 PM2 Process Supervision Metrics

PM2 supplies the second observability layer: process-level metrics produced by the supervisor that hosts the worker pool. These metrics are not exported to a metrics backend; they are surfaced through PM2's own CLI surface (`pm2 monit`, `pm2 logs`, `pm2 list`).

#### 6.5.5.1 Process Metrics Available

| Metric | Source | Surfaced Via |
|--------|--------|--------------|
| Per-worker CPU utilization | PM2 supervisor sampling | `pm2 monit` interactive view |
| Per-worker memory (RSS) | PM2 supervisor sampling | `pm2 monit`, `pm2 list` |
| Restart count | PM2 supervisor counter | `pm2 list`, restart budget evaluation |
| Worker uptime | PM2 supervisor counter | `pm2 list` |
| Worker status (online/stopped/errored) | PM2 supervisor state machine | `pm2 list`, `pm2 status` |
| Per-worker stdout/stderr | PM2 log capture (`merge_logs: true`) | `pm2 logs`, `logs/combined.log`, `logs/error.log` |

#### 6.5.5.2 PM2 Configuration That Drives Metrics

The relevant settings from `ecosystem.config.js` are reproduced below — these are the policy values against which PM2 evaluates worker health and emits restart events:

| Setting | Value | Metric/Event Triggered |
|---------|-------|------------------------|
| `instances` | `'max'` | Determines worker count = host CPU core count |
| `max_memory_restart` | `'1G'` | Memory-bound restart event when worker exceeds 1 GB |
| `min_uptime` | `'10s'` | Stable-worker classification threshold |
| `max_restarts` | `10` | Restart budget within `min_uptime` window |
| `restart_delay` | `4000` ms | Backoff between restart attempts |
| `kill_timeout` | `5000` ms | Grace period before SIGKILL |
| `listen_timeout` | `8000` ms | Port-bind window |
| `merge_logs` | `true` | All workers append to shared log files |
| `instance_var` | `'NODE_APP_INSTANCE'` | Unique instance ID for log correlation |

#### 6.5.5.3 PM2 Operational Surfaces

The PM2 CLI is the canonical operator-facing dashboard for process metrics. There is no custom application dashboard within scope; PM2's built-in tooling is the dashboard.

| Command | Purpose | Refresh Cadence |
|---------|---------|-----------------|
| `pm2 monit` | Interactive live monitoring: per-worker CPU%, memory, log tail | Continuous (TUI) |
| `pm2 list` | Tabular snapshot: status, restart count, uptime, memory | On invocation |
| `pm2 logs` (or `npm run pm2:logs`) | Stream merged stdout/stderr from all workers | Continuous (tail) |
| `pm2 show <app>` | Detailed inspection of one app: env, paths, restart history | On invocation |
| `pm2 status` | Equivalent to `pm2 list` | On invocation |

---

### 6.5.6 Performance Metrics and SLA Monitoring

The system's performance profile is dominated by the synchronous, side-effect-free nature of its handlers and the absence of any I/O on the request path. The de facto SLAs are static targets rather than tracked metrics — there is no in-process histogram, percentile calculator, or SLO budget tracker.

#### 6.5.6.1 Performance SLA Matrix

| Operation | SLA Target | Enforcement Mechanism |
|-----------|------------|------------------------|
| `GET /` response time | Sub-millisecond per request | Synchronous handler; no I/O |
| `GET /health` response time | Sub-millisecond per request | Synchronous handler; no dependency checks |
| `GET /health/ready` response time | Sub-millisecond per request | Synchronous handler; no dependency checks |
| Worker startup (port bind) | Within `listen_timeout: 8000ms` | PM2 enforces; failure triggers restart |
| Graceful shutdown drain | Within `SHUTDOWN_TIMEOUT: 30000ms` | App-level timer; PM2 SIGKILL at `kill_timeout: 5000ms` as safety net |
| Memory per worker | Below `max_memory_restart: '1G'` | PM2 restarts worker on breach |
| Restart budget | At most 10 restarts within `min_uptime: '10s'` | PM2 halts restarts at budget exhaustion |
| Restart stability | Minimum 10 seconds uptime before resetting budget | PM2 `min_uptime: '10s'` |

#### 6.5.6.2 Capacity Tracking Thresholds

Capacity tracking at this layer is heuristic and operator-driven rather than algorithmic. The following thresholds inform manual capacity decisions:

| Capacity Dimension | Threshold | Action Implied |
|--------------------|-----------|----------------|
| Worker memory approaching 1 GB | > 800 MB sustained | Investigate for memory leak; review `pm2 monit` |
| Restart budget consumption | Any worker hitting `max_restarts: 10` | Operator escalation; review recent deploys |
| Combined log disk usage | > 280 MB (14d × 20MB cap) | Confirm rotation gzip is functioning |
| Error log disk usage | > 600 MB (30d × 20MB cap) | Confirm rotation gzip is functioning |
| CPU utilization per worker | Sustained > 80% | Indicates load near capacity; horizontal scaling consideration |
| Worker count vs. CPU cores | `pm2 list` shows < `instances: max` | Workers crashed and could not recover |

Multi-host capacity planning is **out of scope at this layer**; per Section 5.4.6, whole-host failure is "delegated to the deployment platform."

#### 6.5.6.3 Business Metrics

**Business metrics are not applicable to this system.** Per Section 6.1.1.1, the sole productive endpoint `GET /` returns the static string `Hello, World!\n` and has no domain business logic. There are no conversions, transactions, user actions, feature flag activations, or revenue-relevant events to count or aggregate. The introduction of business metrics would require the prior introduction of domain logic — both are deferred to future iterations.

---

### 6.5.7 Incident Response Posture

The system has **no automated alert routing, no escalation policy engine, no on-call rotation integration, and no incident management platform** in scope. Incident response is operator-driven and built on the resilience primitives documented in Section 6.1.5. This section documents the response posture that follows from those primitives.

#### 6.5.7.1 Alert Flow Architecture

Alerts in this system are emergent signals visible to operators through log inspection and PM2 status; they are not actively routed by the application. The diagram below depicts how a failure event propagates from detection through operator awareness.

```mermaid
flowchart TD
    SRC{Failure or<br/>Lifecycle Event}

    SRC -->|Request-bound error| RBE[errorHandler.js Stage 8<br/>logger.error with request context]
    SRC -->|Worker crash| WC[PM2 detects worker exit]
    SRC -->|Memory greater than 1 GB| MEM[max_memory_restart triggers]
    SRC -->|Bind EACCES/EADDRINUSE| BF[server.js process.exit 1]
    SRC -->|uncaughtException| UE[Logged then gracefulShutdown]
    SRC -->|unhandledRejection| UR[Logged then gracefulShutdown]

    RBE --> EFILE[error-DATE.log<br/>30-day retention]
    UE --> EFILE
    UR --> EFILE

    WC --> PM2EVAL[PM2 evaluates restart budget]
    MEM --> PM2EVAL
    BF --> PM2EVAL

    PM2EVAL --> BUDGET{Restarts in last 10s<br/>less than 10?}
    BUDGET -->|Yes| RESTART[Worker replaced<br/>after restart_delay 4000ms]
    BUDGET -->|No| HALT[PM2 halts restarts<br/>Worker pool degraded]

    RESTART --> STEADY([Steady-state restored])
    HALT --> OPALERT[Operator-Visible Alert Surfaces]

    EFILE -.->|Future ingestion| FAGG[Future Log Aggregator<br/>queries / alerts]
    OPALERT --> SURFACE1[pm2 list shows<br/>errored or stopped status]
    OPALERT --> SURFACE2[Error log volume spike<br/>visible on disk]
    OPALERT --> SURFACE3[Health probe failures<br/>visible to load balancer]

    SURFACE1 --> OPS([Operator Inspection])
    SURFACE2 --> OPS
    SURFACE3 --> OPS

    OPS --> RUNBOOK[Manual Runbook Execution<br/>Section 6.5.7.3]
    FAGG -.->|Out of scope| EXT[External Alert Routing<br/>PagerDuty, Opsgenie, etc.]
```

#### 6.5.7.2 Alert Threshold Matrix

The following matrix enumerates the implicit alert conditions visible to operators. None of these conditions trigger automated routing in scope — they are surfaced through PM2 status, health probe responses, and log inspection.

| Condition | Detection Surface | Severity | Operator Action |
|-----------|-------------------|----------|-----------------|
| Worker exit (single) | PM2 supervisor; `pm2 list` shows restart counter increment | Low | Monitor for budget consumption |
| Worker exit (sustained) | `pm2 list` shows `restart` count climbing | Medium | Inspect `error-DATE.log` for cause |
| Restart budget exhausted | PM2 halts restarts; `pm2 list` shows worker stopped | High | Manual restart; root-cause analysis required |
| Memory threshold breach | PM2 `max_memory_restart` fires; visible in `pm2 monit` | Medium | Investigate for leak; review recent deploys |
| Health probe failure | Load balancer marks instance unhealthy; orchestrator removes from rotation | High | External; verify worker pool via `pm2 list` |
| Bind error at startup | `error-DATE.log` entry + immediate `process.exit(1)` | High | Operator must fix port conflict or privileges and redeploy |
| Configuration error | `validateConfig` throws → process exits → PM2 escalates | High | Operator must fix `.env` and redeploy |
| Uncaught exception | `error-DATE.log` entry + graceful drain + PM2 restart | High | Review stack trace; identify root cause |
| Unhandled rejection | `error-DATE.log` entry + graceful drain + PM2 restart | High | Review reason; identify unawaited promise |
| Log volume spike | `combined-DATE.log` approaches 20 MB cap before rotation | Low | Verify no log-injection or runaway logging |

#### 6.5.7.3 Runbook Procedures

The following operator runbooks codify the response to each high-severity condition. These runbooks are minimalist because the system itself is minimalist — each scenario reduces to log inspection, root cause analysis, and either configuration fix or restart.

| Scenario | Primary Diagnostic | Recovery Step |
|----------|-------------------|----------------|
| Restart budget exhausted | `pm2 logs --err` (recent entries) + `tail logs/error-<DATE>.log` | Fix root cause in code/config → `pm2 reload <app>` |
| Bind error at startup | `tail logs/error-<DATE>.log` for `EACCES`/`EADDRINUSE` | Free the port or run with appropriate privileges → `npm start` |
| Memory threshold breach | `pm2 monit` to observe per-worker memory trend | Investigate leak; consider lowering `max_memory_restart` if false positive |
| Health probe failure | `curl http://localhost:3000/health` from host | If 200, verify load balancer config; else `pm2 restart <app>` |
| Configuration error | Inspect last 50 lines of `error-DATE.log` | Correct `.env` against `.env.example` template → redeploy |
| Log disk saturation | `du -sh logs/` and verify gzip artifacts present | Confirm rotation policy active; archive or purge old gzipped files |
| Worker hang past `kill_timeout` | `pm2 logs` shows SIGKILL signal | Investigate why graceful drain exceeded 5s (or 30s app timeout) |

#### 6.5.7.4 Escalation Procedures

There is **no automated escalation engine** in scope. The escalation pattern is implicit in the PM2 supervisor's restart budget exhaustion event:

| Escalation Tier | Trigger | Owner |
|-----------------|---------|-------|
| Tier 0 — Self-healing | Worker crash within restart budget | PM2 supervisor (automatic) |
| Tier 1 — Operator awareness | Restart count climbing in `pm2 list` | Operator inspecting status |
| Tier 2 — Operator intervention | Restart budget exhausted; PM2 halts | Operator runs runbook (Section 6.5.7.3) |
| Tier 3 — External orchestrator | Health probes fail; instance removed from rotation | Deployment platform (Kubernetes, ALB, etc.) |

The pairing of Tier 2 and Tier 3 is intentional: the application is responsible for honest health reporting; the deployment platform is responsible for actioning the report.

#### 6.5.7.5 Post-Mortem Process

Post-mortem processes are out of scope as a tooling concern but in scope as a documentation discipline. The minimum forensic evidence available for any incident is:

| Evidence Source | Retention | Forensic Value |
|-----------------|-----------|-----------------|
| `error-DATE.log` | 30 days | Full stack traces, request context (method, URL, IP, UA, timestamp) |
| `combined-DATE.log` | 14 days | All severity entries above `LOG_LEVEL`; HTTP access trail via Morgan |
| PM2 restart history | Until PM2 process restart | Restart timestamps and exit codes |
| `logs/error.log` (PM2-merged) | Until manual rotation | stderr from all workers |

Post-incident improvement tracking is intentionally lightweight: the recommended pattern is a code change, configuration change, or runbook update committed to the same repository, with the incident log entry (or its `error-DATE.log` reference) cited in the commit message.

---

### 6.5.8 Future Observability Integration Points

The system is designed so that downstream observability integration is purely additive — no architectural inversion is required to attach an external aggregator or APM vendor.

#### 6.5.8.1 Planned Future Integrations

| Integration | Status | Architectural Hook |
|-------------|--------|--------------------|
| Log aggregation (CloudWatch, ELK, Splunk, DataDog) | Pending — Section 3.4.3 | Winston JSON production format is natively ingestible; add a new Winston transport or external file shipper (Fluent Bit, Vector, Filebeat) |
| Distributed tracing | Out of current scope — Section 5.4.2.2 | Insert OpenTelemetry middleware as new stage immediately after Helmet (Stage 1) to propagate trace context through the pipeline |
| In-process metrics exporter | Out of current scope — Section 5.4.1 | Add `prom-client` and a `/metrics` route after `/health` to expose Prometheus-format metrics |
| APM agent | Out of current scope — Section 3.4.4 | Most APM SDKs require only `require('agent')` at the top of `server.js` before `src/app.js` is loaded |
| Alert routing platform | Out of current scope — Section 6.5.7 | Operates on aggregated logs/metrics, not on the application directly |

#### 6.5.8.2 Compatibility Guarantees

The current architecture preserves compatibility with future observability stacks via the following properties:

| Property | Compatibility Implication |
|----------|---------------------------|
| Winston `format.json()` in production | Compatible with every JSON-aware log aggregator without transformation |
| Stable, structured error log fields | Field-based querying is feasible from day one of aggregator onboarding |
| Health endpoints conformant to standard conventions | Compatible with Kubernetes, ECS, Docker, HAProxy, ALB without modification |
| PM2 cluster mode | Compatible with PM2 Plus / Keymetrics for managed PM2 dashboards if licensed |
| Stateless workers | No correlation infrastructure (trace IDs, session IDs) needs to be migrated when adopting distributed tracing |

---

### 6.5.9 Non-Applicability Matrix

The table below provides a definitive mapping from each canonical "Monitoring and Observability" prompt sub-topic to its disposition in this system.

#### 6.5.9.1 Monitoring Infrastructure Concerns

| Prompt Sub-Topic | Disposition | Justification |
|------------------|-------------|---------------|
| Metrics collection (in-process exporters) | **Not applicable** | No Prometheus, statsd, OpenMetrics client; Section 5.4.1 exclusion |
| Log aggregation (external pipeline) | **Out of scope (planned future work)** | Section 3.4.3 lists CloudWatch/ELK integration as pending |
| Distributed tracing | **Not applicable** | Section 5.4.2.2 — no upstream/downstream service calls to trace |
| Alert management (automated routing) | **Not applicable** | No PagerDuty/Opsgenie integration in scope; emergent log-based alerting only |
| Dashboard design (custom) | **Not applicable** | PM2 native CLI is the dashboard surface; no Grafana/Kibana in scope |

#### 6.5.9.2 Observability Pattern Concerns

| Prompt Sub-Topic | Disposition | Justification |
|------------------|-------------|---------------|
| Health checks | **Present** (Section 6.5.4) | `/health` (liveness) and `/health/ready` (readiness) implemented |
| Performance metrics (in-process counters/histograms) | **Not applicable** | No metric library; SLAs are static design targets (Section 6.5.6.1) |
| Business metrics | **Not applicable** | No domain business logic exists; Section 6.5.6.3 |
| SLA monitoring (programmatic) | **Not applicable** | No SLO budget tracker; static targets enforced by PM2 policy |
| Capacity tracking | **Heuristic only** | Operator-driven via PM2 CLI and log disk usage (Section 6.5.6.2) |

#### 6.5.9.3 Incident Response Concerns

| Prompt Sub-Topic | Disposition | Justification |
|------------------|-------------|---------------|
| Alert routing | **Not applicable** | No external routing platform in scope; emergent alerts surfaced via PM2/logs |
| Escalation procedures | **Implicit** (Section 6.5.7.4) | Four-tier model from PM2 self-healing to deployment-platform escalation |
| Runbooks | **Present** (Section 6.5.7.3) | Minimalist diagnostic + recovery steps per scenario |
| Post-mortem processes | **Lightweight** (Section 6.5.7.5) | 30-day error log retention + commit-message discipline |
| Improvement tracking | **Repository-driven** | Code/config/runbook changes committed against incident references |

---

### 6.5.10 Cross-References

For topics adjacent to this section, readers should consult:

| Topic | Canonical Location |
|-------|--------------------|
| Logging integration flow diagram (Morgan → Winston → Filesystem) | Section 4.1.3.1 |
| Error flow diagram (request-bound, listener, process exceptions) | Section 5.4.3.1 |
| Recovery decision flow (PM2 restart budget evaluation) | Section 5.4.6.1 |
| Worker topology diagram (PM2 supervisor + worker pool) | Section 6.1.3.1 |
| Resilience pattern implementation diagram (integrated lifecycle) | Section 6.1.5.2 |
| Performance SLAs (full table) | Section 5.4.5 |
| Disaster recovery procedures (full matrix) | Section 5.4.6 |
| Health probe endpoints and orchestrator compatibility | Section 6.1.3.3 |
| PM2 configuration table (full operational policy) | Section 5.2.1.2, Section 6.1.4.2 |
| Log file rotation and retention policies | Section 3.5.2, Section 3.5.3 |
| ADR-006 (rotation policy), ADR-007 (JSON production logs) | Section 5.3.6 |
| ADR-008 (health route mount precedence) | Section 5.3.6 |
| ADR-009 (no in-application retry logic) | Section 5.3.6 |
| Error classification and retry/fallback strategy | Section 4.3.2, Section 5.4.3 |
| Future log aggregation integration | Section 3.4.3 |
| Out-of-scope observability vendor list | Section 1.3.2, Section 3.4.4 |

---

### 6.5.11 References

#### 6.5.11.1 Source Files Examined

- `server.js` — HTTP server bootstrap with structured startup logging (`port`, `environment`, `production`, `pid`); listener error handlers for EACCES/EADDRINUSE; four process-level error/signal handlers (SIGTERM, SIGINT, uncaughtException, unhandledRejection); `gracefulShutdown(signal)` funnel function with 30-second `SHUTDOWN_TIMEOUT` timer.
- `ecosystem.config.js` — PM2 cluster mode declarative configuration including all metric-relevant settings: `exec_mode: 'cluster'`, `instances: 'max'`, `autorestart: true`, `max_memory_restart: '1G'`, `min_uptime: '10s'`, `max_restarts: 10`, `restart_delay: 4000`, `kill_timeout: 5000`, `listen_timeout: 8000`, `merge_logs: true`, `log_date_format: 'YYYY-MM-DD HH:mm:ss Z'`, `source_map_support: true`, `instance_var: 'NODE_APP_INSTANCE'`, and log file paths (`logs/combined.log`, `logs/error.log`, `logs/out.log`).
- `src/app.js` — Application Factory; 8-stage middleware pipeline registration including Morgan at Stage 6 and error handler at Stage 8.
- `src/routes/index.js` — Route aggregator that mounts `/health` router before root `/` router (ADR-008).
- `src/routes/health.routes.js` — Liveness (`GET /health`) and readiness (`GET /health/ready`) endpoints; both synchronous, both return HTTP 200 with JSON payload and ISO-8601 timestamp; neither performs dependency checks.
- `src/middleware/errorHandler.js` — Centralized error handler with structured logging context (`message`, `stack`, `statusCode`, `method`, `url`, `timestamp`, `ip`, `userAgent`); environment-aware response masking 5xx details in production.
- `src/middleware/requestLogger.js` — Morgan factory with environment-aware format selection (`combined` in production, `dev` otherwise); stream adapter piping to Winston `http` level; `skipHealthChecks` filter option.
- `src/utils/logger.js` — Winston singleton implementation; custom severity levels (error/warn/info/http/debug); color mapping; console transport plus two daily-rotating file transports; rotation event logging at `info` level; `exitOnError: false`; per-transport `handleExceptions: true` / `handleRejections: true`; transport `on('error')` handlers routed to `console.error`; `logger.stream.write` adapter for Morgan integration.
- `src/config/logger.config.js` — Static Winston configuration constants (levels, colors, rotation policy: 20 MB cap, 14d combined / 30d error retention, gzip on rotation).
- `src/config/index.js` — dotenv loading; validation of `PORT`, `NODE_ENV`, `LOG_LEVEL`; `Object.freeze` on configuration object; supports `LOG_TO_FILE` override flag.
- `package.json` — Dependency manifest documenting `winston@^3.17.0`, `winston-daily-rotate-file@^5.0.0`, `morgan@^1.10.0`; absence of any APM SDK, OpenTelemetry package, or `prom-client`; `engines.node: '>=18.0.0'` constraint; `pm2:logs` and related operational scripts.
- `.env.example` — Documents the three supported environment variables (`PORT`, `NODE_ENV`, `LOG_LEVEL`); template for `.env` reissuance.
- `README.md` — Operational documentation: PM2 CLI commands (`pm2 monit`, `pm2 logs`, `pm2 list`); logging section and log level table.

#### 6.5.11.2 Folders Explored

- `/` (repository root) — Contains `server.js`, `ecosystem.config.js`, `package.json`, `.env.example`, `README.md`, `src/`, `blitzy/`.
- `src/` (depth 1) — Application source root: `app.js` plus subfolders `config/`, `middleware/`, `routes/`, `utils/`.
- `src/utils/` (depth 2) — Contains `logger.js` — the Winston singleton that is the logging backbone.
- `src/config/` (depth 2) — Contains `index.js` (environment loader and validator) and `logger.config.js` (logger constants).
- `src/routes/` (depth 2) — Contains `index.js` (aggregator), `health.routes.js` (probes), `api.routes.js` (root handler).
- `src/middleware/` (depth 2) — Contains `errorHandler.js`, `requestLogger.js`, `index.js` (barrel export).

#### 6.5.11.3 Technical Specification Sections Referenced

- **Section 1.2 SYSTEM OVERVIEW** — Twelve-component inventory; integration patterns table identifying liveness, readiness, and log aggregation surfaces.
- **Section 1.3 SCOPE** — Out-of-scope observability vendors and performance monitoring explicitly enumerated.
- **Section 2.1 FEATURE CATALOG** — F-008 (HTTP request logging), F-011 (health checks), F-015 (Winston logging) requirement IDs.
- **Section 2.4 IMPLEMENTATION CONSIDERATIONS** — Performance requirements; scalability strategy; remaining work including pending log aggregation setup.
- **Section 3.2 FRAMEWORKS & LIBRARIES** — Winston 3.17.0, morgan 1.10.0, winston-daily-rotate-file 5.0.0 dependency versions.
- **Section 3.4 THIRD-PARTY SERVICES** — APM vendor exclusion list; planned log aggregation as future integration.
- **Section 3.5 DATABASES & STORAGE** — Log file rotation/retention policies (the only persistent data); confirms no database, no cache, no session store.
- **Section 3.6 DEVELOPMENT & DEPLOYMENT** — PM2 configuration table; npm scripts including `pm2:logs`.
- **Section 4.1 SYSTEM WORKFLOWS** — Logging integration flow diagram (Morgan → Winston → Filesystem); PM2 cluster lifecycle flow.
- **Section 4.3 TECHNICAL IMPLEMENTATION** — Error classification; retry/fallback strategy (none); audit mechanisms.
- **Section 5.1 HIGH-LEVEL ARCHITECTURE** — Persistence points table; external integration matrix with log aggregator placeholder.
- **Section 5.2 COMPONENT DETAILS** — Logger singleton details; custom log levels; transports table; PM2 ecosystem detailed settings.
- **Section 5.3 TECHNICAL DECISIONS** — ADR-006 (rotation policy), ADR-007 (JSON in production), ADR-008 (health mount precedence), ADR-009 (no retry), ADR-010 (no database).
- **Section 5.4 CROSS-CUTTING CONCERNS** — Canonical monitoring/observability approach (5.4.1, 5.4.2); error handling patterns and flow diagram (5.4.3); performance SLAs (5.4.5); disaster recovery procedures and decision flow (5.4.6).
- **Section 6.1 Core Services Architecture** — Worker topology diagram; resilience pattern implementation diagram; PM2 configuration enforcement; non-applicability rationale.
- **Section 6.2 Database Design** — Operational log persistence vs. application data distinction.
- **Section 6.3 Integration Architecture** — Standardized integration contracts including the future log aggregation sink.

## 6.6 Testing Strategy

### 6.6.1 Applicability Assessment

#### 6.6.1.1 Hybrid Applicability Declaration

**Detailed Testing Strategy is not applicable for this system** in the conventional enterprise sense of a multi-layered automated testing pyramid integrated with CI/CD pipelines, dedicated unit/integration/E2E frameworks, coverage instrumentation, parallel test orchestration, flaky-test quarantine workflows, and quality-gate enforcement at merge time. The `hello_world` repository is a backward-compatible Express.js migration of an existing 12-line tutorial server whose entire HTTP surface comprises three endpoints (`GET /`, `GET /health`, `GET /health/ready`) returning static content; it has no domain business logic, no persistent data, no external dependencies, no authenticated users, and no business workflows whose regression would justify the cost of constructing an automated test infrastructure at this iteration.

However, a **basic manual validation approach** and a substantial set of **architectural testability seams** ARE present. This section therefore takes a **hybrid documentation approach** consistent with Sections 6.1, 6.2, 6.3, 6.4, and 6.5:

1. It explicitly declares non-applicability for the canonical Unit Testing, Integration Testing, End-to-End Testing, Test Automation, and Quality Metrics sub-topics with authoritative source citations (Section 6.6.1.2 and Section 6.6.2).
2. It documents in full the **manual validation approach** that is actually used to confirm correctness (Section 6.6.3).
3. It catalogs the **architectural testability seams** that the codebase has deliberately preserved so that future automated tests can be introduced without architectural rework (Section 6.6.4).
4. It enumerates the **future testing roadmap** including the load testing and security audit tasks currently tracked in the outstanding-work backlog (Section 6.6.5).
5. It provides the required Mermaid diagrams covering the current manual validation flow, the future automated test execution flow, and the minimal test environment architecture.
6. It supplies a consolidated **non-applicability matrix** (Section 6.6.7) that maps every prompt sub-topic to its disposition in this system.

#### 6.6.1.2 Authoritative Non-Applicability Citations

The non-applicability declaration is supported by independent, mutually reinforcing statements across the Technical Specification and supporting project documentation:

| Specification Section | Authoritative Statement |
|----------------------|-------------------------|
| Section 1.3.2 (Out-of-Scope Elements) | Excludes the entire "Testing" category: unit tests (Jest, Mocha), integration test framework, coverage, and CI/CD pipeline |
| Section 2.4.1 (Technical Constraints) | Records "Test infrastructure out of scope" mapped to F-018 (`test` script) per Tech Spec Section 0.6 |
| Section 3.6.7 (Excluded Deployment Technologies) | Explicitly excludes Jest, Mocha, Vitest, Jasmine, Supertest as Testing Frameworks; Istanbul, c8, nyc as Test Coverage Tools; GitHub Actions, Jenkins, CircleCI, GitLab CI, Travis CI as CI/CD Platforms |
| Section 3.6.3 (npm Scripts) | "The intentionally failing `test` script communicates and enforces the documented out-of-scope status of testing infrastructure" |
| Project Guide §4 (`blitzy/documentation/Project Guide.md`) | "Unit Tests ✅ N/A — Testing infrastructure explicitly out of scope per Agent Action Plan Section 0.6" |
| Project Guide Risk Register | "No unit tests — Severity: Low; Likelihood: High; Mitigation: Consider adding Jest test suite in future iteration" |

#### 6.6.1.3 Rationale for the Minimal Testing Posture

The decision to ship without automated testing infrastructure follows from concrete properties of the system, each documented elsewhere in this specification:

| Property | Implication for Testing |
|----------|------------------------|
| No domain business logic (Section 6.1.1.1) | Nothing semantically rich to assert beyond byte-for-byte response parity |
| No external dependencies (Section 5.1.4) | No integration contracts to mock or stub; no service boundaries to exercise |
| No database, cache, or session store (ADR-010, Section 5.3.6) | No test data fixtures, no setup/teardown semantics, no transactional rollback |
| Stateless workers (Section 6.1.3.2) | No inter-request state to validate; every request is self-contained |
| Three static endpoints (Section 6.3.2.2) | Test surface is trivially enumerable and trivially verifiable by `curl` |
| Backward-compatibility contract (Section 1.2.3) | `GET /` must return `"Hello, World!"` exactly — a single-string byte-parity assertion |
| Migration project, not greenfield | Inherited the scope of a 12-line tutorial; testing infrastructure would dwarf the substantive code |

Per the Project Guide's risk assessment, the absence of unit tests is rated **Low severity / High likelihood**, with the mitigation being "Consider adding Jest test suite in future iteration." The risk is rated low precisely because the validation cost is dominated by three trivially asserted contracts; the likelihood is rated high because no automated test exists today.

---

### 6.6.2 Out-of-Scope Testing Components

#### 6.6.2.1 Excluded Testing Frameworks and Tools

The following testing concerns are declared out of scope by the project's scope boundaries (Section 1.3.2) and excluded-technologies inventory (Section 3.6.7):

| Category | Excluded Technologies |
|----------|----------------------|
| Unit test frameworks | Jest, Mocha, Vitest, Jasmine, AVA, tap |
| HTTP integration test tools | Supertest, chai-http, node-mocks-http |
| Assertion libraries | Chai, Should.js, Expect (standalone) |
| Mocking and stubbing | Sinon, proxyquire, nock, testdouble |
| Coverage instrumentation | Istanbul, c8, nyc |
| E2E and browser automation | Cypress, Playwright, Puppeteer, Selenium, Karma |
| Load testing tools | k6, autocannon, Artillery, JMeter (deferred to future roadmap) |
| CI/CD platforms | GitHub Actions, Jenkins, CircleCI, GitLab CI, Travis CI |

These exclusions are independently verifiable from the dependency manifest: `package.json` declares exactly 8 production dependencies (`compression`, `cors`, `dotenv`, `express`, `helmet`, `morgan`, `winston`, `winston-daily-rotate-file`) and exactly 1 dev dependency (`nodemon`). The absence of any testing-related package is intentional and architecturally significant.

#### 6.6.2.2 Verified Absence of Test Artifacts

A complete file-system survey of the repository confirms that **no test artifacts exist** at any path:

| Artifact Class | Result |
|----------------|--------|
| `*.test.js` files | None present at any depth |
| `*.spec.js` files | None present at any depth |
| `__tests__/`, `tests/`, `test/`, `spec/` directories | None present |
| `jest.config.*`, `.mocharc.*`, `vitest.config.*` files | None present |
| Coverage outputs (`coverage/`) | None produced; `.gitignore` defensively excludes the directory |
| Test fixtures or mock data files | None present |

#### 6.6.2.3 Intentionally Failing Test Script

The `package.json` `scripts.test` entry is configured to fail loudly with `echo "Error: no test specified" && exit 1`. Per Section 3.6.3, this is a deliberate communication device — it ensures that any caller (CI runner, contributor, automation) attempting to invoke `npm test` receives an unmistakable signal that no test suite exists at this iteration, rather than the silent zero-exit-code success that some test stubs would produce.

The non-zero exit status from `npm test` also makes the out-of-scope state observable to any future CI/CD wiring: the moment a real CI pipeline is added, this script must be replaced as part of the same change set that introduces an actual test runner.

---

### 6.6.3 Manual Validation Approach (Current Implementation)

In place of automated tests, the system relies on **structured manual validation** performed at migration completion and re-performed by any operator before deployment. This approach is appropriate to the system's static surface and is the de facto "test plan" of the project.

#### 6.6.3.1 Validation Activities Performed

Per the Project Guide completed-work breakdown ("Validation & Testing | 2h | Manual testing, endpoint verification"), the validation effort comprises five distinct activities:

| Activity | Mechanism | Duration |
|----------|-----------|----------|
| Endpoint behavior verification | `curl` invocations against the three documented endpoints | Manual, repeatable |
| Response payload parity check | Visual inspection of payload body against expected contract | Manual, repeatable |
| Security header inspection | `curl -I` to enumerate Helmet-injected response headers | Manual, repeatable |
| Source compilation validation | Node.js parsing of all 12 source files | Automatic on bootstrap |
| Dependency vulnerability scan | `npm audit` against the full dependency graph | Automatable; the only programmatic quality gate |

#### 6.6.3.2 Endpoint Validation Results

The Project Guide records the actual outcomes of manual endpoint verification at the migration validation milestone:

| Endpoint | Expected Response | Validation Status |
|----------|-------------------|-------------------|
| `GET /` | Literal `Hello, World!` text | ✅ Passes |
| `GET /health` | JSON body with `status: "ok"` and ISO-8601 timestamp | ✅ Passes |
| `GET /health/ready` | JSON body with `status: "ready"` and ISO-8601 timestamp | ✅ Passes |
| `GET /nonexistent` | HTTP 404 with JSON error envelope | ✅ Passes |
| Response headers on every endpoint | CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy | ✅ Passes |

The README's "Endpoints" section documents the canonical `curl` invocations that operators are expected to use for repeat verification. These commands constitute the executable specification of the manual validation procedure.

#### 6.6.3.3 Quality Gates That ARE Enforced

The system enforces three quality gates that approximate the role of automated checks in a conventional testing pipeline:

| Quality Gate | Mechanism | Current Status |
|--------------|-----------|----------------|
| Syntax compilation rate | Node.js loader parses all `require()`d modules at startup; bootstrap fails on syntax error | 100% (12/12 source files compile) per Section 1.2.3 |
| Dependency vulnerability count | `npm audit` against the resolved dependency graph | 0 vulnerabilities across 141 packages per Section 3.3.1 |
| Runtime endpoint contract conformance | Manual `curl` verification against documented contracts | All endpoints conform per Section 6.6.3.2 |

The syntax compilation gate is the most immediate: if any of the 12 source modules contains a syntax error, the application fails to start (the `require()` graph traversal in `server.js` will throw), and PM2 will not classify any worker as stable. The npm audit gate is the only programmatically queryable quality signal in the project.

#### 6.6.3.4 Manual Validation Flow Diagram

The diagram below depicts the end-to-end manual validation flow performed by an operator (or migration validator) before declaring the system ready for deployment. The flow is intentionally simple — three endpoint checks, a security-header inspection, and an `npm audit` invocation.

```mermaid
flowchart TD
    START([Operator initiates validation<br/>npm start or npm run pm2:start])
    
    START --> AUDIT[Run npm audit<br/>Quality Gate 1: Vulnerabilities]
    AUDIT --> AUDIT_OK{Zero vulnerabilities?}
    AUDIT_OK -->|No| AUDIT_FAIL[Investigate findings<br/>Update dependencies]
    AUDIT_FAIL --> AUDIT
    AUDIT_OK -->|Yes| BOOT
    
    BOOT[Worker bootstrap completes<br/>Quality Gate 2: Compilation]
    BOOT --> BOOT_OK{All 12 modules<br/>load successfully?}
    BOOT_OK -->|No| BOOT_FAIL[Inspect error log<br/>Fix syntax/require error]
    BOOT_FAIL --> START
    BOOT_OK -->|Yes| EP1
    
    EP1[curl GET /<br/>Expect: Hello, World!]
    EP1 --> EP1_CHK{Response matches<br/>byte-for-byte?}
    EP1_CHK -->|No| FAIL([Validation FAILED<br/>File defect])
    EP1_CHK -->|Yes| EP2
    
    EP2[curl GET /health<br/>Expect: status ok + timestamp]
    EP2 --> EP2_CHK{JSON shape and<br/>status correct?}
    EP2_CHK -->|No| FAIL
    EP2_CHK -->|Yes| EP3
    
    EP3[curl GET /health/ready<br/>Expect: status ready + timestamp]
    EP3 --> EP3_CHK{JSON shape and<br/>status correct?}
    EP3_CHK -->|No| FAIL
    EP3_CHK -->|Yes| EP4
    
    EP4[curl GET /nonexistent<br/>Expect: HTTP 404 + JSON error]
    EP4 --> EP4_CHK{HTTP 404 returned<br/>with JSON envelope?}
    EP4_CHK -->|No| FAIL
    EP4_CHK -->|Yes| HEADERS
    
    HEADERS[curl -I against any endpoint<br/>Quality Gate 3: Security Headers]
    HEADERS --> H_CHK{CSP, HSTS, X-Frame-Options,<br/>X-Content-Type-Options present?}
    H_CHK -->|No| FAIL
    H_CHK -->|Yes| PASS([Validation PASSED<br/>System ready for deployment])
```

---

### 6.6.4 Architectural Testability Seams

Although no automated tests exist in scope, the architecture has been **deliberately designed to be testable**. The seams documented below are present in the codebase today and are recorded as the integration points through which a future test suite would attach without requiring architectural rework.

#### 6.6.4.1 Application Factory Pattern (ADR-001)

The single most important testability seam is the separation between `src/app.js` (the Application Factory) and `server.js` (the HTTP listener owner). This seam is recorded as ADR-001 in Section 5.3.6 with the explicit consequence: *"Enables import-based testing without listener; adds one file to the bootstrap path."*

Per Section 5.1.1.1: *"The factory is the canonical idiom for testable Node.js services and is preserved here as the seam through which testing and additional bootstrap orchestration will be introduced."* Per Section 5.3.1: *"The factory boundary is the canonical seam for integration testing without TCP port binding."*

In-code documentation reinforces the testability intent at the file level:

| Source File | Documented Testability Statement |
|-------------|----------------------------------|
| `src/app.js` (lines 3–6) | "Creates and configures the Express application with a complete middleware pipeline. This module separates application configuration from server bootstrapping for better **testability** and reusability." |
| `server.js` (lines 6–7) | "Main entry point for the Express.js application. Handles server initialization, startup, and graceful shutdown. This file separates server bootstrapping from application configuration (src/app.js) for better **testability** and flexibility." |
| `server.js` (line 13) | Exports server instance "**for testing purposes**" |
| `server.js` (lines 242–247) | `@example` JSDoc block demonstrating Jest-style `afterAll((done) => server.close(done))` cleanup pattern |

#### 6.6.4.2 Testable Surfaces Inventory

Every functional module in the codebase exports a testable surface. The inventory below enumerates every exported module and its testability property:

| Module | Export Shape | Testability Property |
|--------|--------------|---------------------|
| `src/app.js` | Configured Express app instance | Importable without binding; `request(app)` pattern (Supertest) ready |
| `src/middleware/errorHandler.js` | 4-arg `(err, req, res, next)` function | Pure middleware; injectable mocks for `req`/`res`/`logger` |
| `src/middleware/requestLogger.js` | Factory function `requestLogger(options)` | Returns Morgan middleware; options-driven (`skipHealthChecks`) |
| `src/middleware/index.js` | Barrel export of middleware modules | Each export individually mountable |
| `src/routes/api.routes.js` | Express Router with single `GET /` handler | Mountable in isolation |
| `src/routes/health.routes.js` | Express Router with `/health` and `/health/ready` handlers | Mountable in isolation |
| `src/routes/index.js` | Aggregated Router | Composition-testable |
| `src/config/index.js` | Frozen configuration object | `validateConfig` testable via `process.env` manipulation + module re-require |
| `src/utils/logger.js` | Winston singleton | `exitOnError: false`; per-transport error handlers prevent test instability |
| `server.js` | HTTP server instance | Exported with `@example` showing test cleanup pattern |

#### 6.6.4.3 Stateless Architecture Test Implications

The stateless property of the application — formalized as the "Per-Worker Statelessness" principle in Section 5.1.1.2 — has direct consequences for any future test suite. Per Section 6.2.3.2, the architecture eliminates entire classes of test setup/teardown complexity that conventional services require:

| Conventional Test Concern | Disposition for This System |
|---------------------------|----------------------------|
| Database setup/teardown | Not required — no database exists |
| Transactional rollback per test | Not required — no transactional substrate |
| Cache reset between tests | Not required — no cache exists |
| Session store cleanup | Not required — no session store |
| Fixture data loading | Not required — no business data flows |
| Per-test state isolation | Inherent — every request is self-contained |

#### 6.6.4.4 Logger Behavior Suitable for Test Environments

The Winston singleton in `src/utils/logger.js` is configured with properties that prevent it from destabilizing a test runner:

| Logger Property | Test-Environment Benefit |
|-----------------|--------------------------|
| `exitOnError: false` | Logger never terminates the test process on transport failure |
| File transports gated on `NODE_ENV=production` OR `LOG_TO_FILE=true` | Tests run with console-only transport; no log files polluted |
| Per-transport `on('error')` handlers route to `console.error` | Recursive logging failures cannot crash the test runner |
| `NODE_ENV=test` accepted by `validateConfig` (matches `/^[a-zA-Z0-9_-]+$/`) | Test runs can declare a distinct environment without validation failure |

Per the `src/config/index.js` semantics, any `NODE_ENV` value other than `production` (including `test`) yields `isDevelopment === true`, which selects the development log format and disables the file transports — exactly the behavior needed for clean test execution.

#### 6.6.4.5 Future Test Execution Flow Diagram

The diagram below depicts the **future** test execution flow that would result if a Jest + Supertest suite were attached at the Application Factory seam. The diagram does not describe currently-implemented code; it shows where automated tests would attach and how they would interact with the existing modules. This flow is shown for reference and to confirm that no architectural rework would be required to introduce it.

```mermaid
flowchart TB
    subgraph CI["Future CI/CD Pipeline - Out of Scope Today"]
        TRIGGER[Push or PR Event]
        RUNNER[Test Runner Process<br/>NODE_ENV=test<br/>LOG_TO_FILE=false]
    end

    subgraph TestSuite["Future Test Suite - Not Implemented"]
        UNIT[Unit Test Files<br/>e.g. errorHandler.test.js<br/>requestLogger.test.js<br/>config/index.test.js]
        INT[Integration Test Files<br/>e.g. app.test.js<br/>routes.test.js]
        E2E[Smoke Test Files<br/>Optional - HTTP via supertest]
    end

    subgraph FACTORY["Application Factory Seam - PRESENT TODAY"]
        APP[src/app.js<br/>Configured Express instance<br/>No listener attached]
    end

    subgraph Modules["Existing Testable Surfaces"]
        EH[errorHandler.js<br/>4-arg pure function]
        RL[requestLogger.js<br/>Factory function]
        AR[api.routes.js<br/>Express Router]
        HR[health.routes.js<br/>Express Router]
        IR[routes/index.js<br/>Aggregated Router]
        CFG[config/index.js<br/>Frozen object]
        LOG[utils/logger.js<br/>Winston singleton]
    end

    subgraph Reports["Test Reporting - Out of Scope Today"]
        RESULTS[Test Results<br/>JUnit XML / TAP / etc.]
        COVERAGE[Coverage Reports<br/>e.g. lcov via Istanbul]
        GATE{Quality Gate<br/>Pass/Fail}
    end

    TRIGGER --> RUNNER
    RUNNER --> UNIT
    RUNNER --> INT

    UNIT -.->|direct require| EH
    UNIT -.->|direct require| RL
    UNIT -.->|direct require| CFG
    UNIT -.->|direct require| LOG

    INT -.->|require app<br/>no listen| APP
    INT -.->|supertest request app| APP
    APP --> EH
    APP --> RL
    APP --> IR
    IR --> AR
    IR --> HR

    E2E -.->|Optional: spawn server.js<br/>full bootstrap| APP

    UNIT --> RESULTS
    INT --> RESULTS
    E2E --> RESULTS

    UNIT -.->|Optional instrumentation| COVERAGE
    INT -.->|Optional instrumentation| COVERAGE

    RESULTS --> GATE
    COVERAGE --> GATE

    style TestSuite stroke-dasharray: 5 5
    style CI stroke-dasharray: 5 5
    style Reports stroke-dasharray: 5 5
    style APP fill:#fef3c7
```

The yellow-tinted node identifies the **single architectural seam** at which the entire future test surface attaches — the `src/app.js` factory. Dashed boundaries indicate components that are deliberately out of scope today but compatible with the current architecture.

---

### 6.6.5 Future Testing Roadmap

The Project Guide and Section 2.4.6 (Outstanding Work) identify three testing-adjacent tasks tracked in the 6-hour outstanding-work backlog. Two of these tasks are concrete and scheduled; the third is a recommended mitigation against the "no unit tests" risk.

#### 6.6.5.1 Load Testing Task (Outstanding Work Item #5)

**Effort**: 1.5 hours · **Priority**: Medium · **Risk Severity**: Low

**Description**: Perform basic load testing to verify cluster mode performance characteristics under sustained traffic.

**Tooling Direction**: Per the Project Guide, the recommended tools are `autocannon` (Node-native, minimal install) or `k6` (richer scripting, JS-based). Both are explicitly out-of-process load generators and would be invoked against a running PM2 cluster rather than required as project dependencies.

**Acceptance Criteria** (per Project Guide):

| Criterion | Verification Method |
|-----------|---------------------|
| Cluster mode distributes load across all workers | Observe per-worker request counts in `pm2 monit` during load run |
| Sustained throughput is documented as performance baseline | Capture `autocannon`/`k6` summary output for archival |
| No worker triggers `max_memory_restart` under expected load | `pm2 list` restart counter remains stable post-run |
| Sub-millisecond response targets hold under load | Examine response-time percentiles in load-test output |

#### 6.6.5.2 Security Audit Task (Outstanding Work Item #6)

**Effort**: 1.0 hours · **Priority**: Low

**Description**: Review Helmet configuration and conduct a security scan as a one-time hardening pass before production deployment. While this is documented in Section 6.4.10 as security work, it also serves as a security-test substitute in the absence of a security test framework.

**Activities** (per Project Guide):

| Activity | Tool / Reference |
|----------|------------------|
| Run `npm audit` regularly (re-confirmation) | npm built-in |
| Review Helmet security header defaults | Helmet documentation; OWASP Secure Headers Project |
| Conduct OWASP security checklist review | OWASP Top 10 (2021) categories applicable to public HTTP APIs |
| Validate CORS allow-list against deployment context | Section 6.4.10 outstanding task #3 |

#### 6.6.5.3 Unit Test Suite (Risk Mitigation Recommendation)

The Project Guide Risk Assessment records the absence of unit tests as a known risk and recommends introduction of a Jest test suite in a future iteration as the mitigation:

| Risk Attribute | Value |
|----------------|-------|
| Risk | No unit tests |
| Severity | Low |
| Likelihood | High |
| Mitigation | Consider adding Jest test suite in future iteration |

The recommended scope, if undertaken, would attach at the Application Factory seam (Section 6.6.4.1) and exercise the testable surfaces enumerated in Section 6.6.4.2 using Supertest-style HTTP requests against the imported `app` instance.

#### 6.6.5.4 Test Environment Architecture (Future Implementation)

If a test suite is later introduced, the test environment would have an unusually small footprint owing to the absence of databases, brokers, and external services. The diagram below depicts the minimal future test environment.

```mermaid
flowchart TB
    subgraph DEV["Developer Workstation or CI Runner"]
        NODE[Node.js >= 18.0.0<br/>Engine constraint per package.json]
        NPM[npm Package Manager<br/>Resolves test dev deps]

        subgraph ENV["Test Environment Variables"]
            EV1[NODE_ENV=test]
            EV2[LOG_LEVEL=error]
            EV3[LOG_TO_FILE=false]
            EV4[PORT=0 - ephemeral if listen<br/>or unbound if app-only]
        end

        subgraph FUT["Future Test Dependencies - Not Installed Today"]
            JEST[Jest or Mocha<br/>Test runner]
            SUP[Supertest<br/>HTTP assertion via app import]
            COV[Istanbul / c8<br/>Coverage instrumentation]
        end

        subgraph SUT["System Under Test - Existing Code"]
            APP[src/app.js<br/>Imported via require<br/>No TCP bind]
            MW[Middleware modules<br/>Pure functions]
            R[Route modules<br/>Express Routers]
            CFG[config/index.js<br/>Re-required per test]
        end

        subgraph OUTPUT["Test Output"]
            CONSOLE[Console transport only<br/>File transports inactive]
            REPORT[Test results<br/>Pass/Fail counters]
        end
    end

    subgraph EXCLUDED["Explicitly Excluded From Test Environment"]
        DB[(No Database)]
        CACHE[(No Cache)]
        BROKER[(No Message Broker)]
        VENDOR[(No External Services)]
        TLS[(No TLS Termination<br/>delegated upstream)]
    end

    NODE --> NPM
    NPM -.->|Future install| FUT

    ENV --> APP
    ENV --> CFG
    FUT -.->|Future require| APP
    FUT -.->|Future invocation| MW
    FUT -.->|Future invocation| R

    APP --> MW
    APP --> R
    APP --> CFG

    APP --> CONSOLE
    FUT -.->|Future emit| REPORT
    FUT -.->|Future emit| OUTPUT

    style FUT stroke-dasharray: 5 5
    style EXCLUDED stroke-dasharray: 5 5
    style EXCLUDED fill:#fee2e2
```

The red-tinted "Explicitly Excluded" cluster is the architectural property that makes this test environment exceptionally simple to provision: no Docker Compose stack, no test databases, no fake-broker containers, no service virtualization — only a Node.js runtime, the existing source tree, and a future test runner.

---

### 6.6.6 Reference Test Patterns for Future Implementation

The following patterns are documented as **reference material**, not as currently-implemented code. They are reproduced here so that future contributors introducing tests can do so consistently with the architectural seams that the codebase has preserved.

#### 6.6.6.1 Server Cleanup Pattern (Documented In Code)

The canonical test cleanup pattern is documented directly in `server.js` (lines 242–247) as a JSDoc `@example` block. Per the in-file documentation, an integration test or smoke test that imports `server.js` (rather than `src/app.js`) must ensure the HTTP server is closed before the test runner exits. The documented pattern uses a Jest-style `afterAll` hook calling `server.close(done)` to allow the listener to drain before the runner terminates the worker. This pattern is the canonical reference for any future smoke test that requires the full bootstrap rather than the bare factory.

#### 6.6.6.2 Supertest-Style API Testing Pattern (Reference)

For integration-style tests, the recommended pattern is to `require('./src/app')` (which yields the configured Express app without binding a TCP port) and pass it to Supertest's `request(app)` builder. The HTTP method/path/expectation chain is asserted in-process, with no TCP socket involvement and no port allocation. The three documented endpoints would each map to one assertion suite:

| Endpoint | Expected Response | Status | Content-Type |
|----------|-------------------|--------|--------------|
| `GET /` | Literal `Hello, World!\n` | 200 | `text/plain` |
| `GET /health` | `{"status":"ok","timestamp":"<ISO8601>"}` | 200 | `application/json` |
| `GET /health/ready` | `{"status":"ready","timestamp":"<ISO8601>"}` | 200 | `application/json` |
| `GET /nonexistent` | `{"status":"error","message":"Not Found - <url>"}` (dev) or masked (prod) | 404 | `application/json` |

The backward-compatibility contract for `GET /` per Section 1.2.3 is a byte-for-byte parity requirement: the response must remain `"Hello, World!"` exactly as the pre-migration tutorial server returned. This is the most semantically significant assertion in the entire prospective test suite.

#### 6.6.6.3 Error Handler Test Branches (Reference)

The centralized error handler in `src/middleware/errorHandler.js` has three documented branches per Section 5.4.3 that warrant unit-level coverage in any future suite:

| Branch | Trigger | Expected Response Shape |
|--------|---------|-------------------------|
| Production + statusCode ≥ 500 | `NODE_ENV=production` and `err.statusCode >= 500` | `{status: "error", message: "Internal server error"}` — masked, no stack |
| Production + statusCode < 500 | `NODE_ENV=production` and `err.statusCode < 500` | `{status: "error", message: err.message}` — preserved |
| Non-production | `NODE_ENV !== 'production'` | `{status, message, stack, statusCode, code?, details?}` — verbose |

All three branches must additionally emit a structured `error`-level log entry containing `{method, url, ip, userAgent, stack, timestamp}` regardless of the client-visible response shape.

#### 6.6.6.4 Middleware Pipeline Ordering Coverage (Reference)

Per Section 6.3.2.7, the 8-stage middleware pipeline ordering is an **architectural constraint**, not a stylistic preference. Future integration tests should verify the ordering-sensitive properties below:

| Stage | Middleware | Test-Relevant Behavior |
|-------|------------|------------------------|
| 1 | `helmet()` | CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy present on EVERY response (including 4xx and 5xx error responses) |
| 2 | `cors()` | Default wildcard origins today; future allow-list per Section 6.4.10 |
| 3 | `compression()` | gzip applied to responses >~1KB with `Accept-Encoding: gzip` |
| 4 | `express.json()` | ~100KB default body limit enforced |
| 5 | `express.urlencoded({extended: true})` | URL-encoded form parsing |
| 6 | `morgan(format, {stream})` | Format selection by environment; pipes to Winston `http` level |
| 7 | Route Aggregator | `/health` matched **before** root `/` (ADR-008) |
| 8 | Error Handler | 5xx masked in production; 4xx messages preserved |

#### 6.6.6.5 Process-Level Behaviors Excluded From Unit Tests

The following process-level behaviors documented in Sections 4.3.2 and 5.4.3 manipulate global process state and are typically excluded from unit-level testing. If exercised at all, they belong in smoke tests run against a child-process-spawned worker, not in same-process Jest/Mocha runs:

| Behavior | Trigger | Disposition in Code |
|----------|---------|---------------------|
| Listener bind failure (EACCES) | port < 1024 without privilege | `process.exit(1)` |
| Listener bind failure (EADDRINUSE) | port already bound | `process.exit(1)` |
| `uncaughtException` | Synchronous throw without catch | Log + `gracefulShutdown('uncaughtException')` |
| `unhandledRejection` | Promise rejection without `.catch()` | Log + `gracefulShutdown('unhandledRejection')` |
| `SIGTERM` reception | Orchestrator (PM2, Kubernetes) | `gracefulShutdown('SIGTERM')` |
| `SIGINT` reception | Operator Ctrl+C | `gracefulShutdown('SIGINT')` |
| Shutdown timeout | 30 seconds | `process.exit(1)` forced |

#### 6.6.6.6 Performance SLA Targets for Future Load Tests

If load tests are introduced per Section 6.6.5.1, the SLAs documented in Section 5.4.5 and Section 6.5.6.1 are the natural threshold values. These targets are static design targets, not actively measured metrics, so a future load test would represent the first programmatic confirmation of these claims.

| Operation | SLA Target |
|-----------|------------|
| `GET /` response time | Sub-millisecond per request |
| `GET /health` response time | Sub-millisecond per request |
| `GET /health/ready` response time | Sub-millisecond per request |
| Worker startup (port bind) | Within `listen_timeout: 8000` ms |
| Graceful shutdown drain | Within `SHUTDOWN_TIMEOUT: 30000` ms |
| Memory per worker | Below `max_memory_restart: '1G'` |
| Restart budget | At most 10 restarts within `min_uptime: '10s'` |
| Compression effect | ~70–80% size reduction for text payloads >1KB |

Per Section 6.5.6.2, the supplementary capacity-tracking thresholds that load tests should observe include worker memory >800 MB sustained (investigate for leak), sustained per-worker CPU >80% (horizontal scaling consideration), and any worker hitting the `max_restarts: 10` budget (operator escalation).

---

### 6.6.7 Non-Applicability Matrix

The table below provides a definitive mapping from each canonical "Testing Strategy" prompt sub-topic to its disposition in this system.

#### 6.6.7.1 Testing Approach Concerns

| Prompt Sub-Topic | Disposition | Justification |
|------------------|-------------|---------------|
| Unit testing — frameworks and tools | **Not implemented (out of scope)** | Section 1.3.2 excludes Jest, Mocha; Section 3.6.7 confirms; no test framework in `package.json` |
| Unit testing — organization structure | **Not applicable** | No test directories or `*.test.js` files exist; future structure unspecified |
| Unit testing — mocking strategy | **Not applicable** | No mocking library (`sinon`, `proxyquire`, `nock`) installed; stateless architecture eliminates most mocking needs |
| Unit testing — code coverage | **Not applicable** | No coverage instrumentation (Istanbul, c8, nyc) per Section 3.6.7; `.gitignore` defensively excludes `coverage/` |
| Unit testing — naming conventions | **Not applicable** | No tests exist; future convention unspecified |
| Unit testing — test data management | **Not applicable** | Stateless system has no test data per Section 6.2.3.2 |
| Integration testing — service integration approach | **Not applicable** | Single service; no inter-service integration to test per Section 6.1.1 |
| Integration testing — API testing strategy | **Manual only (current)** | `curl` invocations against three endpoints per Section 6.6.3.2; Supertest pattern documented for future use |
| Integration testing — database integration | **Not applicable** | No database per ADR-010 (Section 5.3.6) |
| Integration testing — external service mocking | **Not applicable** | No external services per Section 5.1.4 |
| Integration testing — test environment management | **Minimal future footprint** | Test environment requires only Node ≥18 + npm per Section 6.6.5.4 |
| E2E testing — test scenarios | **Manual only (current)** | Four-step manual flow per Section 6.6.3.4 |
| E2E testing — UI automation | **Not applicable** | No UI in scope (HTTP API only) |
| E2E testing — test data setup/teardown | **Not applicable** | Stateless; no fixtures required |
| E2E testing — performance testing | **Future work (Task #5)** | 1.5h load testing task per Section 6.6.5.1 |
| E2E testing — cross-browser testing | **Not applicable** | No browser-rendered UI exists |

#### 6.6.7.2 Test Automation Concerns

| Prompt Sub-Topic | Disposition | Justification |
|------------------|-------------|---------------|
| CI/CD integration | **Not applicable** | CI/CD platforms excluded per Section 3.6.7 (GitHub Actions, Jenkins, CircleCI, GitLab CI, Travis CI) |
| Automated test triggers | **Not applicable** | No tests to trigger; `npm test` intentionally fails per Section 3.6.3 |
| Parallel test execution | **Not applicable** | No test runner to parallelize |
| Test reporting requirements | **Not applicable** | No automated reports; manual validation results documented in Project Guide |
| Failed test handling | **Manual investigation** | Validation failure ⇒ defect filing per Section 6.6.3.4 |
| Flaky test management | **Not applicable** | No tests exist that could be flaky |

#### 6.6.7.3 Quality Metrics Concerns

| Prompt Sub-Topic | Disposition | Justification |
|------------------|-------------|---------------|
| Code coverage targets | **Not applicable** | No coverage instrumentation in scope |
| Test success rate requirements | **Not applicable** | No automated tests to compute success rate against |
| Performance test thresholds | **Static targets only** | SLAs documented in Section 6.5.6.1 are static design targets, not actively measured |
| Quality gates | **Three present** | Syntax compilation (100%), npm audit (0 vulns), manual endpoint conformance per Section 6.6.3.3 |
| Documentation requirements | **Present** | README documents manual `curl` verification commands; Project Guide records validation results |

#### 6.6.7.4 Security Testing Concerns

| Prompt Sub-Topic | Disposition | Justification |
|------------------|-------------|---------------|
| Automated security tests | **Not applicable** | No security test framework in scope |
| Dependency vulnerability scan | **Present** | `npm audit` reports 0 vulnerabilities across 141 packages per Section 3.3.1 |
| Penetration testing | **Future work (Task #6)** | 1.0h security audit task per Section 6.6.5.2 |
| Security header validation | **Manual (`curl -I`)** | CSP, HSTS, X-Frame-Options inspected manually per Section 6.6.3.2 |
| OWASP checklist review | **Future work (Task #6)** | Included in Security Audit task scope |

---

### 6.6.8 Cross-References

For topics adjacent to this section, readers should consult:

| Topic | Canonical Location |
|-------|--------------------|
| Out-of-scope testing categories (authoritative list) | Section 1.3.2 |
| Excluded testing frameworks and CI/CD platforms | Section 3.6.7 |
| Intentionally failing `test` script rationale | Section 3.6.3 |
| Test infrastructure technical constraint | Section 2.4.1 |
| Outstanding load testing task (#5) | Section 2.4.6 |
| Outstanding security audit task (#6) | Section 2.4.6, Section 6.4.10 |
| Application Factory pattern (testability rationale) | Section 5.3.6 (ADR-001), Section 5.1.1.1, Section 5.3.1 |
| Performance SLAs (load-test target values) | Section 5.4.5, Section 6.5.6.1 |
| Capacity tracking thresholds | Section 6.5.6.2 |
| Three-endpoint contract specifications | Section 6.3.2.2, Section 5.1.4 |
| Eight-stage middleware pipeline ordering | Section 6.3.2.7 |
| Error handler response branching (production vs non-production) | Section 5.4.3, Section 6.4.5.3 |
| Process-level error handling (uncaught/unhandled/signals) | Section 4.3.2, Section 5.4.3, Section 6.4.5.7 |
| Stateless architecture implications for test setup/teardown | Section 6.2.3.2, Section 5.1.1.2 |
| Logger configuration suitable for test runs | Section 5.2.4.3, Section 6.5.3.2.2 |
| Backward-compatibility byte-parity contract for `GET /` | Section 1.2.3 |
| npm audit as the sole automated quality gate | Section 3.3.1, Section 1.2.3 |

---

### 6.6.9 References

#### 6.6.9.1 Source Files Examined

- `package.json` — Confirmed `scripts.test` set to `echo "Error: no test specified" && exit 1` (intentionally failing); 8 production dependencies (`compression`, `cors`, `dotenv`, `express`, `helmet`, `morgan`, `winston`, `winston-daily-rotate-file`); 1 dev dependency (`nodemon` only); zero testing-related packages; `engines.node` constraint `>=18.0.0`
- `package-lock.json` — Confirmed 141 packages, 0 vulnerabilities per `npm audit`
- `README.md` — Documents manual `curl`-based verification commands for the three endpoints; lists `test` as a supported `NODE_ENV` identifier; no Testing or Test Suite section present
- `server.js` — HTTP server bootstrap; exports server instance via `module.exports = server` with `@example` JSDoc block (lines 242–247) demonstrating `afterAll((done) => server.close(done))` Jest-style cleanup pattern; comments at lines 6–7 and 13 explicitly state separation "for better testability and flexibility"
- `src/app.js` — Application Factory pattern; comments at lines 3–6 explicitly state separation "for better testability and reusability"; 8-stage middleware pipeline registration; exports configured Express app without binding any listener
- `src/routes/api.routes.js` — `GET /` returning `Hello, World!\n` as `text/plain`; testable Express Router export
- `src/routes/health.routes.js` — `GET /health` and `GET /health/ready` returning JSON with ISO-8601 timestamp; both synchronous, no dependency checks; testable Express Router export
- `src/routes/index.js` — Route aggregator mounting `/health` before `/` per ADR-008; composition-testable
- `src/middleware/errorHandler.js` — 4-argument Express error middleware; three response branches (production-5xx-masked, production-4xx-preserved, non-production-verbose); structured logging context `{method, url, ip, userAgent, stack, timestamp}`
- `src/middleware/requestLogger.js` — Morgan factory function with `skipHealthChecks` option; Winston stream adapter integration
- `src/middleware/index.js` — Barrel export aggregating middleware modules
- `src/config/index.js` — `validateConfig` enforces `PORT` numeric range, `NODE_ENV` regex `/^[a-zA-Z0-9_-]+$/`, `LOG_LEVEL` enum; `Object.freeze` applied; accepts `NODE_ENV=test` as a valid environment identifier
- `src/utils/logger.js` — Winston singleton with `exitOnError: false`, per-transport `on('error')` handlers routed to `console.error`, file transports gated on `NODE_ENV=production` OR `LOG_TO_FILE=true` (test-friendly by default)
- `ecosystem.config.js` — PM2 configuration including `listen_timeout: 8000`, `kill_timeout: 5000`, `min_uptime: '10s'`, `max_restarts: 10`, `max_memory_restart: '1G'`, `restart_delay: 4000` — the policy values against which a future load test would be evaluated
- `.env.example` — Three environment variables (`PORT`, `NODE_ENV`, `LOG_LEVEL`); no test-related variables; serves as the configuration template for any test environment
- `.gitignore` — Excludes `coverage/` defensively (none produced today); excludes `.env*` to protect any future test-environment secrets
- `blitzy/documentation/Project Guide.md` — Section 4 "Unit Tests ✅ N/A"; "Validation & Testing | 2h | Manual testing, endpoint verification"; endpoint validation results table; outstanding work table including Load Testing (Task #5, 1.5h) and Security Audit (Task #6, 1.0h); risk register entry "No unit tests"

#### 6.6.9.2 Folders Explored

- `/` (repository root, depth 0) — Confirmed absence of `tests/`, `test/`, `__tests__/`, `spec/` directories; presence of `package.json`, `server.js`, `ecosystem.config.js`, `src/`, `blitzy/`
- `src/` (depth 1) — Application source root: `app.js`, `config/`, `middleware/`, `routes/`, `utils/`; no test files at this level
- `src/routes/` (depth 2) — Three route modules; no test files; no fixtures
- `src/middleware/` (depth 2) — Three middleware modules; no test files; no mocks
- `src/config/` (depth 2) — Two configuration modules; no test fixtures
- `src/utils/` (depth 2) — Logger utility; no test artifacts
- `blitzy/documentation/` — Project Guide and Technical Specification reference documents

#### 6.6.9.3 Technical Specification Sections Referenced

- **Section 1.2 SYSTEM OVERVIEW** — Twelve-component inventory; success criteria including "Validation & Testing | 2.0 hours" manual completed-work breakdown; "Source file compilation rate | 100% | 100% (12/12)"; "npm audit vulnerabilities | 0 | 0"
- **Section 1.3 SCOPE** — Authoritative out-of-scope declaration for unit tests, integration tests, coverage, and CI/CD pipeline
- **Section 2.4 IMPLEMENTATION CONSIDERATIONS** — Section 2.4.1 technical constraint "Test infrastructure out of scope"; Section 2.4.6 Outstanding Work items #5 (Load Testing 1.5h) and #6 (Security Audit 1.0h)
- **Section 3.2 FRAMEWORKS & LIBRARIES** — Absence of testing libraries; Application Factory pattern testability rationale
- **Section 3.3 OPEN SOURCE DEPENDENCIES** — 141 packages, 0 npm-audit vulnerabilities (the only programmatic quality gate)
- **Section 3.6 DEVELOPMENT & DEPLOYMENT** — Section 3.6.3 `test` script as "intentional placeholder" enforcing out-of-scope status; Section 3.6.7 explicit exclusions of testing frameworks, coverage tools, and CI/CD platforms
- **Section 4.3 TECHNICAL IMPLEMENTATION** — Error classification branches; listener error handling; process-level error trigger points relevant to test boundaries
- **Section 5.1 HIGH-LEVEL ARCHITECTURE** — Section 5.1.1.1 "factory is the canonical idiom for testable Node.js services"; Section 5.1.1.2 per-worker statelessness principle; Section 5.1.4 absence of external integrations
- **Section 5.3 TECHNICAL DECISIONS** — ADR-001 Application Factory ("Enables import-based testing without listener"); ADR-009 No Retry; ADR-010 No Database; Section 5.3.1 "factory boundary is the canonical seam for integration testing without TCP port binding"
- **Section 5.4 CROSS-CUTTING CONCERNS** — Section 5.4.3 error handling response branches that any future error-handler unit test would assert; Section 5.4.5 performance SLAs that would serve as load-test thresholds; Section 5.4.6 disaster recovery
- **Section 6.1 Core Services Architecture** — Non-applicability framing template; worker isolation; stateless property
- **Section 6.2 Database Design** — Stateless architecture implications for test data management (Section 6.2.3.2)
- **Section 6.3 Integration Architecture** — Section 6.3.2.2 three-endpoint contract specifications; Section 6.3.2.7 8-stage pipeline ordering as an architectural constraint
- **Section 6.4 Security Architecture** — Section 6.4.10 outstanding security audit task overlapping with the testing roadmap; security headers as manual validation targets
- **Section 6.5 MONITORING AND OBSERVABILITY** — Section 6.5.6.1 performance SLA matrix; Section 6.5.6.2 capacity tracking thresholds; logger self-protection properties relevant to test stability

# 7. User Interface Design

## 7.1 APPLICABILITY ASSESSMENT

### 7.1.1 No User Interface Required

**No user interface required.**

The `hello_world` project does not define, implement, or expose a user interface of any kind. It is a backend-only HTTP service whose entire surface area consists of programmatic HTTP endpoints consumed by other software systems (load balancers, container orchestrators, the PM2 supervisor, and API clients). Consequently, this section contains no UI technology selections, screen inventories, interaction flows, schemas, or visual design considerations.

### 7.1.2 Confirming Evidence from Repository Structure

The repository contains none of the artifacts that would indicate the presence of a user interface. Specifically, the codebase has no `views/`, `public/`, `client/`, `frontend/`, `static/`, or `assets/` directories; no HTML, CSS, JSX, TSX, Vue, or Svelte source files; and no server-side template files (EJS, Pug, Handlebars, Mustache, Nunjucks). The Express application factory in `src/app.js` does not invoke `app.set('view engine', ...)`, `app.set('views', ...)`, or `express.static()`, all of which would be present in an application that rendered or served UI content.

The production dependency manifest (`package.json`) lists exclusively backend packages — `express`, `helmet`, `cors`, `compression`, `dotenv`, `morgan`, `winston`, and `winston-daily-rotate-file`. No frontend framework (React, Vue, Angular, Svelte), no CSS framework (Bootstrap, Tailwind), no template engine, and no client-side bundler is declared as a dependency.

### 7.1.3 Confirming Evidence from Specification Cross-References

This conclusion is corroborated by multiple authoritative sections of this Technical Specification:

| Reference | Confirmation |
|-----------|-------------|
| Section 1.2.1 — Integration with Existing Enterprise Landscape | All integration points are infrastructure-level: liveness probe, readiness probe, PM2 process management, log aggregation, and environment configuration |
| Section 1.3.1 — Implementation Boundaries | User groups are limited to "Developers, DevOps engineers, automated probes, end-user API consumers" — no UI end users |
| Section 1.3.2 — Out-of-Scope Elements | Even API documentation UIs (Swagger/OpenAPI) are explicitly excluded, as are WebSocket and GraphQL alternative interfaces |
| Section 5.1.1.1 — Architectural Style and Rationale | The system is a "layered monolithic HTTP service" with four tiers: Bootstrap, Application, Middleware, and Support — no presentation or view tier exists |
| Section 5.1.1.3 — System Boundaries | Inbound interfaces are restricted to HTTP requests, POSIX signals, and environment variables; no GUI, CLI shell, or browser-facing surface is exposed |
| Section 5.1.3.3 — Data Transformation Points | The only transformations performed are body parsing, response compression, log formatting, and error response construction — no HTML rendering or view templating |

## 7.2 PROGRAMMATIC CONSUMER INTERFACES

### 7.2.1 Endpoint Surface (Non-UI)

For completeness, the system exposes exactly three HTTP endpoints, all of which return machine-oriented payloads rather than human-facing UI content. These endpoints are documented in full in Section 6.3 (Integration Architecture) and are summarized here solely to underscore that the response media types are non-UI:

| Endpoint | Method | Content-Type | Payload Form | Intended Consumer |
|----------|--------|-------------|--------------|-------------------|
| `/` | GET | `text/plain` | `Hello, World!\n` | API consumers (programmatic) |
| `/health` | GET | `application/json` | `{status: "ok", timestamp: <ISO8601>}` | Load balancers, orchestrators |
| `/health/ready` | GET | `application/json` | `{status: "ready", timestamp: <ISO8601>}` | Kubernetes-style orchestrators |

None of these endpoints return `text/html`, set a `<!DOCTYPE>` declaration, render a template, or serve static UI assets. The root endpoint deliberately returns plain text to maintain backward compatibility with the original `server.js` implementation.

### 7.2.2 Stakeholder Interface Map (Non-UI)

The stakeholders who interact with the system do so exclusively through programmatic or operational channels:

| Stakeholder | Interface Mechanism | Interface Type |
|-------------|---------------------|----------------|
| Application Developers | `npm run dev` CLI, `nodemon` auto-restart | Command-line tooling |
| DevOps / Operations | PM2 CLI (`npm run pm2:start`, `pm2 logs`), log file tailing | Command-line tooling, log files |
| Load Balancers / Orchestrators | HTTP polling against `/health` and `/health/ready` | Machine-to-machine HTTP |
| API Consumers | HTTP `GET /` returning `text/plain` | Machine-to-machine HTTP |
| Security Auditors | HTTP response header inspection (Helmet output) | HTTP protocol headers |
| PM2 Supervisor | `ecosystem.config.js` declarative configuration + POSIX signals | Out-of-band configuration |

No stakeholder category accesses the system through a browser-based UI, a desktop application, a mobile application, an admin console, or any other rendered visual surface.

## 7.3 FUTURE CONSIDERATIONS

### 7.3.1 UI Introduction Path

Should a user interface be required in a future phase, the Express Application Factory pattern documented in Section 5.1.1.1 provides the natural extension seam. A future UI tier could be introduced by adding `express.static()` middleware to serve a Single Page Application bundle, mounting a template-rendered router, or fronting the API with an independently deployed frontend application. Such additions are explicitly listed under "Future Phase Considerations" in Section 1.3.2 only insofar as features like API versioning and i18n would also benefit from a UI; no UI work is planned for the current scope.

### 7.3.2 Boundary Preservation

If a UI is added in a future phase, the current backend architecture preserves a clean separation: the Application Factory (`src/app.js`) and Route Aggregator (`src/routes/index.js`) can register UI-serving routes alongside the existing API and health routes without disturbing the eight-stage middleware pipeline. The 12-Factor configuration model and the per-worker statelessness property (both detailed in Section 5.1.1.2) would continue to apply unchanged.

## 7.4 REFERENCES

### 7.4.1 Files Examined

- `package.json` — Verified dependency manifest contains no frontend frameworks, no CSS frameworks, no template engines, and no client-side bundlers
- `src/app.js` — Verified Express application factory does not configure a view engine, does not mount `express.static()`, and does not register session/cookie/CSRF middleware
- `src/routes/api.routes.js` — Verified `GET /` returns plain text rather than HTML
- `src/routes/health.routes.js` — Verified `GET /health` and `GET /health/ready` return JSON payloads
- `README.md` — Verified project description as a production-ready Express.js API service with no UI mentioned
- `ecosystem.config.js` — Verified PM2 configuration does not reference any UI build, deploy, or serve steps

### 7.4.2 Folders Inspected

- Repository root — Confirmed absence of `views/`, `public/`, `client/`, `frontend/`, `static/`, `assets/`, or `ui/` directories
- `src/` — Confirmed source structure is limited to `app.js`, `config/`, `middleware/`, `routes/`, and `utils/` — all backend modules

### 7.4.3 Technical Specification Sections Cross-Referenced

- Section 1.2 SYSTEM OVERVIEW — Confirmed all integration points are infrastructure-level (health probes, log aggregation, PM2 process management) with no UI surfaces
- Section 1.3 SCOPE — Confirmed in-scope deliverables exclude any UI work; out-of-scope list explicitly excludes UI-adjacent features such as Swagger/OpenAPI UIs
- Section 5.1 HIGH-LEVEL ARCHITECTURE — Confirmed the architectural style is "layered monolithic HTTP service" with four backend tiers (Bootstrap, Application, Middleware, Support) and no presentation/view tier

# 8. Infrastructure

## 8.1 INFRASTRUCTURE APPLICABILITY ASSESSMENT

### 8.1.1 Hybrid Applicability Statement

**Detailed Infrastructure Architecture is partially applicable for this system.** The `hello_world` Express.js application is intentionally designed as a **single-host, stateless HTTP service** that defers conventional enterprise infrastructure concerns (cloud orchestration, container fabric, Infrastructure as Code, managed CI/CD) to the surrounding deployment environment, while internally implementing the minimal infrastructure surface required for a production-grade Node.js process tree.

The applicability matrix below maps each infrastructure topic from the canonical framework to its disposition in this system, with authoritative cross-references to upstream specification sections that establish the rationale.

| Infrastructure Topic | Applicability | Authoritative Source |
|----------------------|---------------|----------------------|
| Cloud Platform Services | Not Applicable | Sections 1.3.2, 3.4, 3.6.7 |
| Containerization (Docker, Podman, OCI) | Not Applicable | Sections 1.3.2, 3.6.7 |
| Container Orchestration (Kubernetes, Swarm, Nomad) | Not Applicable | Sections 1.3.2, 3.6.7 |
| Infrastructure as Code (Terraform, CloudFormation, Ansible) | Not Applicable | Section 3.6.7 |
| Managed CI/CD Platforms (GitHub Actions, Jenkins, CircleCI) | Not Applicable | Section 3.6.7 |
| Reverse Proxy / Service Mesh (Nginx, Istio, Linkerd) | Not Applicable | Sections 1.3.2, 3.6.7, 6.1.3.4 |
| Process Supervision (PM2 cluster mode) | **Applicable** | Sections 3.6.4, 6.1.3, 6.1.4.2 |
| Local File Logging Infrastructure | **Applicable** | Sections 3.5.2, 3.5.3, 6.5.3 |
| Environment Configuration (`.env` / dotenv) | **Applicable** | Sections 3.6.5, 5.4.2 |
| Package Management (npm + lockfile) | **Applicable** | Section 3.3 |
| Health Probe Endpoints (vendor-agnostic) | **Applicable** | Sections 6.1.3.3, 6.5.4 |
| Signal-Based Lifecycle Contracts | **Applicable** | Sections 5.4.3, 5.4.6, 6.1.5.1 |

### 8.1.2 Rationale for Non-Applicability of Conventional Infrastructure

The deliberate exclusion of cloud, container, IaC, and managed CI/CD technologies is a **first-class architectural decision** rather than an oversight. The system targets a deployment posture where the operator owns the surrounding infrastructure substrate, and the application exposes **standardized integration contracts** that allow any conforming substrate to host it without code modification. The exclusion list, drawn from Section 3.6.7, is reproduced here for clarity:

| Excluded Category | Specific Technologies | Reason for Exclusion |
|-------------------|-----------------------|----------------------|
| Containerization | Docker, Podman, Buildah, OCI runtimes | Out of scope per Section 1.3.2; PM2 provides process isolation at the OS level |
| Container Orchestration | Kubernetes, Docker Swarm, HashiCorp Nomad, AWS ECS | Single-host scope per Section 1.3.1; multi-host orchestration delegated to deployment platform per Section 5.4.6 |
| Infrastructure as Code | Terraform, CloudFormation, Pulumi, Ansible | Configuration declaratively expressed via `ecosystem.config.js` and `.env` files only |
| Cloud Deployment | AWS, Google Cloud Platform, Microsoft Azure SDKs | Vendor-neutral by design; system runs on commodity VM or bare metal |
| CI/CD Platforms | GitHub Actions, Jenkins, CircleCI, GitLab CI, Travis CI | Manual deployment workflow; CI/CD tooling left to operator choice |
| Reverse Proxy | Nginx, HAProxy, Traefik, Caddy | TLS termination and L7 routing delegated to external load balancer |
| Service Mesh | Istio, Linkerd, Consul Connect | No service-to-service traffic; single-tier application |
| APM / Observability Vendors | DataDog, New Relic, Dynatrace, AppDynamics | Three-signal observability via Winston/PM2/health probes; vendor integration deferred |

> **Cross-Reference Anchors:** Section 1.3.2 (Out-of-Scope Elements), Section 3.4 (Third-Party Services), Section 3.6.7 (Explicitly Excluded Deployment Technologies), Section 5.4.6 (Disaster Recovery Delegation), Section 6.1.1 (Microservices Non-Applicability).

### 8.1.3 What IS Provided: The Vendor-Agnostic Infrastructure Contract Surface

Although the application avoids hard coupling to any specific infrastructure vendor, it exposes a precisely defined set of integration contracts that allow it to be hosted on any compliant substrate. This contract surface is the system's **infrastructure interface**:

| Contract | Implementation | Compatible Deployment Substrates |
|----------|----------------|----------------------------------|
| Liveness Probe | `GET /health` → `200 {status:"ok",timestamp:<ISO8601>}` | Kubernetes liveness probe, AWS ELB/ALB health check, HAProxy `option httpchk`, Docker `HEALTHCHECK` |
| Readiness Probe | `GET /health/ready` → `200 {status:"ready",timestamp:<ISO8601>}` | Kubernetes readiness probe, ECS target group health check |
| Process Supervision | PM2 cluster mode via `ecosystem.config.js` | Standalone host, VM, systemd-wrapped, container runtime |
| Log Aggregation Sink | Winston JSON to `logs/` + stdout/stderr | ELK Stack, AWS CloudWatch Logs, Splunk, DataDog Agent, Filebeat |
| Environment Configuration | `.env` files consumed by `dotenv` | systemd `EnvironmentFile=`, K8s ConfigMap/Secret, ECS env vars |
| Signal-Based Lifecycle | SIGTERM/SIGINT → `gracefulShutdown(signal)` with 30s drain budget | Kubernetes `preStop` hook, Docker `--stop-signal`, systemd `KillSignal=` |

---

## 8.2 MINIMAL BUILD AND DISTRIBUTION REQUIREMENTS

### 8.2.1 Build Footprint: Zero Build Step

The system has **no build pipeline**. All source files (`server.js`, `src/app.js`, route modules, middleware modules, configuration modules, and the logger utility) are interpreted directly by the Node.js runtime as CommonJS modules. The following build technologies are explicitly absent from the toolchain per Section 3.6.2:

| Build Concern | Disposition | Rationale |
|---------------|-------------|-----------|
| Transpilation (TypeScript, Babel/SWC) | Not used | TypeScript explicitly out of scope per Section 1.3.2 |
| Bundling (Webpack, Rollup, esbuild, Vite, Parcel) | Not used | Backend-only application; no bundling needed |
| Minification | Not used | Server-side JavaScript does not require minification |
| Module Format Conversion | Not needed | CommonJS native to Node.js 18+ |
| Asset Pipeline | Not applicable | No static assets per Section 7.1 |

The "build artifact" is therefore the union of the source tree (`server.js`, `src/`) plus the deterministic dependency graph captured in `package-lock.json` (lockfile version 3). Both `.gitignore` exclusions `dist/` and `coverage/` confirm that no build outputs are produced.

### 8.2.2 Runtime Prerequisites

The minimal host environment required to execute the application is summarized below. All values reflect the validated runtime environment documented in Sections 3.1, 3.3, and 3.6.

| Prerequisite | Required Version | Validated Version | Installation Scope |
|--------------|------------------|-------------------|--------------------|
| Node.js Runtime | `>=18.0.0` | `v20.19.5` | Per host |
| npm Package Manager | `>=8.0.0` | `10.8.2` | Bundled with Node.js |
| PM2 Process Supervisor | `>=5.0.0` | `6.0.14` | **Global** (`npm install -g pm2`) |
| Git | Any modern | Operator-provided | Per host (source acquisition) |
| POSIX-Compatible Filesystem | — | Linux/macOS/WSL2 | Per host |
| TCP Port | Single, default `3000` | Configurable via `PORT` | Per worker (shared by cluster) |

### 8.2.3 Dependency Management Infrastructure

#### 8.2.3.1 Package Management Strategy

Dependency management is performed exclusively through **npm** with **lockfile version 3** semantics. Per Section 3.3.5, yarn and pnpm are not permitted in this project. The dependency inventory comprises:

| Category | Count | Total Transitive |
|----------|-------|------------------|
| Production Dependencies | 8 | 141 packages total |
| Development Dependencies | 1 (`nodemon`) | (included above) |
| Audit Vulnerabilities | **0** | Clean `npm audit` at validation |

#### 8.2.3.2 Lockfile Discipline

`package-lock.json` is a **strictly versioned artifact** under source control. Per Section 3.3.4, the lockfile MUST NOT be modified or deleted during development, and `npm ci` is the recommended installation command for reproducible deployments. This constraint ensures the zero-vulnerability guarantee validated at migration time.

#### 8.2.3.3 Dependency Inventory (Production)

| Package | Range Declared | Resolved Version | License |
|---------|----------------|------------------|---------|
| `express` | `^4.21.0` | `4.22.1` | MIT |
| `helmet` | `^8.0.0` | `8.1.0` | MIT |
| `cors` | `^2.8.5` | `2.8.5` | MIT |
| `compression` | `^1.7.5` | `1.8.1` | MIT |
| `morgan` | `^1.10.0` | `1.10.1` | MIT |
| `winston` | `^3.17.0` | `3.19.0` | MIT |
| `winston-daily-rotate-file` | `^5.0.0` | `5.0.0` | MIT |
| `dotenv` | `^16.4.5` | `16.6.1` | BSD-2-Clause |
| `nodemon` (dev) | `^3.1.7` | `3.1.11` | MIT |

---

## 8.3 DEPLOYMENT ENVIRONMENT

### 8.3.1 Target Environment Assessment

#### 8.3.1.1 Environment Type

| Attribute | Value | Source |
|-----------|-------|--------|
| Environment Type | **On-Premises / Bare-Metal / VM** (vendor-neutral) | Sections 1.3.2, 3.4, 3.6.7 |
| Geographic Distribution | Single-host; multi-region delegated to operator | Section 5.4.6 |
| Cloud Affinity | None; runs on any POSIX host with Node.js 18+ | Section 3.4 |
| Compliance / Regulatory | None documented; no PII processed | Section 1.3.1 |
| Multi-Tenancy | Not supported (single-process-tree model) | Section 1.3.2 |

#### 8.3.1.2 Resource Requirements

The application's resource footprint is intentionally minimal. The following sizing guidelines are derived from PM2's `max_memory_restart: '1G'` constraint and the cluster's `instances: 'max'` policy (one worker per CPU core).

| Resource | Minimum (Single-Worker Dev) | Recommended (Production) | Notes |
|----------|----------------------------|--------------------------|-------|
| CPU | 1 vCPU | 2–4 vCPU (= 2–4 cluster workers) | Bound by host cores |
| Memory | 512 MB | 2–4 GB | 1 GB per worker recycle threshold |
| Storage | 1 GB (logs + node_modules) | 20+ GB | Bound by log retention × log volume |
| Network | 1 Mbps | 100 Mbps | Driven by external load profile |
| TCP Ports | 1 (default `3000`) | 1 | `.env`-configurable |
| Filesystem | POSIX, writable `logs/` | Same | Sections 3.5.2, 3.5.3 |

#### 8.3.1.3 Compliance and Regulatory Posture

Per Section 1.3.1, the data domain is restricted to "stateless HTTP request/response only; no persistent data is processed." The system does not collect, process, or store personally identifiable information (PII), nor does it integrate with regulated data domains. No specific compliance frameworks (HIPAA, PCI-DSS, GDPR, SOC 2) are addressed by the application layer; compliance-relevant controls (TLS termination, audit log retention beyond 30 days, network segmentation) are the responsibility of the deployment substrate.

### 8.3.2 Environment Management

#### 8.3.2.1 Infrastructure as Code Approach

**Conventional IaC tooling (Terraform, CloudFormation, Pulumi, Ansible) is not used** per Section 3.6.7. However, the system applies the IaC philosophy in a minimal, file-based form:

| Configuration Artifact | Purpose | Tool / Format |
|------------------------|---------|---------------|
| `ecosystem.config.js` | PM2 cluster topology, restart policies, env blocks | PM2 ecosystem file (JavaScript) |
| `.env.example` | Environment variable template (versioned) | dotenv KEY=VALUE format |
| `.env` | Environment variable instance (git-ignored, per host) | dotenv KEY=VALUE format |
| `package.json` | Dependency declaration, npm scripts | npm manifest (JSON) |
| `package-lock.json` | Deterministic dependency graph | npm lockfile v3 (JSON) |
| `.gitignore` | Source-control exclusion rules | git pathspec |

#### 8.3.2.2 Configuration Management Strategy

Runtime configuration is managed via the **12-Factor App configuration model** as implemented by the configuration loader in `src/config/index.js`. The configuration lifecycle is:

1. **Source**: `process.env` populated by the OS or by `dotenv.config()` reading `.env`.
2. **Validation**: `src/config/index.js` validates `PORT` (integer 0–65535), `NODE_ENV` (regex `/^[a-zA-Z0-9_-]+$/`), and `LOG_LEVEL` (enum from `{error, warn, info, http, verbose, debug, silly}`). Invalid `PORT`/`NODE_ENV` throw; invalid `LOG_LEVEL` warns and defaults to `info`.
3. **Freeze**: `Object.freeze(config)` makes the resolved object immutable for the process lifetime.
4. **Distribution**: The frozen config object is consumed by `server.js`, `src/utils/logger.js`, and indirectly by `src/app.js`.

The environment variable contract is documented exhaustively in Section 3.6.5 and the `.env.example` file:

| Variable | Required | Default | Purpose |
|----------|----------|---------|---------|
| `PORT` | No | `3000` | HTTP listener bind port (0–65535) |
| `NODE_ENV` | No | `development` | Drives format selection, log activation, error masking |
| `LOG_LEVEL` | No | `info` | Minimum log severity emitted |
| `LOG_TO_FILE` | No (implicit) | not set | String `"true"` activates file logging in non-production |

#### 8.3.2.3 Environment Promotion Strategy

The system supports **three logical environments** distinguished by `NODE_ENV` and reflected in PM2 environment blocks within `ecosystem.config.js`:

| Environment | `NODE_ENV` Value | PM2 Env Block | Activation Command |
|-------------|------------------|---------------|--------------------|
| Development | `development` (default) | `env` | `pm2 start ecosystem.config.js` |
| Staging | `staging` | `env_staging` | `pm2 start ecosystem.config.js --env staging` |
| Production | `production` | `env_production` | `pm2 start ecosystem.config.js --env production` |

The behavioral deltas across environments are summarized below:

| Concern | Development | Staging / Production |
|---------|-------------|----------------------|
| Log Format | Colorized printf | JSON (newline-delimited) |
| Default Log Level | `debug` | `info` |
| File Logging | Off (unless `LOG_TO_FILE=true`) | On |
| Morgan Format | `dev` (concise) | `combined` (Apache) |
| Error Response Verbosity | Full (stack, code, details) | Masked 5xx |
| PM2 Cluster | Optional | Recommended (`instances: 'max'`) |

The promotion flow diagram (rendered in Section 8.9.3) visualizes the transition between these three logical environments.

#### 8.3.2.4 Backup and Disaster Recovery

DR responsibility is **bifurcated** between the application and the deployment substrate, per Section 5.4.6:

| Failure Mode | Recovery Mechanism | Responsible Layer |
|--------------|--------------------|--------------------|
| Worker crash | PM2 `autorestart: true` + `restart_delay: 4000ms` | Application (PM2 supervisor) |
| Restart-loop pathology | `max_restarts: 10` within `min_uptime: '10s'` | Application (PM2 supervisor) |
| Memory leak | `max_memory_restart: '1G'` triggers worker recycle | Application (PM2 supervisor) |
| Uncaught exception | `gracefulShutdown` + PM2 spawn of fresh worker | Application + PM2 |
| Whole-host failure | External infrastructure failover | **Deployment substrate** (out of scope) |
| Disk full (`logs/`) | Operator alerting + Winston rotation | **Operator + Winston rotation** |
| Configuration loss | Re-deploy from source control | Operator (`git` + `.env` provisioning) |

**Backup posture:** Because the application is stateless and holds no authoritative data, no application-level backup is required. Per Section 5.4.6, "there is **no backup or restore procedure** at the application layer because there is no application state to back up." The log files in `logs/` are diagnostic artifacts, not authoritative state, and their loss does not impact correctness.

---

## 8.4 CLOUD SERVICES

**Not Applicable.** Cloud platform services are explicitly excluded per Sections 1.3.2 and 3.6.7. The system targets a vendor-neutral deployment posture and may be hosted on any host (bare metal, virtual machine, or container runtime managed by the operator) that satisfies the runtime prerequisites in Section 8.2.2.

The deliberate exclusion of cloud-vendor SDKs (AWS, GCP, Azure) reinforces this neutrality: no `aws-sdk`, no `@google-cloud/*`, and no `@azure/*` packages are dependencies (verified against the eight-package production manifest in Section 3.3.2). Should the operator choose to host the application on a cloud platform, the standardized integration contracts documented in Section 8.1.3 ensure portability without code changes.

---

## 8.5 CONTAINERIZATION

**Not Applicable.** Container packaging and OCI image build pipelines are explicitly excluded per Sections 1.3.2 and 3.6.7. The repository contains no `Dockerfile`, no `docker-compose.yml`, no `.dockerignore`, no `Containerfile`, and no Buildpacks configuration.

**Container Compatibility (Future Path).** Should an operator wish to containerize the application, the application code imposes no obstacles: it has a single entry point (`server.js`), reads configuration exclusively from environment variables, writes logs to stdout/stderr plus a single mount point (`logs/`), responds to SIGTERM with a 30-second graceful drain, and exposes a single TCP port. These properties align with the 12-Factor App contract and would translate directly into a Dockerfile if required, but **no such artifact is provided or maintained by this specification**.

---

## 8.6 ORCHESTRATION

### 8.6.1 Orchestration Applicability

| Orchestration Concern | Applicability | Justification |
|-----------------------|---------------|---------------|
| Multi-host cluster orchestration (Kubernetes, Nomad, Swarm) | **Not Applicable** | Single-host scope per Section 5.4.6; multi-host delegated to deployment platform |
| Service mesh (Istio, Linkerd, Consul Connect) | **Not Applicable** | Single-tier application; no service-to-service traffic per Section 5.1.4 |
| Single-host process orchestration (PM2 cluster mode) | **Applicable** | Core deployment mechanism per Sections 3.6.4, 6.1.3, 6.1.4.2 |
| Service discovery | **Not Applicable** | No outbound service calls; health probes substitute per Section 6.1.3.3 |
| Application-level Load Balancing | **Not Applicable** | OS-level round-robin via PM2 cluster mode; external L4/L7 balancer is operator concern |

### 8.6.2 PM2 Process Supervisor

PM2 serves as the **sole orchestration layer** within the deployment scope of this system. Per Section 6.1.3, PM2 acts as the host-global supervisor that forks workers, monitors their health, restarts them on failure, and routes inbound TCP connections across them via the OS-level shared listen socket provided by the Node.js `cluster` module. It provides:

- Cluster mode with Node.js native `cluster` module
- One worker per CPU core (`instances: 'max'`)
- Automatic worker restart on crash
- Memory-bounded worker recycling
- Restart-loop protection (`max_restarts: 10` / `min_uptime: '10s'`)
- Signal-based graceful shutdown delegation
- Per-worker log aggregation (`merge_logs: true`)
- Live monitoring CLI (`pm2 monit`, `pm2 list`, `pm2 logs`)

PM2 is installed **globally** on the host (`npm install -g pm2`) and is **not declared** as a project dependency in `package.json` per Section 3.6.4.1. This separation aligns with PM2's role as host-level operational infrastructure rather than application code.

### 8.6.3 Cluster Architecture

The PM2 cluster topology is defined declaratively in `ecosystem.config.js`. The complete configuration surface, verified against Section 3.6.4.2 and Section 6.1.4.2, is enumerated below:

| Configuration Key | Value | Operational Semantics |
|-------------------|-------|------------------------|
| `name` | `'hello-world'` | Logical app identifier in `pm2 list` |
| `script` | `'server.js'` | Worker entry point |
| `exec_mode` | `'cluster'` | Activates Node.js `cluster` module |
| `instances` | `'max'` | One worker per CPU core |
| `autorestart` | `true` | Automatic respawn on non-zero exit |
| `watch` | `false` | No file-watching in production |
| `ignore_watch` | `['node_modules', 'logs', '.git', '*.log']` | Defensive list if `watch` were enabled |
| `max_memory_restart` | `'1G'` | Worker recycled if RSS exceeds 1 GB |
| `min_uptime` | `'10s'` | Stable-worker classification threshold |
| `max_restarts` | `10` | Restart-loop circuit breaker |
| `restart_delay` | `4000` ms | Backoff between restart attempts |
| `kill_timeout` | `5000` ms | Grace period before SIGKILL after SIGTERM |
| `listen_timeout` | `8000` ms | Max time to bind listening socket |
| `merge_logs` | `true` | All workers append to shared log files |
| `log_date_format` | `'YYYY-MM-DD HH:mm:ss Z'` | Standard ISO-like timestamp |
| `out_file` | `'logs/out.log'` | Aggregated stdout |
| `error_file` | `'logs/error.log'` | Aggregated stderr |
| `log_file` | `'logs/combined.log'` | Merged stdout+stderr |
| `instance_var` | `'NODE_APP_INSTANCE'` | Env var exposing unique worker ID |
| `source_map_support` | `true` | Resolves stack traces against source maps |

### 8.6.4 Service Deployment Strategy

The system supports the deployment patterns enumerated below. Zero-downtime deployment via `pm2 reload` is supported by PM2 cluster mode and is the **recommended workflow** once Task #1 (Production Environment Configuration) and Task #2 (PM2 Global Installation) are complete per Section 2.4.6.

| Deployment Pattern | PM2 Command | Downtime Profile |
|--------------------|-------------|------------------|
| Cold start | `pm2 start ecosystem.config.js --env production` | Full startup duration |
| Hard restart | `pm2 restart hello-world` | Brief (all workers down then up) |
| Rolling reload (zero downtime) | `pm2 reload hello-world` | None (workers replaced one-by-one) |
| Graceful stop | `pm2 stop hello-world` | Drain only |
| Process kill | `pm2 delete hello-world` | Drain only; removed from registry |

The complete deployment workflow diagram is rendered in Section 8.9.2.

### 8.6.5 Auto-Scaling Configuration

PM2 provides **fixed-size cluster scaling** rather than autoscaling. The number of workers is fixed at process boot by `instances: 'max'`, which evaluates to `os.cpus().length` once at PM2 start. The scaling characteristics are:

| Scaling Dimension | Mechanism | Bound |
|-------------------|-----------|-------|
| Workers per host | `instances: 'max'` | `os.cpus().length` (fixed at start) |
| Memory per worker | `max_memory_restart: '1G'` | Recycle threshold, not hard ceiling |
| Concurrent requests per worker | Node.js event loop | Bounded by event-loop saturation |
| Hosts (horizontal) | **Not orchestrated** | Operator responsibility |

PM2 supports **manual resizing** via `pm2 scale hello-world <N>`, but this is an operator action, not an automated policy. **No CPU-based autoscaling, no time-based autoscaling, and no request-rate-based autoscaling** are configured. This aligns with Section 6.1.4.1's documentation that "horizontal pod autoscaling, metric-based scaling, and queue-depth scaling all require an orchestrator like Kubernetes which Section 3.6.7 places explicitly out of scope."

### 8.6.6 Resource Allocation Policies

| Policy | Setting | Effect |
|--------|---------|--------|
| Per-worker memory ceiling | `max_memory_restart: '1G'` | Worker recycled when RSS exceeds 1 GB |
| Per-worker restart budget | `max_restarts: 10` in `min_uptime: '10s'` | Halts pathological loops |
| Per-worker startup grace | `listen_timeout: 8000` ms | Worker killed if cannot bind in 8s |
| Per-worker shutdown grace | `kill_timeout: 5000` ms | SIGKILL after 5s of unresponded SIGTERM |
| Application shutdown budget | `SHUTDOWN_TIMEOUT = 30000` ms | App's own drain budget (`server.js`) |
| Restart backoff | `restart_delay: 4000` ms | Prevents respawn thrashing |

**Note on the `kill_timeout` (5s) vs. `SHUTDOWN_TIMEOUT` (30s) asymmetry.** Per Section 3.6.4.3, this coordination "ensures the application has sufficient time to drain in-flight requests before PM2 force-terminates a worker." Per Section 5.4.5, under normal operation the application drains in well under 5 seconds; PM2's SIGKILL is the safety net for workers that have hung beyond their own timeout budget.

---

## 8.7 CI/CD PIPELINE

### 8.7.1 CI/CD Applicability

| CI/CD Concern | Applicability | Source |
|---------------|---------------|--------|
| Managed CI Platforms (GitHub Actions, Jenkins, CircleCI, etc.) | **Not Applicable** | Section 3.6.7 |
| Automated Test Execution in Pipeline | **Not Applicable** | Section 1.3.2 (test infrastructure out of scope) |
| Automated Container Image Build | **Not Applicable** | Sections 3.6.7, 8.5 |
| Automated Cloud Deployment (CodeDeploy, Spinnaker, Argo CD) | **Not Applicable** | Section 3.6.7 |
| Manual Deployment Workflow | **Documented Here** | Section 3.6.3 (npm scripts) |

> Per Section 3.6.4.2, the `ecosystem.config.js` file contains a **commented-out `deploy` scaffold** targeting hypothetical `production-server.example.com` and `staging-server.example.com` hosts. **This scaffold is inactive**; it is preserved as a forward-compatible template for future PM2 deploy integration but is explicitly not part of the current operational contract.

### 8.7.2 Manual Build Pipeline (As-Implemented)

#### 8.7.2.1 Source Control Triggers

| Phase | Trigger | Actor | Action |
|-------|---------|-------|--------|
| Source acquisition | Manual | Operator | `git clone <repo>` or `git pull origin <branch>` |
| Branch/tag selection | Manual | Operator | `git checkout <ref>` |
| Dependency install | Manual | Operator | `npm ci` (preferred for lockfile integrity) |

#### 8.7.2.2 Build Environment Requirements

The "build" phase is the dependency installation phase. Requirements:

| Requirement | Specification | Validation Command |
|-------------|---------------|--------------------|
| Node.js | `>=18.0.0` | `node --version` |
| npm | `>=8.0.0` | `npm --version` |
| Network access | npm registry (`https://registry.npmjs.org`) | `npm ping` |
| Disk space | ~150 MB for `node_modules` | `du -sh node_modules` |

#### 8.7.2.3 Artifact Generation and Storage

| Artifact | Generated By | Storage | Persistence |
|----------|--------------|---------|-------------|
| `node_modules/` | `npm ci` | Local filesystem | Per-host (excluded from git) |
| `package-lock.json` | Initial `npm install` (versioned) | Source control | Versioned (must not be modified) |
| Source tree (`server.js`, `src/`) | Git checkout | Local filesystem | Source control |

#### 8.7.2.4 Quality Gates

In the absence of automated testing per Section 1.3.2, quality gates are manual operator checks:

| Gate | Method | Pass Criterion |
|------|--------|----------------|
| Dependency vulnerabilities | `npm audit` | `0 vulnerabilities` per Section 3.3.1 |
| Syntax validation | `node -c server.js` | Exit code 0 |
| Bootstrap smoke test | `npm start` + curl `GET /health` | HTTP 200 within 10 seconds |
| Cluster smoke test | `pm2 start ecosystem.config.js` + `pm2 list` | All workers `online` |
| Log emission check | `pm2 logs hello-world --lines 50` | No `error` level entries |

### 8.7.3 Manual Deployment Pipeline

#### 8.7.3.1 Deployment Strategy

| Strategy | Applicability | Mechanism |
|----------|---------------|-----------|
| Blue-Green | Not implemented | Would require two parallel host pools + traffic switch (operator concern) |
| Canary | Not implemented | Would require traffic-shaping load balancer (operator concern) |
| Rolling (zero-downtime) | **Supported via `pm2 reload`** | PM2 cluster mode replaces workers one-by-one |
| Hard Restart | **Default current operation** | `pm2 restart hello-world` |

#### 8.7.3.2 Environment Promotion Workflow

The promotion process is **manual** and operator-driven:

| Step | Command | Source |
|------|---------|--------|
| 1. Pull latest source | `git pull origin <branch>` | Operator |
| 2. Install dependencies | `npm ci` | Operator |
| 3. Validate `.env` | Manual inspection vs. `.env.example` | Operator |
| 4. Stop previous instance | `pm2 stop hello-world` (skip on first deploy) | Operator |
| 5. Start with environment | `pm2 start ecosystem.config.js --env production` | Operator |
| 6. Validate startup | `pm2 list`, `pm2 logs hello-world --lines 50` | Operator |
| 7. Smoke test | `curl http://localhost:3000/health` | Operator |
| 8. Save PM2 state | `pm2 save` | Operator |

#### 8.7.3.3 Rollback Procedures

| Rollback Scenario | Procedure | Recovery Time |
|-------------------|-----------|---------------|
| Bad code revision | `git checkout <prev-sha>` + `npm ci` + `pm2 reload hello-world` | < 2 minutes |
| Bad configuration | Restore previous `.env` + `pm2 restart hello-world` | < 1 minute |
| Bad dependency upgrade | `git checkout package-lock.json` + `npm ci` + `pm2 reload` | < 2 minutes |
| Cluster instability | `pm2 stop hello-world` then `pm2 start ecosystem.config.js --env <prev>` | < 1 minute |

#### 8.7.3.4 Post-Deployment Validation

| Validation Step | Tool | Expected Outcome |
|-----------------|------|------------------|
| Worker count check | `pm2 list` | Workers `online`, count = CPU cores |
| Memory usage check | `pm2 list` or `pm2 monit` | RSS < 1 GB per worker |
| Liveness probe | `curl http://localhost:3000/health` | `200 {status:"ok",timestamp:"..."}` |
| Readiness probe | `curl http://localhost:3000/health/ready` | `200 {status:"ready",timestamp:"..."}` |
| Hello endpoint | `curl http://localhost:3000/` | `200 "Hello, World!\n"` |
| Log emission | `pm2 logs hello-world --lines 100` | No new error-level entries |
| Security headers | `curl -I http://localhost:3000/` | Helmet headers present (CSP, HSTS, X-Frame-Options) |

#### 8.7.3.5 Release Management Process

No formal release versioning is implemented beyond the `version` field in `package.json` (currently `1.0.0`). Release coordination is **operator-driven** and **out of scope** for this specification. Future formalization could incorporate semantic versioning, changelogs, and signed git tags but is not required by the current architecture.

---

## 8.8 INFRASTRUCTURE MONITORING

### 8.8.1 Three-Signal Monitoring Approach

Per Section 6.5.2, the application implements a deliberate **three-signal observability model** rather than adopting a canonical APM framework. The three signals are:

| Signal | Producer | Consumer |
|--------|----------|----------|
| Structured Application Logs | Winston (JSON in prod, colorized in dev) | Filesystem (`logs/`) + future aggregator |
| HTTP Health Probes | `GET /health`, `GET /health/ready` | Load balancers, orchestrators, monitoring agents |
| Process / Cluster Metrics | PM2 (`pm2 monit`, `pm2 list`, `pm2 logs`) | Operator CLI; future PM2 Plus / Keymetrics |

### 8.8.2 Resource Monitoring Approach

| Resource | Monitoring Source | Inspection Command |
|----------|-------------------|--------------------|
| Per-worker CPU usage | PM2 | `pm2 monit` |
| Per-worker memory (RSS) | PM2 | `pm2 list` or `pm2 monit` |
| Per-worker restart count | PM2 | `pm2 list` |
| Per-worker uptime | PM2 | `pm2 list` |
| Process status (online/stopped/errored) | PM2 | `pm2 list` |
| Application log volume | Filesystem | `du -sh logs/` |
| Disk free space | OS | `df -h /path/to/logs` |

### 8.8.3 Performance Metrics Collection

Performance metrics are **not collected** as numeric time-series within the application. Per Section 5.4.1, "APM agents, distributed tracing libraries, and metric exporters" are explicitly omitted on the design assumption that observability vendors will be integrated downstream via log ingestion. The system relies on:

| Metric Type | Source | Format |
|-------------|--------|--------|
| HTTP request count, response time, status code | Morgan via Winston `http` level | Log lines (parseable by aggregator) |
| Process resource usage | PM2 in-memory state | CLI output |
| Application errors | Winston `error` level | Structured JSON log entries |

Per Section 6.5.1.2, the absence of an embedded Prometheus exporter, OpenTelemetry SDK, or StatsD client is **deliberate** and aligns with the vendor-agnostic posture. Future integration points for these vendors are documented in Section 6.5.8.

### 8.8.4 Log Storage Infrastructure (The System's Sole Persistence Tier)

#### 8.8.4.1 Log File Inventory

Per Sections 3.5.2 and 3.5.3, the `logs/` directory under `process.cwd()` is the **only persistent storage** in the system. The complete log file inventory is:

| Log File Pattern | Producer | Rotation / Retention |
|------------------|----------|----------------------|
| `logs/combined-YYYY-MM-DD.log` | Winston `winston-daily-rotate-file` | Daily or 20 MB; 14 days; gzipped |
| `logs/error-YYYY-MM-DD.log` | Winston `winston-daily-rotate-file` (level `error`) | Daily or 20 MB; 30 days; gzipped |
| `logs/combined.log` | PM2 (`log_file`, `merge_logs: true`) | Operator-managed |
| `logs/error.log` | PM2 (`error_file`) | Operator-managed |
| `logs/out.log` | PM2 (`out_file`) | Operator-managed |
| `logs/.gitkeep` | Source control | Persistent (preserves directory structure) |

#### 8.8.4.2 Log Directory Lifecycle

| Lifecycle Step | Mechanism |
|----------------|-----------|
| Directory creation | `src/utils/logger.js` resolves `path.join(process.cwd(), 'logs')` and creates if missing |
| Source-control preservation | `.gitignore` rule: `logs/*` with `!logs/.gitkeep` exception |
| Daily rotation | `winston-daily-rotate-file` with `datePattern: 'YYYY-MM-DD'` |
| Size-based rotation | `maxSize: '20m'` per file |
| Compression | `zippedArchive: true` (gzip on rotation) |
| Retention enforcement | `maxFiles: '14d'` (combined) / `maxFiles: '30d'` (error) |

Per Section 5.4.2.1, "rotation events are themselves logged at the `info` level, allowing operators to observe the rotation cadence in the combined log stream."

### 8.8.5 Health Probe Endpoints

| Endpoint | Method | Response | Latency Target |
|----------|--------|----------|----------------|
| `/health` | GET | `200 application/json` with `{status:"ok",timestamp:<ISO8601>}` | Sub-millisecond |
| `/health/ready` | GET | `200 application/json` with `{status:"ready",timestamp:<ISO8601>}` | Sub-millisecond |

Per Section 6.5.4.2, both endpoints are **synchronous, side-effect-free, and perform no dependency checks** (consistent with the no-database, no-cache architecture per Section 3.5). They are designed to support high-frequency probing (sub-second polling intervals) from external monitoring infrastructure and are compatible without modification with Kubernetes (`livenessProbe.httpGet.path`, `readinessProbe.httpGet.path`), AWS ECS/ALB target groups, Docker `HEALTHCHECK`, and HAProxy `option httpchk` per Section 6.5.4.3.

### 8.8.6 Cost Monitoring and Optimization

Because the system does not consume cloud-provider services or paid SaaS dependencies, the operational cost surface is bounded by:

| Cost Driver | Magnitude | Optimization Lever |
|-------------|-----------|---------------------|
| Software licensing | **$0** | All dependencies MIT or BSD-2-Clause (Section 3.3.1) |
| Host compute | Operator-determined | Right-sizing per Section 8.3.1.2 |
| Network egress | Operator-determined | CDN/cache front-end (operator choice) |
| Log storage | Bounded by retention × volume | Adjust `maxFiles` / `maxSize` in `src/config/logger.config.js` |
| Personnel time (manual deployment) | Operator-determined | Future automation per Section 2.4.6 |

### 8.8.7 Security Monitoring

Per Section 5.4.3, security monitoring is implemented entirely through structured logging:

| Security Event | Detection Mechanism | Log Destination |
|----------------|---------------------|-----------------|
| 4xx/5xx responses | Morgan request logs (`http` level) | `combined-YYYY-MM-DD.log` |
| Uncaught exceptions | `process.on('uncaughtException')` → `logger.error` | `error-YYYY-MM-DD.log` |
| Unhandled rejections | `process.on('unhandledRejection')` → `logger.error` | `error-YYYY-MM-DD.log` |
| Listener bind failures (EACCES, EADDRINUSE) | `server.on('error')` → `logger.error` + `process.exit(1)` | `error-YYYY-MM-DD.log` |
| Worker restart events | PM2 supervisor | `combined.log`, `out.log`, `error.log` |
| Failed health probes | Operator's external monitoring (not application-side) | Operator's monitoring stack |

### 8.8.8 Compliance Auditing

No specific compliance frameworks are addressed by the application (Section 8.3.1.3). The audit log surface — 30-day error log retention with gzipped rotation — is sized to support post-incident forensic review but is not certified for any regulatory framework. Per Section 6.5.7.5, "post-incident improvement tracking is intentionally lightweight: the recommended pattern is a code change, configuration change, or runbook update committed to the same repository, with the incident log entry (or its `error-DATE.log` reference) cited in the commit message."

---

## 8.9 INFRASTRUCTURE ARCHITECTURE DIAGRAMS

### 8.9.1 Infrastructure Architecture Diagram

```mermaid
flowchart TB
    subgraph External["External Substrate (Operator-Owned, Out of Scope)"]
        LB[Load Balancer / Reverse Proxy<br/>Optional: Nginx, HAProxy, AWS ALB]
        OBS[Observability Stack<br/>Optional: ELK, CloudWatch, DataDog]
        ORCH[Orchestrator<br/>Optional: Kubernetes, ECS, systemd]
    end

    subgraph Host["Application Host (Single Node)"]
        subgraph PM2Layer["PM2 Process Supervisor (Global Install)"]
            PM2[PM2 Daemon<br/>ecosystem.config.js<br/>cluster mode]
            W1[Worker 1<br/>server.js]
            W2[Worker 2<br/>server.js]
            W3[Worker N<br/>server.js]
        end

        subgraph Runtime["Node.js Runtime >= 18.0.0"]
            APP[Express Application<br/>src/app.js + middleware + routes]
        end

        subgraph Storage["Local Filesystem - logs/ directory"]
            COMB[combined-YYYY-MM-DD.log<br/>14d retention, gzipped]
            ERRL[error-YYYY-MM-DD.log<br/>30d retention, gzipped]
            PML[PM2 logs:<br/>combined.log, out.log, error.log]
        end

        ENV[.env file<br/>PORT, NODE_ENV, LOG_LEVEL]
    end

    LB -.HTTP traffic.-> PM2
    PM2 -->|spawns + supervises| W1
    PM2 -->|spawns + supervises| W2
    PM2 -->|spawns + supervises| W3
    W1 --> APP
    W2 --> APP
    W3 --> APP
    APP -->|Winston rotated| COMB
    APP -->|Winston rotated| ERRL
    PM2 -->|merged stdout/stderr| PML
    APP -.reads at boot.-> ENV
    COMB -.optional pull/push.-> OBS
    ERRL -.optional pull/push.-> OBS
    ORCH -.optional alternative to PM2.-> APP

    style External fill:#f0f0f0,stroke-dasharray: 5 5
    style Host fill:#e1f5fe
    style PM2Layer fill:#fff9c4
    style Runtime fill:#c8e6c9
    style Storage fill:#ffe0b2
```

### 8.9.2 Deployment Workflow Diagram

```mermaid
flowchart LR
    Start([Operator<br/>initiates deploy]) --> Pull[git pull origin main]
    Pull --> Install[npm ci<br/>installs from lockfile]
    Install --> Audit{npm audit<br/>0 vulns?}
    Audit -->|No| Halt[Halt: investigate]
    Audit -->|Yes| EnvCheck{.env present<br/>and valid?}
    EnvCheck -->|No| ProvEnv[Provision .env<br/>from .env.example]
    ProvEnv --> EnvCheck
    EnvCheck -->|Yes| Stop[pm2 stop hello-world<br/>or skip if first deploy]
    Stop --> StartCmd[pm2 start ecosystem.config.js<br/>--env production]
    StartCmd --> ListCmd[pm2 list<br/>verify workers online]
    ListCmd --> Health[curl /health<br/>curl /health/ready]
    Health -->|200 OK| Smoke[curl /<br/>verify Hello, World]
    Health -->|Non-200| Rollback[git checkout previous SHA<br/>npm ci<br/>pm2 reload]
    Smoke -->|200 OK| Logs[pm2 logs<br/>scan for errors]
    Logs -->|Clean| SaveCmd[pm2 save<br/>persist process list]
    SaveCmd --> Done([Deployment complete])
    Rollback --> Stop
```

### 8.9.3 Environment Promotion Flow Diagram

```mermaid
flowchart LR
    subgraph Dev["Development Environment"]
        DC[NODE_ENV=development<br/>nodemon for hot reload<br/>colorized console logs<br/>verbose errors]
    end

    subgraph Staging["Staging Environment"]
        SC[NODE_ENV=staging<br/>pm2 cluster mode<br/>JSON file logs<br/>masked 5xx errors]
    end

    subgraph Production["Production Environment"]
        PC[NODE_ENV=production<br/>pm2 cluster mode max<br/>JSON file logs<br/>masked 5xx errors]
    end

    Dev -->|git push + manual deploy<br/>pm2 start --env staging| Staging
    Staging -->|smoke tests pass<br/>manual deploy<br/>pm2 start --env production| Production
    Production -.rollback path.-> Staging

    style Dev fill:#bbdefb
    style Staging fill:#fff9c4
    style Production fill:#c8e6c9
```

### 8.9.4 Network Architecture Diagram

```mermaid
flowchart LR
    Client[HTTP Client] -->|TCP port 3000<br/>or operator-chosen| OS[OS Network Stack]
    OS -->|round-robin| W1[Worker 1<br/>Node.js cluster]
    OS -->|round-robin| W2[Worker 2<br/>Node.js cluster]
    OS -->|round-robin| WN[Worker N<br/>Node.js cluster]
    W1 -.Winston JSON.-> FS[(Local Filesystem<br/>logs/ directory)]
    W2 -.Winston JSON.-> FS
    WN -.Winston JSON.-> FS
    W1 -.stdout/stderr.-> PM2D[PM2 Daemon<br/>log aggregation]
    W2 -.stdout/stderr.-> PM2D
    WN -.stdout/stderr.-> PM2D
    PM2D --> FS

    OUT[No Outbound HTTP<br/>No DB connections<br/>No message queues<br/>No service mesh] -.- W1

    style OUT fill:#ffcdd2,stroke-dasharray: 5 5
    style FS fill:#ffe0b2
```

---

## 8.10 OUTSTANDING INFRASTRUCTURE TASKS

The following infrastructure-adjacent work items remain outstanding per Section 2.4.6 of this specification (6.0 hours total). They are reproduced here as the canonical infrastructure backlog:

| ID | Task | Priority | Estimate |
|----|------|----------|----------|
| 1 | Production Environment Configuration | High | 1.0 h |
| 2 | PM2 Global Installation | High | 0.5 h |
| 3 | CORS Configuration Review (replace wildcard) | Medium | 0.5 h |
| 4 | Log Aggregation Setup (CloudWatch / ELK) | Medium | 1.5 h |
| 5 | Load Testing | Medium | 1.5 h |
| 6 | Security Audit | Low | 1.0 h |

Tasks 1 and 2 are blocking for production deployment; Tasks 3–6 are non-blocking quality enhancements per Section 2.4.5.

---

## 8.11 INFRASTRUCTURE COST ESTIMATES

Because the system avoids all paid SaaS and cloud-managed services, the recurring cost surface is dominated by host compute and operator time. The cost model below assumes a single host running the application cluster.

| Cost Component | Estimate (Monthly, USD) | Notes |
|----------------|-------------------------|-------|
| Software licensing | **$0** | All dependencies MIT or BSD-2-Clause (Section 3.3) |
| Single VM (2 vCPU, 4 GB RAM, 40 GB disk; t3.medium / e2-medium / B2s class) | ~$30–$50 | Operator-chosen substrate |
| Network egress (low-volume `Hello, World` workload) | < $5 | Operator-chosen substrate |
| Log storage on local disk | $0 (included with VM) | Bounded by 30-day error retention × 20 MB cap |
| External monitoring / log aggregation | Operator-chosen | $0 if self-hosted (ELK on same host); SaaS pricing varies |
| Manual deployment effort | Operator time | Bounded by 6.0 h of outstanding work per Section 2.4.6 |

The cost surface is **deliberately minimized** by the architectural choices documented in Sections 3.4 and 3.6.7. No assumed monetary SLAs are implied; the figures above are illustrative ranges based on commodity VM pricing as of the publication date.

---

## 8.12 EXTERNAL DEPENDENCY MAP

| Dependency Class | Specific Items | Direction |
|------------------|----------------|-----------|
| npm Registry | `https://registry.npmjs.org` (install-time only) | Outbound (install phase) |
| Node.js Runtime | Host-provided binary | Local |
| PM2 Runtime | Host-provided binary (global install) | Local |
| OS Kernel | POSIX signals (SIGTERM, SIGINT) | Inbound |
| OS Filesystem | `logs/` directory (read/write) | Outbound (write) |
| OS Network Stack | TCP listening socket on `PORT` | Inbound |
| Environment Variable Store | `process.env` (populated by OS or dotenv) | Inbound |
| **All other external services** | **None** | — |

This dependency map confirms the system's vendor-neutral posture: there are no runtime dependencies on cloud SDKs, message brokers, databases, caches, identity providers, or APM agents per Section 3.4.

---

## 8.13 MAINTENANCE PROCEDURES

| Procedure | Frequency | Command / Action |
|-----------|-----------|------------------|
| Worker health check | Continuous (operator monitoring) | `pm2 list`, `pm2 monit` |
| Log rotation | Automatic | `winston-daily-rotate-file` |
| Log retention enforcement | Automatic | `maxFiles: '14d'` / `'30d'` |
| Disk space check | Operator-defined | `df -h`, `du -sh logs/` |
| Dependency upgrade | As-needed | `npm outdated` + `npm update` + `npm audit` + commit lockfile |
| PM2 process list save | After every successful deploy | `pm2 save` |
| PM2 self-update | Operator-defined | `pm2 update` |
| Node.js minor version upgrade | Operator-defined | OS package manager + smoke test |
| Configuration drift check | Pre-deploy | Compare deployed `.env` against `.env.example` |

---

## 8.14 References

### 8.14.1 Repository Files Examined

- `/package.json` — Project manifest (name `hello_world`, version `1.0.0`, main `server.js`, seven npm scripts, `engines.node: '>=18.0.0'`, eight production dependencies plus one dev dependency, MIT license).
- `/package-lock.json` — Lockfile version 3; deterministic dependency graph for 141 packages.
- `/server.js` — Bootstrap orchestrator; SIGTERM/SIGINT/uncaughtException/unhandledRejection handlers; `SHUTDOWN_TIMEOUT = 30000ms`; EACCES/EADDRINUSE listener error handling.
- `/ecosystem.config.js` — Complete PM2 cluster mode declaration; three env blocks (`env`, `env_staging`, `env_production`); commented-out (inactive) deploy scaffold.
- `/.env.example` — Documents `PORT=3000`, `NODE_ENV=development`, `LOG_LEVEL=info` template.
- `/.gitignore` — Excludes `node_modules/`, `.env`, `.env.local`, `.env.*.local`, `*.log`, `logs/*` with `!logs/.gitkeep` exception, `dist/`, `coverage/`, OS files, IDE files.
- `/README.md` — Operator-facing setup, scripts table, env config, API endpoints, deployment instructions.
- `/src/app.js` — Application Factory pattern; ordered 8-stage middleware pipeline; exports `app` instance.
- `/src/config/index.js` — Environment loading + validation + freeze; throws on invalid `PORT`/`NODE_ENV`; warns on invalid `LOG_LEVEL`.
- `/src/config/logger.config.js` — Static Winston configuration: custom levels, color map, rotation policy (20 MB cap, 14d/30d retention, gzipped), format strings.
- `/src/utils/logger.js` — Winston singleton; console transport + dual file transports (combined 14d, error 30d); `exitOnError: false`; Morgan stream adapter.
- `/src/middleware/` — `errorHandler.js`, `requestLogger.js`, `index.js` (barrel export).
- `/src/routes/` — `index.js` (aggregator), `api.routes.js` (GET /), `health.routes.js` (probes).
- `/logs/.gitkeep` — Placeholder preserving the `logs/` directory in source control per the `.gitignore` exception.

### 8.14.2 Folders Explored

- `/` (root, depth 0) — Repository structure: `server.js`, `ecosystem.config.js`, `package.json`, `package-lock.json`, `.env.example`, `.gitignore`, `README.md`, plus `src/`, `logs/`, `blitzy/` directories.
- `/src/` (depth 1) — Application source root: `app.js`, `config/`, `middleware/`, `routes/`, `utils/`.
- `/src/config/` (depth 2) — `index.js` (env loader), `logger.config.js` (Winston constants).
- `/src/utils/` (depth 2) — `logger.js` (Winston singleton).
- `/src/middleware/` (depth 2) — Error handler, request logger, barrel index.
- `/src/routes/` (depth 2) — Route aggregator, API routes, health routes.
- `/logs/` (depth 1) — Contains only `.gitkeep`; runtime log files populated by Winston and PM2.

### 8.14.3 Technical Specification Cross-References

| Topic | Authoritative Section |
|-------|----------------------|
| Scope boundary / out-of-scope categories | 1.3.2 |
| Implementation boundaries / single-host footprint | 1.3.1 |
| Feature catalog (F-001 through F-018) | 2.1 |
| Implementation considerations / outstanding work (6.0 h) | 2.4 |
| Programming language constraints (Node.js CommonJS) | 3.1 |
| Framework and library versions | 3.2 |
| Open-source dependency inventory (141 pkgs, 0 vulns, lockfile v3) | 3.3 |
| Excluded third-party services | 3.4 |
| Database / storage applicability (log-only persistence) | 3.5 |
| Development and deployment tools / excluded technologies | 3.6, 3.6.7 |
| PM2 cluster configuration and shutdown coordination | 3.6.4 |
| Environment variable contract | 3.6.5 |
| System workflows (bootstrap, request pipeline, shutdown) | 4.1 |
| Error handling and process recovery | 4.3 |
| High-level architecture (layered monolith) | 5.1 |
| Component details (Bootstrap, Application, Middleware, Support tiers) | 5.2 |
| Technical decisions / ADRs (ADR-001 through ADR-010) | 5.3 |
| Cross-cutting concerns (observability, error handling, DR) | 5.4 |
| Performance SLAs and disaster recovery | 5.4.5, 5.4.6 |
| Core services architecture (PM2 cluster topology, worker equivalence) | 6.1 |
| Worker topology diagram | 6.1.3.1 |
| Cluster scaling configuration | 6.1.4 |
| Resilience patterns | 6.1.5 |
| Security architecture (defense-in-depth, no AuthN/AuthZ) | 6.4 |
| Monitoring and observability (three-signal model) | 6.5 |
| Logging infrastructure (Winston, Morgan, rotation policy) | 6.5.3 |
| Health probe architecture and compatibility matrix | 6.5.4 |
| PM2 process supervision metrics | 6.5.5 |
| Future observability integration points | 6.5.8 |
| Testing strategy (no automated tests; manual validation) | 6.6 |
| UI applicability (none required) | 7.1 |

# 9. Appendices

This appendices section consolidates supplementary technical material, terminology definitions, and acronym expansions that support the preceding sections of this Technical Specification. The content here is reference-oriented rather than narrative — operators, developers, auditors, and architects should consult these appendices when interpreting specific constants, ADR identifiers, dependency version pins, or vocabulary used elsewhere in the document. All material is grounded in the observed repository state (`/package.json`, `/server.js`, `/ecosystem.config.js`, `/.env.example`, `/.gitignore`, and the `src/` source tree) and the authoritative content of `blitzy/documentation/Technical Specifications.md` and `blitzy/documentation/Project Guide.md`.

## 9.1 ADDITIONAL TECHNICAL INFORMATION

This subsection captures concrete technical facts referenced — but not exhaustively enumerated — in earlier sections. The material is organized around dependency versions, operational constants, configuration policies, architectural decisions, compliance disposition, and forward-looking extension points.

### 9.1.1 Resolved Dependency Version Matrix

The Technical Specification distinguishes between *declared* SemVer ranges in `package.json` and *resolved* versions captured by `package-lock.json` (lockfile version 3). The table below provides the authoritative cross-reference for runtime version verification during incident response and audit.

| Package | Declared Range | Resolved Version |
|---------|---------------|------------------|
| `express` | `^4.21.0` | `4.22.1` |
| `helmet` | `^8.0.0` | `8.1.0` |
| `cors` | `^2.8.5` | `2.8.5` |
| `compression` | `^1.7.5` | `1.8.1` |
| `morgan` | `^1.10.0` | `1.10.1` |
| `winston` | `^3.17.0` | `3.19.0` |
| `winston-daily-rotate-file` | `^5.0.0` | `5.0.0` |
| `dotenv` | `^16.4.5` | `16.6.1` |
| `nodemon` (dev) | `^3.1.7` | `3.1.11` |

Total transitive dependency count: **141 packages**. `npm audit` result at validation time: **0 vulnerabilities**. The lockfile is committed to version control and is treated as authoritative for reproducible installations across development, staging, and production environments (see Section 3.3 for the full lockfile policy).

### 9.1.2 Validated Tooling Versions

The project declares minimum-supported tooling versions via the `engines` field of `package.json` and via PM2's runtime requirements. The Project Guide records the *validated* tool versions on which the 33-of-39-hour migration work was confirmed operational.

| Tool | Declared Minimum | Validated Version |
|------|------------------|-------------------|
| Node.js | `>=18.0.0` | `v20.19.5` |
| npm | `>=8.0.0` | `10.8.2` |
| PM2 | `>=5.0.0` | `6.0.14` |

Operators provisioning a new environment should treat the declared minimums as the binding contract but should consider validated versions as the recommended baseline given the documented testing performed against them.

### 9.1.3 Operational Constants and Magic Numbers

The application embeds a small number of hard-coded numeric and string constants that govern lifecycle, resource ceilings, and forensic retention. Documenting these in a single appendix table eliminates ambiguity when reviewing source files or tuning operational policy.

| Constant | Value | Defined In |
|----------|-------|-----------|
| `SHUTDOWN_TIMEOUT` | 30 000 ms (30 s) | `server.js` |
| PM2 `kill_timeout` | 5 000 ms | `ecosystem.config.js` |
| PM2 `listen_timeout` | 8 000 ms | `ecosystem.config.js` |
| PM2 `min_uptime` | 10 s | `ecosystem.config.js` |
| PM2 `max_restarts` | 10 | `ecosystem.config.js` |
| PM2 `restart_delay` | 4 000 ms | `ecosystem.config.js` |
| PM2 `max_memory_restart` | 1 GB | `ecosystem.config.js` |
| Default `PORT` | 3000 | `.env.example`, `src/config/index.js` |
| Default JSON body limit | ~100 KB | Built-in `express.json()` default |
| Compression threshold | ~1 KB | Built-in `compression` default |
| Combined log retention | 14 days | `src/config/logger.config.js` |
| Error log retention | 30 days | `src/config/logger.config.js` |
| Log file size cap (rotation) | 20 MB | `src/config/logger.config.js` |
| Winston timestamp format | `YYYY-MM-DD HH:mm:ss` | `src/config/logger.config.js` |
| PM2 log timestamp format | `YYYY-MM-DD HH:mm:ss Z` | `ecosystem.config.js` |

### 9.1.4 Custom Winston Log Level Schema

Winston supports configurable severity levels; the project defines a custom hierarchy that adds a non-standard `http` level reserved for Morgan access-log entries. This enables routing of HTTP access logs through the same singleton transport pipeline as application logs while remaining distinguishable for filtering and alerting.

| Level | Numeric Severity | Color | Reserved Use |
|-------|------------------|-------|--------------|
| `error` | 0 | red | Centralized error handler output, bootstrap failures, uncaught exceptions, unhandled rejections |
| `warn` | 1 | yellow | Recoverable anomalies, invalid `LOG_LEVEL` fallback, deprecation notices |
| `info` | 2 | green | Server startup, log rotation events, graceful-shutdown milestones |
| `http` | 3 | magenta | Morgan HTTP access logs (custom — unconventional in Winston defaults) |
| `debug` | 4 | cyan | Verbose diagnostics enabled only in development |

### 9.1.5 Environment Configuration Template

The `/.env.example` file at the repository root documents the three explicit environment variables that constitute the application's runtime configuration contract. The file is committed; operator-created `.env` files are explicitly ignored by version control (Section 9.1.6).

| Variable | Default | Allowed Values |
|----------|---------|----------------|
| `PORT` | `3000` | Integer 1–65535 |
| `NODE_ENV` | `development` | `development`, `staging`, `production` |
| `LOG_LEVEL` | `info` | `error`, `warn`, `info`, `http`, `debug` |

An additional **implicit** environment variable, `LOG_TO_FILE`, is recognized by the logger module: when set to the literal string `'true'`, it enables the dual file transports in non-production environments (production enables them unconditionally). This variable is not enumerated in `.env.example` because it is reserved for operator overrides during diagnostic sessions.

### 9.1.6 Version Control Exclusion Policy

The `/.gitignore` file at the repository root defines the canonical set of paths excluded from version control. The policy is organized into five intent categories.

| Category | Patterns | Rationale |
|----------|----------|-----------|
| Node ecosystem | `node_modules/`, `npm-debug.log*`, `yarn-*.log*` | Dependencies are reproducible from lockfile |
| Environment files | `.env`, `.env.local`, `.env.*.local` | OWASP Secrets Management Baseline |
| Runtime logs | `*.log`, `logs/*` (with `!logs/.gitkeep`) | Logs are operational, not source artifacts |
| OS / IDE artifacts | `.DS_Store`, `.idea/`, `.vscode/`, `*.swp`, `*.swo` | Developer-workstation noise |
| Defensive build output | `dist/`, `coverage/` | Project has no build step, no automated tests |

The `!logs/.gitkeep` exception preserves the empty `logs/` directory so that Winston's daily-rotate transports have a writable destination on first launch without requiring runtime directory creation logic.

### 9.1.7 Middleware Pipeline Ordering Reference

The Express middleware pipeline in `src/app.js` is registered in a strict order that is treated as an architectural invariant (ADR-002). The table below provides the canonical ordering for verification during code review.

| Stage | Middleware | Source |
|-------|------------|--------|
| 1 | `helmet()` — security headers | `helmet` package |
| 2 | `cors()` — cross-origin policy | `cors` package |
| 3 | `compression()` — gzip/deflate | `compression` package |
| 4 | `express.json()` — JSON body parsing | Express built-in (≥4.16) |
| 5 | `express.urlencoded({ extended: true })` — URL-encoded forms | Express built-in (≥4.16) |
| 6 | Morgan request logger → Winston `http` level | `morgan` package + Winston stream adapter |
| 7 | Route handlers mounted at `/` | `src/routes/index.js` |
| 8 | Centralized error handler | `src/middleware/errorHandler.js` |

A dedicated 404 handler is inserted between Stage 7 and Stage 8 to synthesize an `Error` object with `statusCode = 404`, allowing the centralized error handler to format the response uniformly with all other error categories.

### 9.1.8 Architectural Decision Records Quick Reference

The Technical Specification references Architectural Decision Records (ADRs) by identifier in Section 5.3. The table below provides a single-glance index of the ADR identifiers and their binding decisions.

| ADR | Decision |
|-----|----------|
| ADR-002 | Helmet must occupy Stage 1 of the middleware pipeline (security-first invariant) |
| ADR-003 | The exported configuration object must be frozen via `Object.freeze` to prevent runtime mutation |
| ADR-006 | Differentiated log retention: 14 days for combined, 30 days for error logs |
| ADR-007 | JSON-formatted production logs (machine-parseable) versus colorized development logs |
| ADR-008 | Health routes (`/health`, `/health/ready`) mount with precedence over the root (`/`) handler |
| ADR-009 | The application contains no in-process retry logic; resilience is delegated to PM2 |
| ADR-010 | No databases, caches, or session stores — strict statelessness is mandated |

ADR-001, ADR-004, and ADR-005 are reserved identifiers referenced in Section 5.3 but not surfaced in this appendix as their content is fully covered in the narrative of that section.

### 9.1.9 PM2 Deploy Scaffold (Currently Inactive)

The `ecosystem.config.js` file contains a commented-out `deploy` block at approximately lines 206–231 that, if uncommented, would enable `pm2 deploy` workflows targeting two pre-named SSH hosts.

| Property | Production Value | Staging Value |
|----------|------------------|----------------|
| Host | `production-server.example.com` | `staging-server.example.com` |
| SSH user | `deploy` | `deploy` |
| Repository | `git@github.com:username/hello-world.git` | `git@github.com:username/hello-world.git` |
| Deploy path | `/var/www/hello-world` | `/var/www/hello-world-staging` |

This scaffold is **inactive** in the current repository state and is preserved as a future enhancement path. Production deployments at the time of this specification are performed via manual SSH or operator-provided CI/CD tooling rather than the PM2 deploy facility.

### 9.1.10 Cluster Instance Identification

PM2 cluster mode is configured with `instance_var: 'NODE_APP_INSTANCE'` in `ecosystem.config.js`. This causes PM2 to inject a unique integer identifier into each worker's environment as `process.env.NODE_APP_INSTANCE`. The value enables cluster-aware operations — for example, scheduling a periodic task on instance 0 only — without violating the strict statelessness mandate of ADR-010, because the identifier is derived from the supervisor rather than from in-process state.

### 9.1.11 Project Completion Status Reference

The `blitzy/documentation/Project Guide.md` records the migration project at **85 % completion (33 of 39 estimated hours)** as of this specification's authoring. The hour distribution provides traceability between effort and feature delivery.

| Work Stream | Hours Completed |
|-------------|-----------------|
| Express.js framework migration | 8.0 |
| Routing system | 4.0 |
| Middleware implementation | 5.0 |
| Configuration system | 4.0 |
| `package.json` updates | 1.5 |
| Logging infrastructure | 4.0 |
| PM2 configuration | 2.0 |
| Documentation | 2.5 |
| Validation and testing | 2.0 |
| **Total completed** | **33.0** |

The remaining **6 hours** of work, enumerated in the Project Guide, comprise: production environment provisioning, PM2 global installation, CORS allowed-origin hardening (0.5 h), log aggregation setup (1.5 h), load testing (1.5 h), and a security audit pass (1.0 h).

### 9.1.12 Compliance Framework Disposition

Section 6.4.9.3 of the Security Architecture surveys major compliance frameworks for applicability to this application. The table below summarizes the disposition for use as an audit-response artifact.

| Framework | Applicability to This Application |
|-----------|-----------------------------------|
| PCI-DSS | Not applicable — no cardholder data is processed or stored |
| HIPAA | Not applicable — no Protected Health Information is processed or stored |
| SOC 2 | Application layer not applicable; organizational controls remain in scope |
| GDPR | Narrow applicability — only log retention policy is in scope |
| ISO 27001 | Narrow applicability — A.12.4 (logging) and partial A.14 (secure development) |

### 9.1.13 Operational Standards Alignment

The application's design aligns with the following widely-recognized operational and security standards:

| Standard | Manifestation in This Project |
|----------|-------------------------------|
| The Twelve-Factor App | Configuration externalized via `dotenv` and environment variables |
| OWASP Secrets Management Baseline | `.gitignore` excludes all `.env*` patterns; no secrets in source |
| OWASP Secure Headers Project | Helmet middleware applies the project's default header set |
| OWASP A05:2021 (Security Misconfiguration) | 5xx error details masked from clients in production |

### 9.1.14 Future Integration Insertion Points

The Security Architecture (Section 6.4.10.1) identifies specific positions in the middleware pipeline where future capabilities are intended to be introduced without violating the established ordering invariants. The following diagram captures these insertion points relative to the current 8-stage pipeline.

```mermaid
flowchart TD
    Start([Incoming HTTP Request]) --> S1[Stage 1<br/>helmet]
    S1 -.->|Future insertion:<br/>distributed tracing| FT1[(Tracing<br/>Middleware)]
    FT1 -.-> S2
    S1 --> S2[Stage 2<br/>cors]
    S2 -.->|Future insertion:<br/>authentication| FA[(AuthN<br/>Middleware)]
    FA -.-> FZ[(AuthZ<br/>Middleware)]
    FZ -.-> FR[(Rate Limiting<br/>Middleware)]
    FR -.-> S3
    S2 --> S3[Stage 3<br/>compression]
    S3 --> S4[Stage 4<br/>express.json]
    S4 --> S5[Stage 5<br/>express.urlencoded]
    S5 --> S6[Stage 6<br/>morgan]
    S6 --> S7[Stage 7<br/>routes]
    S7 --> S404[404 Handler]
    S404 --> S8[Stage 8<br/>error handler]
    S8 --> End([HTTP Response])

    classDef current fill:#e1f5e1,stroke:#2d7a2d,stroke-width:2px
    classDef future fill:#fff4cc,stroke:#cc9900,stroke-width:2px,stroke-dasharray: 5 5
    class S1,S2,S3,S4,S5,S6,S7,S8,S404 current
    class FT1,FA,FZ,FR future
```

A textual mapping of the future capabilities is provided for environments where the diagram cannot be rendered:

| Future Capability | Pipeline Insertion Point |
|-------------------|--------------------------|
| Authentication middleware | Between Stage 2 (`cors`) and Stage 3 (`compression`) |
| Authorization middleware | Immediately after authentication |
| Rate limiting middleware | Between Stage 2 (`cors`) and Stage 3 (`compression`) |
| Distributed tracing | New stage immediately after Stage 1 (`helmet`) |
| TLS termination | Upstream infrastructure (out of process scope) |
| Secrets manager integration | Replaces `dotenv` invocation at bootstrap |

### 9.1.15 Health Probe Orchestrator Compatibility

The health endpoints (`GET /health` and `GET /health/ready`) are deliberately designed to be compatible with major container and load-balancer orchestration platforms. Section 6.5.4.3 enumerates the integration contracts; the table below provides a quick-reference for operator configuration.

| Orchestrator | Endpoint | Configuration Point |
|--------------|----------|---------------------|
| Kubernetes liveness probe | `/health` | `livenessProbe.httpGet.path` |
| Kubernetes readiness probe | `/health/ready` | `readinessProbe.httpGet.path` |
| AWS ECS / Application Load Balancer | `/health` | Target Group `HealthCheckPath` |
| Docker `HEALTHCHECK` | `/health` | `HEALTHCHECK CMD curl -f http://localhost:3000/health` |
| HAProxy | `/health` | `option httpchk GET /health` |

### 9.1.16 Feature Identifier Cross-Reference

Section 2.1 (Feature Catalog) assigns durable identifiers F-001 through F-018 to discrete functional units. The table below extracts the identifier-to-name mapping for use during change-management and traceability reviews.

| Feature ID | Description |
|------------|-------------|
| F-001 | Express.js Framework (Critical) |
| F-002 | HTTP Server Bootstrap |
| F-003 | Graceful Shutdown Coordination |
| F-004 | Helmet Security Headers (Critical, Completed) |
| F-005 | CORS Middleware (High, In Development) |
| F-006 | Compression Middleware |
| F-007 | Body Parsers (High, Completed) |
| F-008 | Morgan HTTP Request Logging |
| F-010 | Root Endpoint (`GET /`) |
| F-011 | Health Endpoints (`/health`, `/health/ready`) |
| F-013 | Centralized Error Handler (Critical) |
| F-014 | Configuration System (Critical) |
| F-015 | Winston Logging Infrastructure |
| F-016 | PM2 Cluster Mode (High, In Development) |
| F-017 | nodemon Development Tooling |
| F-018 | npm Scripts Workflow |

## 9.2 GLOSSARY

The following definitions consolidate terminology used throughout the Technical Specification. Each entry is grounded in observed usage within the codebase or the specification narrative.

### 9.2.1 Architectural and Design Pattern Terms

| Term | Definition |
|------|------------|
| **Application Factory pattern** | The architectural pattern in which `src/app.js` exports a function that constructs and returns a fully-configured Express application without invoking `listen()`, separating composition from binding for testability and reuse. |
| **Barrel module** | A convenience module (e.g. `src/middleware/index.js`) that re-exports symbols from multiple sibling modules through a single import path. |
| **CommonJS** | The Node.js-native module system that uses `require()` for imports and `module.exports` for exports; mandated across this codebase per Section 3.1.3. |
| **Cross-cutting concern** | A capability (logging, error handling, security headers) whose effect spans multiple components rather than belonging to a single layer; see Section 5.4. |
| **Defense-in-depth** | A layered security strategy in which multiple independent controls (Helmet headers, error masking, body-size limits, fail-fast bootstrap) collectively reduce attack surface. |
| **Dependency Injection** | The pattern of supplying collaborators to a module rather than having the module construct them; applied informally through the Winston singleton import. |
| **Layered monolith** | The architectural style — distinct from a microservice or modular monolith — where the application is a single deployable composed of logical tiers (Bootstrap, Application, Middleware, Support) executing in one process. |
| **Singleton** | A design pattern where a single shared instance is exported and reused across all importers; applied to the Winston logger in `src/utils/logger.js`. |
| **Stateless architecture** | A design constraint under which no per-request state is retained between requests in worker memory, enabling horizontal cloning of workers; mandated by ADR-010. |
| **Strict mode** | The JavaScript opt-in mode activated by the `'use strict';` directive at the top of every source file; enforces stricter parsing and error semantics. |
| **Twelve-Factor App** | The methodology by Heroku co-founder Adam Wiggins informing the project's configuration externalization approach through environment variables and `dotenv`. |

### 9.2.2 Operational and Process Management Terms

| Term | Definition |
|------|------------|
| **Cluster mode** | The PM2 execution mode in which one Node.js worker is spawned per CPU core via `instances: 'max'`, leveraging Node's built-in cluster module for load distribution. |
| **Fail-fast** | The bootstrap behavior in which the process exits immediately on unrecoverable startup errors (`EACCES`, `EADDRINUSE`) rather than entering a degraded state. |
| **Graceful shutdown** | The coordinated draining of in-flight requests upon receipt of `SIGTERM` or `SIGINT`, bounded by a 30-second `SHUTDOWN_TIMEOUT` after which the process forcibly exits. |
| **Idempotency (shutdown)** | The behavior whereby the `gracefulShutdown` function's `isShuttingDown` guard prevents duplicate execution if multiple signals are received in quick succession. |
| **Restart budget** | The PM2 policy of `max_restarts: 10` within `min_uptime: '10s'` that halts pathological restart loops and surfaces them to operators as alerts. |
| **Worker** | An individual Node.js process spawned by the PM2 supervisor in cluster mode; each worker is functionally equivalent to every other worker. |
| **Zero-downtime reload** | The PM2 capability invoked via `pm2 reload` that restarts workers one at a time so that the cluster as a whole continues accepting traffic. |

### 9.2.3 Security and Configuration Terms

| Term | Definition |
|------|------------|
| **Backward compatibility** | The contractual guarantee that `GET /` continues to return the literal string `Hello, World!\n` from the original pre-migration `server.js` implementation; see Section 1.2.3. |
| **Data masking** | The production-only suppression of 5xx error details (stack traces, internal messages) from HTTP responses to clients, while preserving full detail in server logs. |
| **dotenv** | The npm package and convention by which a key=value file (`.env`) hydrates `process.env` at application start. |
| **Helmet** | The Express middleware that applies a curated set of HTTP response headers (CSP, HSTS, X-Frame-Options, etc.) to harden the application against common web vulnerabilities. |
| **TLS delegation** | The architectural decision to terminate TLS at an upstream load balancer or reverse proxy rather than within the Node.js process; documented in Section 6.4.4.3. |

### 9.2.4 Observability and Logging Terms

| Term | Definition |
|------|------------|
| **Combined format** | The Apache-derived HTTP access log format used by Morgan when `NODE_ENV` is `production`; includes remote address, user, timestamp, request line, status, content length, referrer, and user-agent. |
| **Fan-out (logging)** | The pattern by which a single Winston singleton receives a log entry and distributes it to multiple transports (console, combined file, error file) in parallel. |
| **ISO-8601** | The international date/time standard used in `new Date().toISOString()` for health endpoint responses and log timestamps; ensures unambiguous machine parsing. |
| **Liveness probe** | The `GET /health` endpoint that indicates whether the process is running and the event loop is responsive; used by orchestrators to decide whether to restart the container. |
| **Morgan** | The Express HTTP request logger piped through a stream adapter into Winston at the custom `http` level. |
| **Readiness probe** | The `GET /health/ready` endpoint that indicates whether the process is prepared to accept new traffic; used by orchestrators to decide whether to include the instance in the load-balancer pool. |
| **Stream adapter** | The `logger.stream.write` interface that bridges Morgan's stream-based log output into Winston's level-based API at the `http` level. |
| **Three-signal observability model** | The Section 6.5 framework in which logs, metrics, and traces are treated as the three complementary signal classes; this project implements logs natively and exposes hooks for the other two. |
| **Winston** | The structured, multi-transport logging library that serves as the central observability hub for the application. |

## 9.3 ACRONYMS

The following acronyms appear across the Technical Specification. They are grouped by functional domain for ease of reference.

### 9.3.1 Architecture and Software Patterns

| Acronym | Expansion |
|---------|-----------|
| ADR | Architectural Decision Record |
| API | Application Programming Interface |
| CRUD | Create, Read, Update, Delete |
| DI | Dependency Injection |
| IPC | Inter-Process Communication |
| MVC | Model-View-Controller |
| ODM | Object-Document Mapping |
| ORM | Object-Relational Mapping |

### 9.3.2 HTTP and Web Standards

| Acronym | Expansion |
|---------|-----------|
| CORS | Cross-Origin Resource Sharing |
| CSP | Content Security Policy |
| HSTS | HTTP Strict Transport Security |
| HTTP | HyperText Transfer Protocol |
| HTTPS | HyperText Transfer Protocol Secure |
| JSON | JavaScript Object Notation |
| MIME | Multipurpose Internet Mail Extensions |
| REST | Representational State Transfer |
| SSL | Secure Sockets Layer |
| TCP | Transmission Control Protocol |
| TLS | Transport Layer Security |
| URL | Uniform Resource Locator |
| XSS | Cross-Site Scripting |

### 9.3.3 Security and Identity

| Acronym | Expansion |
|---------|-----------|
| ABAC | Attribute-Based Access Control |
| AuthN | Authentication |
| AuthZ | Authorization |
| DDoS | Distributed Denial of Service |
| DoS | Denial of Service |
| JWT | JSON Web Token |
| MFA | Multi-Factor Authentication |
| OAuth | Open Authorization |
| OIDC | OpenID Connect |
| OPA | Open Policy Agent |
| OWASP | Open Web Application Security Project |
| PDP | Policy Decision Point |
| PEP | Policy Enforcement Point |
| PII | Personally Identifiable Information |
| PIP | Policy Information Point |
| RBAC | Role-Based Access Control |
| SAML | Security Assertion Markup Language |
| WORM | Write-Once-Read-Many |

### 9.3.4 Compliance and Governance

| Acronym | Expansion |
|---------|-----------|
| DSAR | Data Subject Access Request |
| GDPR | General Data Protection Regulation |
| HIPAA | Health Insurance Portability and Accountability Act |
| ISO | International Organization for Standardization |
| PCI-DSS | Payment Card Industry Data Security Standard |
| PHI | Protected Health Information |
| SOC | Service Organization Control (e.g. SOC 2) |
| TSC | Trust Services Criteria |
| VCS | Version Control System |

### 9.3.5 DevOps, Cloud, and Infrastructure

| Acronym | Expansion |
|---------|-----------|
| ALB | Application Load Balancer (AWS) |
| APM | Application Performance Monitoring |
| AWS | Amazon Web Services |
| CI/CD | Continuous Integration / Continuous Delivery |
| CLI | Command-Line Interface |
| CPU | Central Processing Unit |
| ECS | Elastic Container Service (AWS) |
| ELK | Elasticsearch, Logstash, Kibana |
| GCP | Google Cloud Platform |
| IaC | Infrastructure as Code |
| K8s | Kubernetes |
| OS | Operating System |
| PaaS | Platform as a Service |
| PM2 | Process Manager 2 |
| SaaS | Software as a Service |
| SDK | Software Development Kit |
| TUI | Text User Interface |

### 9.3.6 Observability and Operations

| Acronym | Expansion |
|---------|-----------|
| KPI | Key Performance Indicator |
| SLA | Service Level Agreement |
| SLI | Service Level Indicator |
| SLO | Service Level Objective |
| UA | User-Agent (HTTP header field) |

### 9.3.7 Operating System Signals and POSIX

| Acronym | Expansion |
|---------|-----------|
| POSIX | Portable Operating System Interface |
| SIGINT | Signal: Interrupt (POSIX, conventionally Ctrl+C) |
| SIGKILL | Signal: Kill (POSIX, non-trappable) |
| SIGTERM | Signal: Terminate (POSIX, graceful) |

### 9.3.8 Node.js Ecosystem

| Acronym | Expansion |
|---------|-----------|
| ECMAScript | The ECMA-262 standard for the JavaScript language |
| ESM | ECMAScript Modules (also written ES Modules) |
| ESNext | ECMAScript Next (upcoming language features) |
| LTS | Long-Term Support (Node.js release line) |
| npm | Node Package Manager |
| pnpm | Performant npm (alternative package manager, excluded per Section 3.3.5) |
| RSS | Resident Set Size (process memory measurement) |

### 9.3.9 Error Codes and HTTP Status Classifications

| Code / Acronym | Meaning |
|----------------|---------|
| EACCES | Node.js error code: Access Denied (e.g. binding to a privileged port without permission) |
| EADDRINUSE | Node.js error code: Address In Use (port conflict on bind) |
| HTTP/1.1 | HyperText Transfer Protocol version 1.1 |
| 200 | HTTP status: OK |
| 404 | HTTP status: Not Found |
| 4xx | HTTP status class: Client Error |
| 5xx | HTTP status class: Server Error |

### 9.3.10 Miscellaneous Technical Acronyms

| Acronym | Expansion |
|---------|-----------|
| BSD | Berkeley Software Distribution (software license family) |
| ID | Identifier |
| IDE | Integrated Development Environment |
| IP | Internet Protocol (also: IP address) |
| ISC | Internet Systems Consortium (software license) |
| LUKS | Linux Unified Key Setup (filesystem encryption) |
| MIT | Massachusetts Institute of Technology (software license; the license of this project) |
| RFC | Request for Comments |
| UTF-8 | Unicode Transformation Format — 8-bit |
| YAML | YAML Ain't Markup Language |

## 9.4 REFERENCES

The references compiled here cover the files, folders, and technical specification sections consulted to produce the Appendices content. They complement — and do not duplicate — the per-section reference lists already published in Sections 1.4, 3.8, 4.4, 5.5, and 8.14.

### 9.4.1 Files Examined

- `/package.json` — Source of declared dependency ranges, npm scripts inventory, `engines.node` minimum, project metadata (name, version, license, author).
- `/package-lock.json` — Source of resolved transitive dependency versions and the 141-package total used in Section 9.1.1.
- `/server.js` — Source of the `SHUTDOWN_TIMEOUT = 30000ms` constant, signal handlers, and bootstrap fail-fast error handling for `EACCES` / `EADDRINUSE`.
- `/ecosystem.config.js` — Source of all PM2 operational constants (`kill_timeout`, `listen_timeout`, `min_uptime`, `max_restarts`, `restart_delay`, `max_memory_restart`) and the inactive deploy scaffold described in Section 9.1.9.
- `/.env.example` — Source of the documented environment variable contract enumerated in Section 9.1.5.
- `/.gitignore` — Source of the exclusion policy categorized in Section 9.1.6.
- `/README.md` — Source of operator-facing terminology and command examples informing the glossary.
- `/src/app.js` — Source of the 8-stage middleware pipeline ordering captured in Section 9.1.7.
- `/src/config/index.js` — Source of the configuration freeze behavior referenced by ADR-003 in Section 9.1.8.
- `/src/config/logger.config.js` — Source of log retention values, rotation cap, and Winston timestamp format constants in Section 9.1.3.
- `/src/utils/logger.js` — Source of the custom Winston level schema in Section 9.1.4 and the Morgan stream adapter terminology.
- `/src/middleware/errorHandler.js` — Source of the centralized error handler position (Stage 8) and the 5xx masking behavior referenced in the glossary.
- `/src/middleware/requestLogger.js` — Source of Morgan format selection (`combined` for production, `dev` otherwise).
- `/src/middleware/index.js` — Example of the barrel module pattern documented in Section 9.2.1.
- `/src/routes/index.js` — Source of the route aggregator that mounts `/health` before `/`, validating ADR-008.
- `/src/routes/api.routes.js` — Source confirming the `Hello, World!\n` backward-compatibility contract.
- `/src/routes/health.routes.js` — Source of the `/health` and `/health/ready` endpoint definitions referenced in Section 9.1.15.
- `/logs/.gitkeep` — Placeholder file preserving the `logs/` directory in version control per the `!logs/.gitkeep` exception.
- `blitzy/documentation/Project Guide.md` — Source of the 85 %/33-hour completion status, hour breakdown, validated tool versions, and remaining-work enumeration in Section 9.1.11.
- `blitzy/documentation/Technical Specifications.md` — Source of ADR identifiers, compliance disposition narrative, and architectural invariants surfaced in this appendix.

### 9.4.2 Folders Explored

- `/` (repository root, depth 0) — Identified the complete top-level inventory: source files, configuration files, lockfile, environment template, README, and the `src/`, `logs/`, `blitzy/` subtrees.
- `/src/` (depth 1) — Application source root containing `app.js` and the four subdirectories.
- `/src/config/` (depth 2) — Configuration loader and Winston configuration constants.
- `/src/middleware/` (depth 2) — Error handler, request logger, and barrel index.
- `/src/routes/` (depth 2) — Route aggregator, API routes, and health routes.
- `/src/utils/` (depth 2) — Winston singleton logger.
- `/logs/` (depth 1) — Empty runtime directory preserved by `.gitkeep`.
- `/blitzy/documentation/` (depth 2) — Authoritative documentation sources for project intent and migration tracking.

### 9.4.3 Cross-Referenced Technical Specification Sections

| Topic | Authoritative Section |
|-------|----------------------|
| Project completion status and KPIs | 1.1 |
| 8-stage middleware pipeline narrative | 1.2.2 |
| Backward compatibility contract for `GET /` | 1.2.3 |
| Scope boundaries and environment variable contract | 1.3 |
| Feature catalog (F-001 through F-018) | 2.1 |
| Outstanding 6-hour work breakdown | 2.4 |
| CommonJS and Node.js version constraints | 3.1 |
| Framework and library version policy | 3.2 |
| Open-source dependency inventory and lockfile policy | 3.3 |
| Excluded technologies and package-manager policy | 3.3.5, 3.6.7 |
| Environment variable contract narrative | 3.6.5 |
| PM2 cluster configuration details | 3.6.4 |
| Architectural Decision Records (ADRs) | 5.3 |
| Cross-cutting concerns narrative | 5.4 |
| Performance SLAs and disaster recovery | 5.4.5, 5.4.6 |
| Defense-in-depth security narrative | 6.4 |
| Compliance non-applicability statements | 6.4.9.3 |
| Future middleware insertion points | 6.4.10.1 |
| Three-signal observability model | 6.5 |
| Logging infrastructure (Winston, Morgan, rotation) | 6.5.3 |
| Health probe orchestrator compatibility | 6.5.4.3 |
| Future observability integration hooks | 6.5.8 |
| Per-section reference lists | 1.4, 3.8, 4.4, 5.5, 8.14 |
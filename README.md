# Hello World Express.js Application

A production-ready Express.js application demonstrating enterprise-grade architecture with modular routing, middleware pipeline, structured logging, environment configuration, and PM2 process management.

## Features

- **Express.js Framework**: Robust web application framework with middleware support
- **Modular Architecture**: Organized codebase with separation of concerns
- **Middleware Pipeline**: Security headers, CORS, compression, request logging, and error handling
- **Structured Logging**: Winston logger with console and file transports
- **Environment Configuration**: dotenv-based configuration management
- **Production Deployment**: PM2 ecosystem configuration for clustering and process management
- **Health Check Endpoints**: Ready for load balancer integration

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: Version 18.x or higher
- **npm**: Comes bundled with Node.js
- **PM2** (for production): Install globally with `npm install -g pm2`

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd hello-world
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create environment configuration:
   ```bash
   cp .env.example .env
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

## Available Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `start` | `npm start` | Start the server in production mode |
| `dev` | `npm run dev` | Start the server with nodemon for development (auto-restart on file changes) |
| `pm2:start` | `npm run pm2:start` | Start the application with PM2 in cluster mode |
| `pm2:stop` | `npm run pm2:stop` | Stop the PM2 managed application |
| `pm2:restart` | `npm run pm2:restart` | Restart the PM2 managed application (zero-downtime) |
| `pm2:logs` | `npm run pm2:logs` | View PM2 application logs |
| `audit` | `npm run audit` | Run `npm audit --audit-level=moderate` to detect moderate-or-higher dependency vulnerabilities |
| `security:check` | `npm run security:check` | Bundled security gate: runs audit + syntax checks + boot smoke (`node --check server.js && node -e "require('./src/app')"`) |

## Project Structure

```
hello-world/
├── server.js                 # Application entry point - server bootstrap
├── package.json              # Package manifest with dependencies and scripts
├── ecosystem.config.js       # PM2 production configuration
├── .env                      # Environment variables (not committed)
├── .env.example              # Environment variables template
├── .gitignore                # Git exclusion rules
├── README.md                 # Project documentation
├── logs/                     # Application log files
│   └── .gitkeep              # Placeholder for logs directory
└── src/                      # Source code directory
    ├── app.js                # Express application factory
    ├── config/               # Configuration modules
    │   ├── index.js          # Main configuration loader
    │   └── logger.config.js  # Winston logger configuration
    ├── middleware/           # Custom middleware
    │   ├── index.js          # Middleware aggregator
    │   ├── errorHandler.js   # Centralized error handling
    │   ├── requestLogger.js  # HTTP request logging
    │   ├── securityHeaders.js # Hardened Helmet (CSP, HSTS preload, COOP, CORP)
    │   ├── corsConfig.js     # CORS allow-list configuration
    │   ├── rateLimiter.js    # express-rate-limit with /health* skip
    │   └── validators.js     # express-validator helpers
    ├── routes/               # Route modules
    │   ├── index.js          # Route aggregator
    │   ├── api.routes.js     # API endpoints (Hello World)
    │   └── health.routes.js  # Health check endpoints
    └── utils/                # Utility modules
        └── logger.js         # Winston logger instance
```

## Architecture Overview

### Application Flow

```
Client Request
      │
      ▼
┌─────────────────┐
│   server.js     │  ← Entry point, HTTP server bootstrap
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│    src/app.js   │  ← Express application configuration
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                       Middleware Pipeline (9 stages)                    │
├─────────────────────────────────────────────────────────────────────────┤
│  1. Hardened Helmet (CSP, HSTS preload, COOP, CORP, Referrer-Policy)    │
│  2. Allow-list CORS (function-based origin check)                       │
│  3. Rate Limiter (express-rate-limit; skips /health*)  — NEW            │
│  4. Compression (Response Gzip)                                         │
│  5. Body Parser - express.json (limit: 10kb, strict: true)              │
│  6. Body Parser - express.urlencoded (10kb, extended:false, params:10)  │
│  7. Request Logger (Morgan + Winston)                                   │
│  8. Routes (/api/* and /health/*)                                       │
│  9. Error Handling (404 + centralized errorHandler)                     │
└────────────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────┐
│                    Routes                           │
├─────────────────────────────────────────────────────┤
│  /api/*        → API routes (Hello World)          │
│  /health/*     → Health check endpoints            │
└────────────────────────┬────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────┐
│              Error Handling                         │
├─────────────────────────────────────────────────────┤
│  404 Handler → Not Found responses                 │
│  Error Handler → Centralized error processing      │
└─────────────────────────────────────────────────────┘
```

### Key Components

- **server.js**: Bootstraps the HTTP server, imports the Express app, and handles graceful shutdown
- **src/app.js**: Creates and configures the Express application with middleware and routes
- **src/routes/**: Modular route definitions using Express Router
- **src/middleware/**: Custom middleware for logging and error handling
- **src/config/**: Centralized configuration loading from environment variables
- **src/utils/**: Shared utilities including the Winston logger

## Environment Configuration

The application uses environment variables for configuration. Create a `.env` file in the project root based on `.env.example`:

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `3000` | HTTP server port number |
| `NODE_ENV` | No | `development` | Environment identifier (`development`, `production`, `test`) |
| `LOG_LEVEL` | No | `info` | Winston log level (`error`, `warn`, `info`, `http`, `debug`) |
| `CORS_ALLOWED_ORIGINS` | No | `http://localhost:3000` (dev) / empty (prod requires explicit configuration) | Comma-separated list of permitted Origin values for CORS. Empty string in production means same-origin-only. |
| `RATE_LIMIT_WINDOW_MS` | No | `900000` | Rate-limit window size in milliseconds (default 15 minutes). |
| `RATE_LIMIT_MAX_REQUESTS` | No | `100` | Maximum requests per IP per window. |
| `HTTPS_ENABLED` | No | `false` | When `true`, the server constructs an `https.Server` instead of `http.Server`. Default `false` preserves upstream-TLS delegation. |
| `HTTPS_KEY_PATH` | When `HTTPS_ENABLED=true` | (empty) | Absolute path to TLS private key file (PEM). |
| `HTTPS_CERT_PATH` | When `HTTPS_ENABLED=true` | (empty) | Absolute path to TLS certificate file (PEM). |
| `CSP_REPORT_URI` | No | (empty) | Optional URL for CSP `report-uri` directive to capture violations. |

### Example `.env` file

```bash
# Server Configuration
PORT=3000

# Environment
NODE_ENV=development

# Logging
LOG_LEVEL=info

# CORS: comma-separated allow-list of origins
CORS_ALLOWED_ORIGINS=http://localhost:3000

# Rate Limiting (default: 100 requests per 15-minute window per IP)
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# HTTPS (default: false; upstream TLS termination is preferred)
HTTPS_ENABLED=false
# HTTPS_KEY_PATH=/path/to/tls/key.pem
# HTTPS_CERT_PATH=/path/to/tls/cert.pem

# Optional: Content-Security-Policy report-uri endpoint
# CSP_REPORT_URI=https://example.report-uri.com/r/d/csp/enforce
```

## API Endpoints

### Hello World

- **GET** `/api/` - Returns "Hello, World!" message

### Health Check

- **GET** `/health` - Basic health check endpoint
- **GET** `/health/ready` - Readiness probe for load balancers

## Logging

The application uses Winston for structured logging with multiple transports:

### Log Levels

| Level | Priority | Description |
|-------|----------|-------------|
| `error` | 0 | Error conditions |
| `warn` | 1 | Warning conditions |
| `info` | 2 | Informational messages |
| `http` | 3 | HTTP request logs |
| `debug` | 4 | Debug information |

### Log Files

- `logs/combined.log` - All log messages
- `logs/error.log` - Error messages only

Logs are automatically rotated daily to prevent disk exhaustion.

## Deployment Instructions

### Development

Start the development server with auto-reload:

```bash
npm run dev
```

The server will restart automatically when you modify source files.

### Production with PM2

PM2 provides production-grade process management with features like:

- **Cluster Mode**: Utilizes all CPU cores for improved performance
- **Zero-Downtime Reloads**: Graceful restarts without dropping connections
- **Auto-Restart**: Automatically restarts crashed processes
- **Log Management**: Centralized log handling with rotation

#### Starting the Application

```bash
# Install PM2 globally (if not already installed)
npm install -g pm2

# Start the application
npm run pm2:start

# Or directly with PM2
pm2 start ecosystem.config.js
```

#### Managing the Application

```bash
# View running processes
pm2 list

# View logs
npm run pm2:logs
# or
pm2 logs

# Restart the application (zero-downtime)
npm run pm2:restart

# Stop the application
npm run pm2:stop

# Delete the application from PM2
pm2 delete hello-world
```

#### PM2 Ecosystem Configuration

The `ecosystem.config.js` file contains PM2 configuration:

- **Cluster Mode**: Automatically spawns workers based on CPU cores
- **Environment Variables**: Production-specific settings
- **Log Files**: Separate access and error logs
- **Restart Policy**: Automatic restart with exponential backoff

### Environment-Specific Settings

#### Development
- Console logging with colorized output
- Detailed error messages with stack traces
- Hot reloading with nodemon

#### Production
- JSON-formatted logs for parsing
- Sanitized error messages (no stack traces)
- PM2 cluster mode for performance
- Log file rotation

## Security

The application implements a defense-in-depth security posture across seven controls, aligned with the OWASP Top 10 (2021) and the OWASP Secure Headers Project. Each control is implemented as a dedicated middleware factory under `src/middleware/` and is wired into the 9-stage Express pipeline by `src/app.js`.

### Security Headers (Helmet)

`src/middleware/securityHeaders.js` replaces the unconfigured `helmet()` defaults with an explicit, OWASP-aligned configuration. The following response headers are emitted on every request:

| Header | Value | Purpose |
|--------|-------|---------|
| `Content-Security-Policy` | Explicit directives with `default-src 'self'` | Mitigates XSS and data-injection attacks |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` (2 years) | Forces HTTPS and is eligible for HSTS preload lists |
| `Cross-Origin-Opener-Policy` | `same-origin` | Isolates browsing context group from cross-origin windows |
| `Cross-Origin-Resource-Policy` | `same-origin` | Prevents cross-origin resource loading |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Limits referrer leakage on cross-origin navigation |
| `X-Frame-Options` | `DENY` (frameguard) | Blocks clickjacking via `<iframe>` embedding |
| `X-Content-Type-Options` | `nosniff` | Prevents MIME-type sniffing |
| `X-Permitted-Cross-Domain-Policies` | `none` | Blocks legacy Adobe cross-domain policy probes |

When `CSP_REPORT_URI` is set in the environment, an additional `report-uri` directive is appended to the CSP so browsers send violation reports to that endpoint.

### CORS Allow-List

`src/middleware/corsConfig.js` replaces the previous wildcard origin (`Access-Control-Allow-Origin: *`) with a strict, function-based origin check.

- **Allow-list source**: `CORS_ALLOWED_ORIGINS` environment variable (comma-separated CSV); parsed once at startup
- **Allowed methods**: `['GET', 'HEAD', 'OPTIONS']` — matches the read-only API surface
- **Credentials**: `false` — no cookies or auth headers are reflected
- **Preflight cache**: `maxAge: 600` (10 minutes)
- **Logging**: Origin rejections are emitted via Winston at `warn` level with full request context (`origin`, `method`, `path`, `ip`, `userAgent`), the configured `allowedOrigins`, and an ISO-8601 `timestamp`
- **Non-CORS requests**: Requests with no `Origin` header (e.g., `curl`, server-to-server, health probes) are permitted

### Rate Limiting

`src/middleware/rateLimiter.js` registers `express-rate-limit` at pipeline Stage 3 (between CORS and Compression) to mitigate denial-of-service and abuse vectors.

- **Default window**: 15 minutes (`RATE_LIMIT_WINDOW_MS=900000`)
- **Default cap**: 100 requests per IP per window (`RATE_LIMIT_MAX_REQUESTS=100`)
- **Response on exhaustion**: `429 Too Many Requests` with `RateLimit-*` standard headers (`draft-7`)
- **Health-endpoint exemption**: `/health` and `/health/ready` paths are **exempted** from rate limiting to prevent operational outages on upstream load balancers, Kubernetes liveness/readiness probes, and PM2 health checks
- **Denial logging**: Each 429 emits a Winston `warn` entry with ip, path, method, and user-agent for security monitoring

**PM2 Cluster Mode Note:** The default `express-rate-limit` store is in-memory and therefore **per-worker**. With PM2 `instances: 'max'`, the effective global request budget is `RATE_LIMIT_MAX_REQUESTS × worker_count`. Deployments requiring strict cross-worker limits should configure a shared store (e.g., the Redis adapter for `express-rate-limit`) — this is an operator-level decision and is not enabled by default.

### Input Validation & Body Limits

The body-parser stages are tightened from Express's permissive defaults:

- `express.json({ limit: '10kb', strict: true })` — bounds memory usage and rejects non-object/array JSON roots
- `express.urlencoded({ limit: '10kb', extended: false, parameterLimit: 10 })` — uses the simpler `querystring` parser, caps parameter count, and bounds payload size
- **Oversized bodies** (> 10 KB) produce a `413 Payload Too Large` response
- **Malformed JSON** produces a `400 Bad Request` response

In addition, the `express-validator` library is installed and helper middleware is provided in `src/middleware/validators.js` for future endpoint adoption:

- `handleValidationErrors` — returns a structured `400` response when `validationResult(req)` reports errors
- `commonParamId`, `commonQueryLimit` — reusable validator chains for common parameter shapes

Existing routes do not consume request bodies, so these helpers are reserved for future endpoints.

### Optional HTTPS / TLS

The application supports direct TLS termination as an opt-in feature. The default deployment topology (TLS terminated by an upstream reverse proxy or load balancer) is preserved unchanged.

- Set `HTTPS_ENABLED=true` to make the server construct `https.Server` instead of `http.Server`
- `HTTPS_KEY_PATH` and `HTTPS_CERT_PATH` must point to PEM-encoded private key and certificate files
- Missing or unreadable key/cert files cause **fail-fast startup** with a structured Winston `error` log (consistent with the existing `EACCES` / `EADDRINUSE` handlers in `server.js`)
- Example invocation:

```bash
HTTPS_ENABLED=true \
HTTPS_KEY_PATH=./tls/key.pem \
HTTPS_CERT_PATH=./tls/cert.pem \
npm start
```

### Dependency Audit Gate

A continuous secure-baseline gate is wired into the npm scripts:

- `npm run audit` — runs `npm audit --audit-level=moderate` and exits non-zero on any moderate-or-higher advisory
- `npm run security:check` — runs the audit plus syntax probes (`node --check server.js`) and a boot smoke (`node -e "require('./src/app')"`)
- Current resolved dependencies are vulnerability-free per `npm audit` at install time
- **Recommended for CI/CD**: run `npm run security:check` as a pre-deploy gate; the command is non-interactive and exits with a deterministic status code

### Verification Commands

The following commands constitute the manual smoke-test suite for the security controls. Each command is non-interactive and CI-safe.

```bash
# Dependency vulnerability scan
npm run audit

# Bundled security check (audit + syntax + boot smoke)
npm run security:check

# Inspect security headers
curl -sI http://localhost:3000/ | grep -E 'Content-Security-Policy|Strict-Transport-Security|Cross-Origin|Referrer-Policy|X-Frame-Options|X-Content-Type-Options'

# Confirm CORS rejection for disallowed origin
curl -sI -X OPTIONS \
  -H 'Origin: https://evil.example' \
  -H 'Access-Control-Request-Method: GET' \
  http://localhost:3000/

# Confirm rate-limit triggers
for i in $(seq 1 101); do
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
done | tail -1

# Confirm /health is exempt
for i in $(seq 1 200); do
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/health
done | sort -u

# Confirm body size enforcement
head -c 11000 /dev/urandom | base64 | \
  curl -sX POST -H 'Content-Type: application/json' \
       --data-binary @- -o /dev/null -w '%{http_code}\n' \
       http://localhost:3000/

# Confirm HTTPS opt-in works (requires key/cert files)
HTTPS_ENABLED=true \
HTTPS_KEY_PATH=./tls/key.pem \
HTTPS_CERT_PATH=./tls/cert.pem \
npm start
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the ISC License.

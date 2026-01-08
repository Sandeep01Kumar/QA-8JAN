# Technical Specification

# 0. Agent Action Plan

## 0.1 Intent Clarification

#### Core Objective

Based on the provided requirements, the Blitzy platform understands that the objective is to transform a minimal, single-file Node.js HTTP server into a production-ready Express.js application with enterprise-grade architecture.

The user requirements translate to the following technical implementation strategy:

- **Framework Migration**: Replace the native Node.js `http` module with Express.js framework to gain access to robust routing, middleware capabilities, and a mature ecosystem
- **Routing Architecture**: Implement a modular routing system using Express Router to organize endpoints by feature/domain and enable scalable API development
- **Middleware Pipeline**: Add essential middleware layers including request logging, error handling, body parsing, CORS support, and security headers
- **Environment Configuration**: Implement environment-based configuration using dotenv to manage settings across development, staging, and production environments
- **Logging Infrastructure**: Add structured logging using Winston logger with file rotation, multiple transports, and log levels for debugging and monitoring
- **Production Deployment**: Configure PM2 process manager with ecosystem configuration for production-grade deployment, zero-downtime reloads, and cluster mode support

**Implicit Requirements Detected:**
- Security middleware (helmet for HTTP headers)
- Health check endpoints for load balancers and monitoring
- Graceful shutdown handling
- Error handling middleware for centralized error management
- Request/response logging for debugging and audit trails
- Environment variable validation
- Proper project structure following industry best practices

**Dependencies and Prerequisites:**
- Node.js 18.x or higher (Express 5.x requirement)
- npm package manager
- Basic understanding of Express.js concepts

#### Task Categorization

- **Primary task type**: Configuration (setting up new architecture and tooling)
- **Secondary aspects**: 
  - Framework migration (http → Express)
  - Infrastructure setup (PM2, logging, environment management)
  - Code restructuring (single file → modular architecture)
- **Scope classification**: Cross-cutting change (affects application structure, configuration, deployment, and runtime behavior)

#### Special Instructions and Constraints

The user has not specified any explicit constraints, therefore the following best practices will be applied:
- Follow Express.js community conventions for project structure
- Use CommonJS module system (matching existing `require()` syntax in server.js)
- Maintain backward compatibility with existing endpoint functionality (returning "Hello, World!")
- Keep the implementation minimal but production-ready

#### Technical Interpretation

These requirements translate to the following technical implementation strategy:

- **To achieve Express.js integration**: Create an `app.js` for Express application setup and update `server.js` to use Express instead of native http module
- **To achieve routing capability**: Create a `src/routes/` directory with modular route files and an index router for aggregation
- **To achieve middleware functionality**: Create a `src/middleware/` directory with custom middleware for logging, error handling, and request processing
- **To achieve environment configuration**: Create `.env` file templates, a `src/config/` directory with environment-specific configurations, and implement dotenv loading
- **To achieve logging capability**: Create a `src/utils/logger.js` file with Winston logger configuration including console and file transports
- **To achieve production deployment**: Create `ecosystem.config.js` for PM2 with cluster mode, environment-specific configurations, and restart policies

## 0.2 Repository Scope Discovery

#### Comprehensive File Analysis

#### Current Repository Structure

The repository contains a minimal Node.js project with the following files:

| File | Purpose | Relevance |
|------|---------|-----------|
| `server.js` | Basic HTTP server using native `http` module | **Primary target** - Will be refactored to use Express |
| `package.json` | Package manifest with no dependencies | **Primary target** - Will be updated with new dependencies |
| `package-lock.json` | Lock file (empty/minimal) | Auto-generated after dependency installation |
| `README.md` | Documentation with "Do not touch!" warning | **Note**: Contains test fixture warning - will be updated for new architecture |

#### Source Code Analysis

**server.js** (Current Implementation):
```javascript
const http = require('http');
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Hello, World!');
});
server.listen(3000);
```

**package.json** (Current State):
- Name: "hello-world"
- Version: 1.0.0
- Main entry point incorrectly set to `index.js` (should be `server.js`)
- No dependencies defined
- No scripts defined

#### Web Search Research Conducted

Research was conducted on the following topics to inform implementation decisions:

- **Express.js best practices and project structure (2024-2025)**: Confirmed modular architecture with src/ directory, separate routes, controllers, middleware, and config folders
- **PM2 ecosystem configuration for production deployment**: Validated ecosystem.config.js format with cluster mode, environment-specific settings, and log rotation
- **Winston logger configuration for Node.js/Express**: Confirmed best practices for multiple transports, log levels, file rotation, and Express middleware integration
- **dotenv environment configuration best practices**: Validated .env file patterns, environment-specific files, and security practices (never commit .env)
- **Express.js v5.x latest stable version**: Confirmed Express 5.2.1 is the latest stable version, requiring Node.js 18+

#### Existing Infrastructure Assessment

#### Current Project Structure
- **Flat structure**: All files at root level
- **No source directory**: Code not organized in src/
- **No configuration system**: Hard-coded values in server.js
- **No package dependencies**: Using only Node.js built-in modules

#### Patterns and Conventions to Follow
- CommonJS module system (`require()` / `module.exports`)
- ES6+ JavaScript features
- Express.js middleware patterns
- Separation of concerns (routes, middleware, config)

#### Build and Deployment Configurations
- **Current**: None
- **Target**: PM2 ecosystem.config.js for process management

#### Testing Infrastructure Present
- **Current**: None
- **Target**: Basic test structure can be added (out of scope unless requested)

#### Documentation System in Use
- **Current**: Basic README.md
- **Target**: Updated README with setup, scripts, and architecture documentation

## 0.3 File Transformation Mapping

#### File-by-File Execution Plan

| Target File | Transformation | Source File/Reference | Purpose/Changes |
|-------------|----------------|----------------------|-----------------|
| `package.json` | UPDATE | `package.json` | Add Express.js, Winston, dotenv, PM2 dependencies; add npm scripts; fix main entry point |
| `server.js` | UPDATE | `server.js` | Refactor to Express.js server initialization with graceful shutdown |
| `src/app.js` | CREATE | Express.js best practices | Create Express application with middleware pipeline configuration |
| `src/routes/index.js` | CREATE | Express Router patterns | Create main router aggregating all route modules |
| `src/routes/health.routes.js` | CREATE | Express Router patterns | Create health check endpoint routes |
| `src/routes/api.routes.js` | CREATE | Express Router patterns | Create API routes with Hello World endpoint |
| `src/middleware/errorHandler.js` | CREATE | Express error handling patterns | Create centralized error handling middleware |
| `src/middleware/requestLogger.js` | CREATE | Morgan/Winston integration | Create HTTP request logging middleware |
| `src/middleware/index.js` | CREATE | Module aggregation patterns | Export all middleware from single entry point |
| `src/config/index.js` | CREATE | dotenv best practices | Create configuration module loading environment variables |
| `src/config/logger.config.js` | CREATE | Winston best practices | Create Winston logger configuration settings |
| `src/utils/logger.js` | CREATE | Winston documentation | Create Winston logger instance with multiple transports |
| `.env` | CREATE | dotenv patterns | Create development environment variables template |
| `.env.example` | CREATE | dotenv best practices | Create environment variables template for documentation |
| `.gitignore` | CREATE | Node.js conventions | Add gitignore for node_modules, .env, logs |
| `ecosystem.config.js` | CREATE | PM2 documentation | Create PM2 ecosystem configuration for production |
| `README.md` | UPDATE | `README.md` | Update documentation with setup instructions and architecture |
| `logs/.gitkeep` | CREATE | File convention | Create logs directory placeholder |

#### New Files Detail

**src/app.js** - Express Application Setup
- Content type: source
- Based on: Express.js application factory pattern
- Key sections/functions:
  - Express app initialization
  - Middleware pipeline configuration
  - Route mounting
  - Error handler registration

**src/routes/index.js** - Route Aggregator
- Content type: source
- Based on: Express Router pattern
- Key sections/functions:
  - Import all route modules
  - Mount routes with path prefixes
  - Export unified router

**src/routes/health.routes.js** - Health Check Routes
- Content type: source
- Based on: Kubernetes/load balancer health patterns
- Key sections/functions:
  - GET /health - Basic health check
  - GET /health/ready - Readiness probe

**src/routes/api.routes.js** - API Routes
- Content type: source
- Based on: Current server.js functionality
- Key sections/functions:
  - GET / - Hello World response (maintaining backward compatibility)

**src/middleware/errorHandler.js** - Error Handling Middleware
- Content type: source
- Based on: Express error handling best practices
- Key sections/functions:
  - Centralized error handler
  - Error logging
  - Client-safe error responses

**src/middleware/requestLogger.js** - Request Logging Middleware
- Content type: source
- Based on: Morgan/Winston integration patterns
- Key sections/functions:
  - HTTP request logging
  - Winston stream integration

**src/config/index.js** - Configuration Module
- Content type: configuration
- Based on: dotenv patterns
- Key sections/functions:
  - Environment variable loading
  - Configuration validation
  - Exported config object

**src/utils/logger.js** - Winston Logger
- Content type: utility
- Based on: Winston best practices
- Key sections/functions:
  - Logger creation with custom levels
  - Console transport (development)
  - File transports (combined.log, error.log)
  - Log rotation configuration

**ecosystem.config.js** - PM2 Configuration
- Content type: configuration
- Based on: PM2 ecosystem file documentation
- Key sections/functions:
  - Application definition
  - Cluster mode configuration
  - Environment-specific settings
  - Log file configuration

#### Files to Modify Detail

**server.js** - Server Entry Point
- Sections to update: Entire file
- New content to add:
  - Import Express app from src/app.js
  - Import configuration from src/config
  - Import logger from src/utils/logger
  - Graceful shutdown handler
- Content to remove:
  - Native http module usage
  - Inline request handler
- Refactoring needed: Complete rewrite as Express server bootstrap

**package.json** - Package Manifest
- Sections to update:
  - "main": Change from "index.js" to "server.js"
  - "scripts": Add start, dev, and PM2 scripts
  - "dependencies": Add production dependencies
  - "devDependencies": Add development dependencies
- New content to add:
  - npm scripts for different environments
  - All required dependencies with versions
- Content to remove: None

**README.md** - Documentation
- Sections to update: Entire content
- New content to add:
  - Project description
  - Prerequisites
  - Installation instructions
  - Available scripts
  - Project structure
  - Environment configuration
  - Deployment instructions
- Content to remove: "Do not touch!" warning (outdated for new implementation)

#### Configuration and Documentation Updates

**Configuration changes:**
- `.env` / `.env.example`: Define PORT, NODE_ENV, LOG_LEVEL variables
- `ecosystem.config.js`: Configure PM2 cluster mode and environment settings
- Impact: Application behavior controlled via environment variables

**Documentation updates:**
- `README.md`: Complete architecture documentation, setup guide, and usage instructions
- Cross-references to update: None (new documentation structure)

#### Cross-File Dependencies

**Import/reference updates required:**
- `server.js` imports from `src/app.js`, `src/config`, `src/utils/logger`
- `src/app.js` imports from `src/routes`, `src/middleware`, `src/utils/logger`
- `src/routes/index.js` imports from individual route files
- `src/middleware/requestLogger.js` imports from `src/utils/logger`
- `src/middleware/errorHandler.js` imports from `src/utils/logger`
- `src/config/index.js` loads from `.env` via dotenv

**Configuration sync requirements:**
- Environment variables must be loaded before any module access
- Logger must be initialized before middleware that uses it

**Documentation consistency needs:**
- README.md must document all environment variables
- README.md must document all npm scripts

## 0.4 Dependency Inventory

#### Key Private and Public Packages

#### Production Dependencies

| Registry | Package Name | Version | Purpose |
|----------|--------------|---------|---------|
| npm | express | ^4.21.0 | Web application framework (using v4.x for broader ecosystem compatibility; v5.x optional) |
| npm | dotenv | ^16.4.5 | Environment variable management from .env files |
| npm | winston | ^3.17.0 | Structured logging with multiple transports |
| npm | winston-daily-rotate-file | ^5.0.0 | Log file rotation for Winston |
| npm | morgan | ^1.10.0 | HTTP request logger middleware for Express |
| npm | helmet | ^8.0.0 | Security HTTP headers middleware |
| npm | cors | ^2.8.5 | Cross-Origin Resource Sharing middleware |
| npm | compression | ^1.7.5 | Response compression middleware |

#### Development Dependencies

| Registry | Package Name | Version | Purpose |
|----------|--------------|---------|---------|
| npm | nodemon | ^3.1.7 | Auto-restart server during development |

#### Global Dependencies (for production deployment)

| Registry | Package Name | Version | Purpose |
|----------|--------------|---------|---------|
| npm | pm2 | ^5.4.3 | Production process manager with clustering |

#### Dependency Updates

#### New Dependencies to Add

**Production dependencies:**
- `express@^4.21.0` - Mature, stable Express.js framework with extensive middleware ecosystem
- `dotenv@^16.4.5` - Industry-standard environment variable management
- `winston@^3.17.0` - Most popular Node.js logging library with excellent flexibility
- `winston-daily-rotate-file@^5.0.0` - Automatic log rotation to manage disk space
- `morgan@^1.10.0` - HTTP request logging middleware that integrates with Winston
- `helmet@^8.0.0` - Secures Express apps by setting various HTTP headers
- `cors@^2.8.5` - Enables Cross-Origin Resource Sharing for API access
- `compression@^1.7.5` - Gzip compression for improved response times

**Development dependencies:**
- `nodemon@^3.1.7` - Development utility for automatic server restart on file changes

**Global tools:**
- `pm2@^5.4.3` - Production process manager (installed globally on deployment servers)

#### Dependencies to Update
- None (project currently has no dependencies)

#### Dependencies to Remove
- None (project currently has no dependencies)

#### Import/Reference Updates

**Files requiring import updates:**

| File | Imports to Add |
|------|----------------|
| `server.js` | `./src/app`, `./src/config`, `./src/utils/logger` |
| `src/app.js` | `express`, `helmet`, `cors`, `compression`, `morgan`, `./routes`, `./middleware`, `./utils/logger` |
| `src/routes/index.js` | `express` (Router), `./health.routes`, `./api.routes` |
| `src/routes/*.js` | `express` (Router) |
| `src/middleware/errorHandler.js` | `../utils/logger` |
| `src/middleware/requestLogger.js` | `morgan`, `../utils/logger` |
| `src/config/index.js` | `dotenv`, `path` |
| `src/utils/logger.js` | `winston`, `winston-daily-rotate-file`, `path` |

**Import transformation rules:**

Current (native http):
```javascript
const http = require('http');
```

New (Express with dependencies):
```javascript
const express = require('express');
const app = require('./src/app');
const config = require('./src/config');
```

Apply to: `server.js`, `src/app.js`, all route and middleware files

## 0.5 Implementation Design

#### Technical Approach

**Primary objectives with implementation approach:**

- **Achieve Express.js integration** by creating a modular application architecture with clear separation between server bootstrapping (`server.js`) and application configuration (`src/app.js`), enabling testability and reusability
- **Achieve routing capability** by implementing Express Router pattern with feature-based route modules aggregated through an index router, supporting clean URL namespacing
- **Achieve middleware functionality** by building a layered middleware pipeline that handles security (helmet), logging (morgan), body parsing, compression, CORS, and error handling in proper order
- **Achieve environment configuration** by using dotenv to load environment-specific variables with validation and sensible defaults, supporting development and production environments
- **Achieve logging capability** by configuring Winston logger with console transport for development visibility and file transports with rotation for production persistence
- **Achieve production deployment** by creating PM2 ecosystem configuration with cluster mode for multi-core utilization, automatic restart policies, and environment-specific settings

**Logical implementation flow:**

- **First**, establish the configuration foundation by creating `.env`, `src/config/index.js`, and loading environment variables at application startup
- **Next**, build the logging infrastructure by creating `src/utils/logger.js` with Winston configuration before any modules need to log
- **Then**, create the Express application in `src/app.js` with middleware pipeline configuration
- **Following that**, implement route modules in `src/routes/` with health checks and API endpoints
- **After routes**, create error handling middleware in `src/middleware/` for centralized error management
- **Finally**, update `server.js` to bootstrap the Express application with graceful shutdown handling and create PM2 configuration for production deployment

#### Component Impact Analysis

**Direct modifications required:**
- **server.js**: Complete refactor from native http to Express app consumer with graceful shutdown
- **package.json**: Update with dependencies, scripts, and corrected entry point

**Indirect impacts and dependencies:**
- **README.md**: Requires complete rewrite to document new architecture and usage
- **Git configuration**: Requires `.gitignore` to exclude sensitive files and logs

**New components introduction:**

| Component | Type | Responsibility | Rationale |
|-----------|------|----------------|-----------|
| `src/app.js` | Application Factory | Express app setup and middleware configuration | Separation of app config from server bootstrap enables testing |
| `src/routes/*` | Route Modules | HTTP endpoint definitions | Modular routing enables feature-based organization |
| `src/middleware/*` | Middleware Functions | Request/response processing | Reusable cross-cutting concerns |
| `src/config/index.js` | Configuration Module | Environment variable management | Centralized config with validation |
| `src/utils/logger.js` | Logger Instance | Structured logging | Consistent logging across application |
| `ecosystem.config.js` | PM2 Configuration | Production process management | Production-grade deployment |

#### Architecture Diagram

```mermaid
graph TB
    subgraph "Entry Point"
        SERVER[server.js]
    end
    
    subgraph "Application Layer"
        APP[src/app.js]
    end
    
    subgraph "Middleware Pipeline"
        HELMET[helmet]
        CORS[cors]
        COMPRESS[compression]
        BODYPARSE[body-parser]
        MORGAN[morgan/requestLogger]
        ERRORH[errorHandler]
    end
    
    subgraph "Routes"
        ROUTES[src/routes/index.js]
        HEALTH[health.routes.js]
        API[api.routes.js]
    end
    
    subgraph "Configuration"
        CONFIG[src/config/index.js]
        ENV[.env]
    end
    
    subgraph "Utilities"
        LOGGER[src/utils/logger.js]
    end
    
    subgraph "Production"
        PM2[ecosystem.config.js]
    end
    
    SERVER --> APP
    SERVER --> CONFIG
    SERVER --> LOGGER
    
    APP --> HELMET
    HELMET --> CORS
    CORS --> COMPRESS
    COMPRESS --> BODYPARSE
    BODYPARSE --> MORGAN
    MORGAN --> ROUTES
    ROUTES --> HEALTH
    ROUTES --> API
    APP --> ERRORH
    
    CONFIG --> ENV
    MORGAN --> LOGGER
    ERRORH --> LOGGER
    
    PM2 --> SERVER
```

#### Critical Implementation Details

**Design patterns to be employed:**
- **Factory Pattern**: `src/app.js` creates and configures Express application
- **Module Pattern**: Each route and middleware module exports single responsibility functions
- **Singleton Pattern**: Logger instance shared across application
- **Middleware Chain Pattern**: Express middleware pipeline for request processing

**Key algorithms or approaches:**
- **Environment Loading**: dotenv loads `.env` file before any config access
- **Middleware Ordering**: Security middleware → Body parsing → Logging → Routes → Error handling
- **Graceful Shutdown**: SIGTERM/SIGINT handlers for clean process termination

**Integration strategies between components:**
- Routes import from middleware and utils via relative paths
- Configuration module provides centralized access to environment variables
- Logger is imported directly where needed for consistent logging

**Error handling and edge case considerations:**
- Centralized error handler catches all unhandled errors
- Async route handlers properly forward errors to Express error middleware
- Missing environment variables handled with sensible defaults
- 404 handling for undefined routes
- Validation of required environment variables at startup

**Performance considerations:**
- Response compression enabled via compression middleware
- PM2 cluster mode utilizes all CPU cores
- Log file rotation prevents disk space exhaustion

**Security considerations:**
- Helmet middleware sets security headers (CSP, HSTS, etc.)
- CORS configured for appropriate origins
- Environment variables keep secrets out of code
- `.env` files excluded from version control

## 0.6 Scope Boundaries

#### Exhaustively In Scope

**Source code changes:**
- `server.js` - Refactor to Express server bootstrap
- `src/app.js` - Create Express application factory
- `src/routes/*.js` - Create all route modules
- `src/middleware/*.js` - Create all middleware modules
- `src/config/*.js` - Create configuration modules
- `src/utils/*.js` - Create utility modules (logger)

**Configuration updates:**
- `package.json` - Dependencies, scripts, metadata
- `.env` - Development environment variables
- `.env.example` - Environment variables template
- `ecosystem.config.js` - PM2 production configuration
- `.gitignore` - Git exclusion rules

**Documentation updates:**
- `README.md` - Complete project documentation

**Build/deployment:**
- `ecosystem.config.js` - PM2 ecosystem configuration
- npm scripts for start, dev, and production modes

**Directory structure creation:**
- `src/` - Source code directory
- `src/routes/` - Route modules
- `src/middleware/` - Middleware modules
- `src/config/` - Configuration modules
- `src/utils/` - Utility modules
- `logs/` - Log file directory

#### Explicitly Out of Scope

**Database integration:**
- No database connection or ORM setup
- No data persistence layer
- No database migration system

**Authentication and authorization:**
- No user authentication system
- No JWT or session management
- No role-based access control

**Testing infrastructure:**
- No unit test setup (Jest, Mocha)
- No integration test framework
- No test coverage configuration
- No CI/CD test pipeline

**API documentation:**
- No Swagger/OpenAPI specification
- No API documentation generation
- No Postman collection

**Advanced deployment:**
- No Docker containerization
- No Kubernetes manifests
- No cloud-specific deployment configurations (AWS, GCP, Azure)
- No reverse proxy configuration (Nginx, HAProxy)

**Additional features not mentioned:**
- No rate limiting implementation
- No request validation (Joi, express-validator)
- No caching layer (Redis)
- No WebSocket support
- No GraphQL implementation
- No TypeScript conversion

**Performance optimizations beyond requirements:**
- No APM integration (New Relic, DataDog)
- No custom performance monitoring
- No load testing configuration

**Refactoring unrelated to core objectives:**
- No code splitting beyond Express modularization
- No microservices architecture

**Future enhancements not part of current request:**
- No versioned API endpoints (v1, v2)
- No internationalization (i18n)
- No feature flags system

**Items explicitly excluded by user instructions:**
- None specified by user

## 0.7 Execution Parameters

#### Special Execution Instructions

**Process-specific requirements:**
- Code follows Express.js v4.x conventions for maximum ecosystem compatibility
- CommonJS module system used (matching existing project style)
- All middleware properly ordered in pipeline
- Graceful shutdown must be implemented for PM2 zero-downtime reloads

**Tools and platforms:**
- **npm**: Package management and script execution
- **Node.js 18+**: Runtime environment (minimum version for modern Express)
- **PM2**: Production process manager (installed globally on production servers)
- **nodemon**: Development auto-restart utility

**Quality and style requirements:**
- Consistent code formatting
- Clear, descriptive variable and function names
- JSDoc comments for exported functions
- Error messages should be informative but not expose internals

**npm scripts to implement:**
```json
{
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "pm2:start": "pm2 start ecosystem.config.js",
    "pm2:stop": "pm2 stop ecosystem.config.js",
    "pm2:restart": "pm2 restart ecosystem.config.js",
    "pm2:logs": "pm2 logs"
  }
}
```

**Deployment considerations:**
- PM2 should be installed globally on production servers
- Environment variables should be set via PM2 ecosystem config in production
- Log rotation configured to prevent disk exhaustion
- Health endpoint available for load balancer checks

#### Constraints and Boundaries

**Technical constraints:**
- Must use CommonJS (`require`/`module.exports`) to match existing project
- Must maintain backward compatibility with GET / endpoint returning "Hello, World!"
- Port should default to 3000 if not specified in environment
- Node.js version 18 or higher required

**Process constraints:**
- Install dependencies with npm (not yarn or pnpm) to maintain consistency
- Do not modify or delete package-lock.json during development
- All new directories must be created before files are added to them

**Output constraints:**
- Logs should be JSON formatted in production for parsing
- Console logs should be human-readable in development
- Error responses should not expose stack traces in production

**Compatibility requirements:**
- Express 4.x chosen for broad middleware ecosystem compatibility
- Can upgrade to Express 5.x if user explicitly requests modern features
- All middleware must be compatible with chosen Express version

**Environment variable requirements:**
| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| PORT | No | 3000 | Server port number |
| NODE_ENV | No | development | Environment identifier |
| LOG_LEVEL | No | info | Winston log level |

## 0.8 Rules

#### Task-Specific Rules and Requirements

**Module System:**
- Use CommonJS module syntax (`require`/`module.exports`) throughout
- Do not mix CommonJS and ES Modules in the same project

**File Organization:**
- All source code must reside in `src/` directory
- Entry point `server.js` remains at project root
- Configuration files (ecosystem.config.js, .env) remain at project root

**Express Application Patterns:**
- Separate Express app creation from server listening
- Mount all routes through the main router in `src/routes/index.js`
- Apply error-handling middleware last in the middleware chain
- Use `express.Router()` for modular route definitions

**Middleware Ordering (Mandatory):**
1. Security headers (helmet)
2. CORS configuration
3. Compression
4. Body parsing (express.json, express.urlencoded)
5. Request logging (morgan)
6. Application routes
7. 404 handler
8. Error handler

**Logging Standards:**
- Use Winston logger instance from `src/utils/logger.js`
- Never use `console.log` in production code
- Log levels: error, warn, info, http, debug
- Include timestamp in all log entries
- Separate error logs into dedicated file

**Environment Configuration:**
- Load dotenv at the very start of application entry
- Validate required environment variables at startup
- Provide sensible defaults for optional variables
- Never commit `.env` files to version control

**Error Handling:**
- All async route handlers must catch and forward errors
- Centralized error handler must log all errors
- Production errors must not expose stack traces to clients
- Development errors should include full details

**Security Practices:**
- Apply helmet middleware with secure defaults
- Configure CORS appropriately (not wildcard * in production)
- Keep sensitive data in environment variables
- Validate all user input at route handlers

**PM2 Configuration:**
- Use cluster mode in production
- Configure proper restart strategies
- Set appropriate memory limits
- Define environment-specific configurations

**Code Quality:**
- Consistent 2-space indentation
- Use meaningful variable names
- Add JSDoc comments for exported functions
- Keep functions focused and single-purpose

**Documentation Requirements:**
- README must include all npm scripts
- README must document all environment variables
- README must include project structure overview
- README must include getting started instructions

## 0.9 References

#### Repository Files Analyzed

| File Path | Analysis Purpose | Key Findings |
|-----------|------------------|--------------|
| `server.js` | Current implementation review | Basic HTTP server using native `http` module, listens on port 3000, returns "Hello, World!" |
| `package.json` | Dependency and configuration analysis | No dependencies, main entry point incorrectly set to index.js, version 1.0.0 |
| `README.md` | Documentation review | Contains "test project for backprop integration. Do not touch!" warning |
| `package-lock.json` | Lock file analysis | Empty/minimal, will be regenerated after dependency installation |
| Root directory (`/`) | Project structure analysis | Flat structure with only 4 files at root level |

#### Folders Searched

| Folder Path | Search Purpose | Contents Found |
|-------------|----------------|----------------|
| `/` (root) | Complete repository structure | server.js, package.json, package-lock.json, README.md |

#### External Research Sources

**Express.js Best Practices:**
- DEV Community: Best Practices for Structuring an Express.js Project (February 2025)
- LogRocket Blog: Organizing your Express.js project structure for better productivity (June 2024)
- Treblle: How to structure an Express.js REST API with best practices
- GeeksforGeeks: Structure my Application in Express.js (October 2025)

**PM2 Deployment Configuration:**
- PM2 Official Documentation: Ecosystem File (pm2.keymetrics.io)
- PM2 Official Documentation: Environment Variables
- PM2 Official Documentation: Deployment
- DEV Community: How to Configure PM2 the right way (November 2022)
- Medium: Deploying a Node.js Project with PM2 in Production Mode (September 2024)

**Winston Logger Best Practices:**
- Better Stack Community: A Complete Guide to Winston Logging in Node.js
- GitHub: winstonjs/winston - Official documentation
- Stackify: Winston Logger Ultimate Tutorial: Best Practices (April 2024)
- SitePoint: Logging Made Easy: A Beginner's Guide to Winston in Node.js (March 2024)

**dotenv Environment Configuration:**
- GitHub: motdotla/dotenv - Official repository
- npm: dotenv package documentation
- Medium: Managing Environment Variables in Node.js Using the dotenv Package (September 2024)
- Stack Abuse: Managing Environment Variables in Node.js with dotenv (August 2023)

**Express.js Version Information:**
- npm: express package - Latest version 5.2.1 (confirmed)
- Express.js Blog: Express@5.1.0 Now the Default on npm (March 2025)
- GitHub: expressjs/express releases

#### Attachments Provided

No attachments were provided by the user for this task.

#### Figma Screens Provided

No Figma screens or URLs were provided by the user for this task.


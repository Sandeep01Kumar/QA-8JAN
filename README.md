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
    │   └── requestLogger.js  # HTTP request logging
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
┌─────────────────────────────────────────────────────┐
│              Middleware Pipeline                     │
├─────────────────────────────────────────────────────┤
│  1. Helmet (Security Headers)                       │
│  2. CORS (Cross-Origin Resource Sharing)            │
│  3. Compression (Response Gzip)                     │
│  4. Body Parser (JSON/URL-encoded)                  │
│  5. Request Logger (Morgan + Winston)               │
└────────────────────────┬────────────────────────────┘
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

### Example `.env` file

```bash
# Server Configuration
PORT=3000

# Environment
NODE_ENV=development

# Logging
LOG_LEVEL=info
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

## Security Features

The application implements several security best practices:

- **Helmet**: Sets various HTTP headers for security (CSP, HSTS, X-Frame-Options, etc.)
- **CORS**: Configurable Cross-Origin Resource Sharing
- **Environment Variables**: Sensitive configuration kept out of code
- **Error Handling**: Production errors don't expose internal details

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the ISC License.

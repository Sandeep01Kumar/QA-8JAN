/**
 * PM2 Ecosystem Configuration File
 * 
 * This file configures PM2 process manager for production-grade deployment
 * of the Express.js application with cluster mode, automatic restarts,
 * and environment-specific settings.
 * 
 * Usage:
 *   Development: pm2 start ecosystem.config.js
 *   Production:  pm2 start ecosystem.config.js --env production
 *   Stop:        pm2 stop ecosystem.config.js
 *   Restart:     pm2 restart ecosystem.config.js (zero-downtime reload)
 *   Logs:        pm2 logs
 *   Monitor:     pm2 monit
 * 
 * @see https://pm2.keymetrics.io/docs/usage/application-declaration/
 */

module.exports = {
  apps: [
    {
      /**
       * Application name for PM2 process identification
       * Used in pm2 list, pm2 logs, and pm2 restart commands
       */
      name: 'hello-world',

      /**
       * Entry point script to execute
       * This is the main server file that bootstraps the Express application
       */
      script: 'server.js',

      /**
       * Number of instances to spawn in cluster mode
       * 'max' = spawn one instance per available CPU core
       * Can also be a specific number: 2, 4, etc.
       */
      instances: 'max',

      /**
       * Execution mode for the application
       * 'cluster' = enables Node.js cluster module for multi-core utilization
       * 'fork' = runs as a single process (default)
       */
      exec_mode: 'cluster',

      /**
       * Automatically restart the application if it crashes
       * Essential for production stability
       */
      autorestart: true,

      /**
       * Watch for file changes and restart
       * Disabled in production to prevent unintended restarts
       * Enable for development if needed: watch: ['src', 'server.js']
       */
      watch: false,

      /**
       * Directories/files to ignore when watch is enabled
       * Prevents restart loops from log files, node_modules, etc.
       */
      ignore_watch: [
        'node_modules',
        'logs',
        '.git',
        '*.log'
      ],

      /**
       * Maximum memory threshold before automatic restart
       * Prevents memory leaks from consuming all system memory
       */
      max_memory_restart: '1G',

      /**
       * Minimum uptime before considering the app as started successfully
       * Prevents restart loops if app crashes immediately after start
       */
      min_uptime: '10s',

      /**
       * Maximum number of restart attempts within min_uptime window
       * After exceeding this, PM2 will stop trying to restart
       */
      max_restarts: 10,

      /**
       * Time to wait before restarting a crashed app
       * Prevents rapid restart loops
       */
      restart_delay: 4000,

      /**
       * Time in milliseconds to wait for graceful shutdown
       * Allows the application to finish processing requests before stopping
       * Critical for zero-downtime reloads
       */
      kill_timeout: 5000,

      /**
       * Time to wait for application to listen on port
       * Gives the app time to initialize before considering it started
       */
      listen_timeout: 8000,

      /**
       * Wait for the process to call process.send('ready')
       * Enables graceful start for applications that need initialization time
       * Set to true if using app.listen() callback to signal readiness
       */
      wait_ready: false,

      /**
       * Combined output log file path (stdout + stderr)
       */
      log_file: 'logs/combined.log',

      /**
       * Error log file path (stderr only)
       */
      error_file: 'logs/error.log',

      /**
       * Output log file path (stdout only)
       */
      out_file: 'logs/out.log',

      /**
       * Merge logs from all cluster instances into single files
       * When true, all instances write to the same log files
       * When false, each instance gets its own log file with instance ID suffix
       */
      merge_logs: true,

      /**
       * Prefix log entries with timestamps
       * Provides timing information for debugging and monitoring
       */
      time: true,

      /**
       * Date format for log timestamps
       * Uses moment.js format string
       */
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',

      /**
       * Unique instance identifier variable name
       * Accessible via process.env.NODE_APP_INSTANCE in the application
       * Useful for cluster-aware operations
       */
      instance_var: 'NODE_APP_INSTANCE',

      /**
       * Enable source map support for better stack traces
       * Useful when using transpiled code (TypeScript, Babel)
       */
      source_map_support: true,

      /**
       * Development environment variables
       * Applied by default when running: pm2 start ecosystem.config.js
       */
      env: {
        NODE_ENV: 'development',
        PORT: 3000,
        LOG_LEVEL: 'debug'
      },

      /**
       * Production environment variables
       * Applied when running: pm2 start ecosystem.config.js --env production
       */
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000,
        LOG_LEVEL: 'info'
      },

      /**
       * Staging environment variables
       * Applied when running: pm2 start ecosystem.config.js --env staging
       */
      env_staging: {
        NODE_ENV: 'staging',
        PORT: 3000,
        LOG_LEVEL: 'debug'
      }
    }
  ],

  /**
   * Deployment configuration for remote servers
   * Enables pm2 deploy command for automated deployments
   * 
   * Usage:
   *   Setup:  pm2 deploy ecosystem.config.js production setup
   *   Deploy: pm2 deploy ecosystem.config.js production
   * 
   * Note: Configure these settings based on your server infrastructure
   * Uncomment and modify as needed for your deployment workflow
   */
  // deploy: {
  //   production: {
  //     user: 'deploy',
  //     host: ['production-server.example.com'],
  //     ref: 'origin/main',
  //     repo: 'git@github.com:username/hello-world.git',
  //     path: '/var/www/hello-world',
  //     'pre-deploy-local': '',
  //     'post-deploy': 'npm install && pm2 reload ecosystem.config.js --env production',
  //     'pre-setup': '',
  //     env: {
  //       NODE_ENV: 'production'
  //     }
  //   },
  //   staging: {
  //     user: 'deploy',
  //     host: ['staging-server.example.com'],
  //     ref: 'origin/develop',
  //     repo: 'git@github.com:username/hello-world.git',
  //     path: '/var/www/hello-world-staging',
  //     'post-deploy': 'npm install && pm2 reload ecosystem.config.js --env staging',
  //     env: {
  //       NODE_ENV: 'staging'
  //     }
  //   }
  // }
};

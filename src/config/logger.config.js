/**
 * Winston Logger Configuration Settings
 * 
 * Centralized configuration module for the application's logging infrastructure.
 * Defines log levels hierarchy, timestamp formats, transport configurations for
 * console and file outputs, and file rotation settings.
 * 
 * This configuration is consumed by src/utils/logger.js to create the Winston
 * logger instance with consistent behavior across environments.
 * 
 * @module src/config/logger.config
 */

'use strict';

const path = require('path');

/**
 * Custom log levels for Winston logger
 * Following npm logging levels convention with addition of 'http' level
 * for request logging via Morgan integration.
 * 
 * Priority levels (lower number = higher priority):
 * - error: 0 - Critical errors that require immediate attention
 * - warn: 1 - Warning conditions that should be reviewed
 * - info: 2 - Informational messages about application state
 * - http: 3 - HTTP request logging for debugging/audit
 * - debug: 4 - Detailed debugging information
 */
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4
};

/**
 * Color mappings for console output
 * Used by Winston's colorize format for human-readable development logs
 * 
 * Color assignments:
 * - error: red - Attention-grabbing for critical issues
 * - warn: yellow - Cautionary warning indicator
 * - info: green - Normal operation confirmation
 * - http: magenta - Distinguishes HTTP traffic from other logs
 * - debug: blue - Developer-focused debugging information
 */
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'blue'
};

/**
 * Timestamp format string for log entries
 * Uses moment.js/dayjs compatible format for Winston's timestamp format
 * Format: YYYY-MM-DD HH:mm:ss (24-hour format with leading zeros)
 * 
 * Example output: "2025-01-08 14:30:45"
 */
const timestampFormat = 'YYYY-MM-DD HH:mm:ss';

/**
 * File transport configuration for Winston
 * Defines settings for log file storage and rotation using winston-daily-rotate-file
 * 
 * Properties:
 * - logsDir: Absolute path to logs directory (process.cwd()/logs)
 * - combined: Configuration for combined log file (all levels)
 * - error: Configuration for error-only log file
 * 
 * Rotation settings:
 * - Daily rotation based on date pattern
 * - Maximum file size of 20MB before rotation
 * - Retention periods: 14 days for combined, 30 days for errors
 */
const fileTransportConfig = {
  /**
   * Absolute path to the logs directory
   * Uses process.cwd() to ensure correct path resolution regardless of
   * where the application is started from
   */
  logsDir: path.join(process.cwd(), 'logs'),

  /**
   * Combined log file configuration
   * Captures all log levels for comprehensive application monitoring
   */
  combined: {
    filename: 'combined-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    maxSize: '20m',
    maxFiles: '14d',
    zippedArchive: true
  },

  /**
   * Error log file configuration
   * Captures only error-level logs for focused issue tracking
   * Longer retention (30 days) for error investigation purposes
   */
  error: {
    filename: 'error-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    maxSize: '20m',
    maxFiles: '30d',
    zippedArchive: true
  }
};

/**
 * Format configuration for different environments
 * Defines how log entries should be formatted based on runtime environment
 * 
 * Development: Human-readable, colorized output for console debugging
 * Production: JSON format for log parsing, aggregation, and monitoring tools
 * 
 * Both formats include:
 * - Timestamp using configured timestampFormat
 * - Log level indicator
 * - Log message and metadata
 */
const formatConfig = {
  /**
   * Development format configuration
   * Optimized for human readability during local development
   * 
   * Features:
   * - Colorized output based on log level
   * - Simple, single-line format
   * - Timestamp prefix for temporal context
   * - Aligned log level for consistent output
   */
  development: {
    colorize: true,
    prettyPrint: true,
    simple: true,
    align: true,
    timestampFormat: timestampFormat
  },

  /**
   * Production format configuration
   * Optimized for machine parsing and log aggregation systems
   * 
   * Features:
   * - JSON structured format
   * - No color codes (cleaner logs)
   * - Timestamp included in JSON object
   * - Compatible with ELK stack, CloudWatch, DataDog, etc.
   */
  production: {
    colorize: false,
    json: true,
    prettyPrint: false,
    timestampFormat: timestampFormat
  }
};

/**
 * Export all logger configuration objects
 * These are consumed by src/utils/logger.js to create the Winston logger instance
 * 
 * Exports:
 * - levels: Custom log level definitions
 * - colors: Console color mappings for each level
 * - timestampFormat: Standard timestamp format string
 * - fileTransportConfig: File transport and rotation settings
 * - formatConfig: Environment-specific format options
 */
module.exports = {
  levels,
  colors,
  timestampFormat,
  fileTransportConfig,
  formatConfig
};

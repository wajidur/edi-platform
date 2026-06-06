/**
 * EDI Platform - Main Entry Point
 * Phase 1: Foundation Setup
 */

import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      singleLine: false,
    },
  },
});

logger.info('🚀 EDI Platform starting...');
logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
logger.info('Phase 1: Foundation & Core Parser');

// TODO: Initialize components in order:
// 1. Database connection
// 2. Message queue
// 3. Parser registry
// 4. Express server
// 5. API routes

export { logger };

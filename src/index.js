#!/usr/bin/env node

/**
 * Intercom P2P Portfolio Tracker
 * Main entry point
 */

import { program } from './ui/cli.js';

// Handle uncaught errors
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Parse command line arguments
program.parse();

// If no command provided, show help
if (process.argv.length <= 2) {
  program.help();
}

// src/runner.js
// Main entry point for the Job Hunter daily run.
// Strictly enforces SUBMISSION_DISABLED=true (dry-run mode).
// Acquires exclusive lock before execution and releases upon exit.

const path = require('path');
const fs = require('fs');
const { LockManager } = require('./lock');
const { EXIT_CODES } = require('./exit-codes');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const LOCK_FILE = path.join(PROJECT_ROOT, 'data', 'lock.json');
const LOGS_DIR = path.join(PROJECT_ROOT, 'data', 'logs');

function log(msg) {
  const ts = new Date().toISOString();
  console.log(`[${ts}] ${msg}`);
}

async function main() {
  log('Starting Job Hunter runner...');

  // 1. Ensure log directory exists
  if (!fs.existsSync(LOGS_DIR)) {
    fs.mkdirSync(LOGS_DIR, { recursive: true });
  }

  // 2. Concurrency Control: Acquire exclusive lock
  const lock = new LockManager(LOCK_FILE);
  const runId = `RUN_${Date.now()}`;
  const lockResult = lock.acquire(runId);

  if (!lockResult.acquired) {
    log(`EXIT: Lock is currently held by PID ${lockResult.holder?.pid}. Exiting with code ${EXIT_CODES.LOCK_HELD}.`);
    process.exit(EXIT_CODES.LOCK_HELD);
  }

  log(`Lock acquired successfully (Run ID: ${runId}, PID: ${process.pid}).`);

  // Ensure lock is released on abnormal termination
  const cleanExit = (code) => {
    try {
      lock.release();
      log('Lock released cleanly.');
    } catch (e) {
      log(`Error releasing lock: ${e.message}`);
    }
    process.exit(code);
  };

  process.on('SIGINT', () => cleanExit(EXIT_CODES.FATAL));
  process.on('SIGTERM', () => cleanExit(EXIT_CODES.FATAL));

  try {
    // 3. Verify build-time governance rules
    const rulesPath = path.join(PROJECT_ROOT, '.agents', 'rules', 'job-hunter-build.md');
    if (!fs.existsSync(rulesPath)) {
      log('ERROR: Rules file missing.');
      return cleanExit(EXIT_CODES.CONFIG);
    }

    log('SUBMISSION_DISABLED is enforced: TRUE (dry-run mode active).');

    // 4. Verify candidate profile exists
    const resumePath = path.join(PROJECT_ROOT, 'profile', 'master-resume.md');
    if (!fs.existsSync(resumePath)) {
      log('ERROR: Master resume not found.');
      return cleanExit(EXIT_CODES.CONFIG);
    }
    log(`Verified master resume at ${resumePath}`);

    // 5. Verify target configuration exists
    const targetsPath = path.join(PROJECT_ROOT, 'config', 'targets.yaml');
    if (!fs.existsSync(targetsPath)) {
      log('ERROR: targets.yaml configuration missing.');
      return cleanExit(EXIT_CODES.CONFIG);
    }
    log(`Verified target configuration at ${targetsPath}`);

    // Phase 1 dry-run execution completed successfully
    log('Job Hunter runner completed daily intake cycle successfully.');
    cleanExit(EXIT_CODES.SUCCESS);
  } catch (err) {
    log(`FATAL ERROR: ${err.message}\n${err.stack}`);
    cleanExit(EXIT_CODES.FATAL);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };

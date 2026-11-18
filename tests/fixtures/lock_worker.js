// tests/fixtures/lock_worker.js
// Worker process for lock concurrency testing.

const path = require('path');
const { LockManager } = require('../../src/lock');
const { EXIT_CODES } = require('../../src/exit-codes');

const lockPath = path.join(__dirname, '..', '..', 'data', 'test_concurrency.lock');
const holdMs = parseInt(process.argv[2] || '2000', 10);
const runId = process.argv[3] || `WORKER_${process.pid}`;

const manager = new LockManager(lockPath);
const res = manager.acquire(runId);

if (!res.acquired) {
  console.log(`WORKER_${process.pid}: LOCK_HELD by PID ${res.holder.pid}`);
  process.exit(EXIT_CODES.LOCK_HELD); // Exit code 3
}

console.log(`WORKER_${process.pid}: LOCK_ACQUIRED`);

setTimeout(() => {
  manager.release();
  console.log(`WORKER_${process.pid}: LOCK_RELEASED`);
  process.exit(EXIT_CODES.SUCCESS); // Exit code 0
}, holdMs);

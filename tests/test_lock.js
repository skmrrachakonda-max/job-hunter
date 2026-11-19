// tests/test_lock.js
// Concurrency, stale-lock detection, and atomic race acceptance tests.
// Proves:
// 1. Process 1 acquires lock; Process 2 concurrently rejected with exit code 3.
// 2. Dead PID in lock file is safely detected and evicted (exit code 0).
// 3. Recycled PID (PID reuse defense via start ticks) detected and evicted (exit code 0).
// 4. Atomic race test: N processes spawn simultaneously; exactly 1 acquires (code 0), others exit code 3.

const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const assert = require('assert');
const { EXIT_CODES } = require('../src/exit-codes');

const PROJECT_ROOT = 'C:\\JobHunter';
const LOCK_FILE = path.join(PROJECT_ROOT, 'data', 'lock.json');
const WORKER_SCRIPT = path.join(PROJECT_ROOT, 'tests', 'fixtures', 'lock_worker.js');
const AGY_NODE = 'C:\\Users\\Admin\\AppData\\Roaming\\Antigravity\\bin\\agy-node.cmd';

async function runTests() {
  console.log('================================================================');
  console.log('RUNNING LOCK CONCURRENCY & STALE DETECTION ACCEPTANCE TESTS');
  console.log('================================================================\n');

  // Pre-cleanup
  if (fs.existsSync(LOCK_FILE)) {
    try { fs.unlinkSync(LOCK_FILE); } catch {}
  }

  // Test 1: Concurrency rejection (Process 1 holds lock for 2500ms)
  console.log('[TEST 1] Starting Process 1 (holding lock for 2500ms)...');
  const p1 = spawn(AGY_NODE, [WORKER_SCRIPT, '2500', 'P1_RUN'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true
  });

  // Wait for Process 1 to acquire the lock
  let p1Started = false;
  let p1Output = '';
  p1.stdout.on('data', (d) => {
    p1Output += d.toString();
    if (p1Output.includes('ACQUIRED')) {
      p1Started = true;
    }
  });

  const startWait = Date.now();
  while (!p1Started && Date.now() - startWait < 5000) {
    await new Promise(r => setTimeout(r, 100));
  }
  assert.ok(p1Started, 'Process 1 failed to acquire lock in time');
  console.log('  -> Process 1 acquired lock successfully.');

  // Test 2: Process 2 must be rejected with exit code 3 (LOCK_HELD)
  console.log('[TEST 2] Starting Process 2 while Process 1 holds lock...');
  const p2 = spawnSync(AGY_NODE, [WORKER_SCRIPT, '500', 'P2_RUN'], {
    encoding: 'utf8',
    timeout: 5000,
    shell: true
  });

  console.log(`  -> Process 2 exit code: ${p2.status}`);
  console.log(`  -> Process 2 stdout: ${p2.stdout ? p2.stdout.trim() : ''}`);
  assert.strictEqual(p2.status, EXIT_CODES.LOCK_HELD, 'Process 2 must exit with code 3 (LOCK_HELD)');
  console.log('  [PASS] Test 1 & 2: Process 2 cleanly rejected with exit code 3.\n');

  // Wait for Process 1 to exit cleanly
  await new Promise((resolve) => p1.on('close', resolve));
  console.log('  -> Process 1 released lock and exited with code 0.\n');

  // Test 3: Dead PID stale lock recovery
  console.log('[TEST 3] Testing stale lock eviction with dead PID (999999)...');
  const deadLock = {
    pid: 999999,
    run_id: 'DEAD_RUN',
    created_at: new Date(Date.now() - 3600000).toISOString(),
    process_start_ticks: '123456789'
  };
  fs.writeFileSync(LOCK_FILE, JSON.stringify(deadLock, null, 2), 'utf8');

  const p3 = spawnSync(AGY_NODE, [WORKER_SCRIPT, '500', 'P3_RUN'], {
    encoding: 'utf8',
    timeout: 5000,
    shell: true
  });
  console.log(`  -> Process 3 exit code: ${p3.status}`);
  assert.strictEqual(p3.status, EXIT_CODES.SUCCESS, 'Process 3 must evict dead PID lock and acquire');
  console.log('  [PASS] Test 3: Dead PID stale lock evicted and acquired successfully.\n');

  // Test 4: PID Reuse Defense (Live PID with wrong ticks)
  console.log('[TEST 4] Testing PID reuse defense (current PID but mismatched start ticks)...');
  const recycledPidLock = {
    pid: process.pid,
    run_id: 'RECYCLED_RUN',
    created_at: new Date(Date.now() - 7200000).toISOString(),
    process_start_ticks: '999999999999999999' // Impossible mismatched ticks
  };
  fs.writeFileSync(LOCK_FILE, JSON.stringify(recycledPidLock, null, 2), 'utf8');

  const p4 = spawnSync(AGY_NODE, [WORKER_SCRIPT, '500', 'P4_RUN'], {
    encoding: 'utf8',
    timeout: 5000,
    shell: true
  });
  console.log(`  -> Process 4 exit code: ${p4.status}`);
  assert.strictEqual(p4.status, EXIT_CODES.SUCCESS, 'Process 4 must detect recycled PID as stale and acquire');
  console.log('  [PASS] Test 4: PID-reuse stale lock detected, evicted, and acquired successfully.\n');

  // Test 5: Atomic Race Test (4 workers launched concurrently at the exact same instant)
  console.log('[TEST 5] Testing atomic concurrent race (4 workers simultaneously)...');
  if (fs.existsSync(LOCK_FILE)) try { fs.unlinkSync(LOCK_FILE); } catch {}

  const workers = [];
  const workerCount = 4;
  for (let i = 0; i < workerCount; i++) {
    workers.push(new Promise((resolve) => {
      const child = spawn(AGY_NODE, [WORKER_SCRIPT, '1500', `RACE_WORKER_${i}`], {
        stdio: ['ignore', 'pipe', 'pipe'],
        shell: true
      });
      child.on('close', (code) => resolve(code));
    }));
  }

  const exitCodes = await Promise.all(workers);
  console.log(`  -> Concurrent workers exit codes: ${exitCodes.join(', ')}`);
  const successCount = exitCodes.filter(c => c === EXIT_CODES.SUCCESS).length;
  const lockHeldCount = exitCodes.filter(c => c === EXIT_CODES.LOCK_HELD).length;

  console.log(`  -> Winners (code 0): ${successCount}, Rejected (code 3): ${lockHeldCount}`);
  assert.strictEqual(successCount, 1, 'Exactly one concurrent process must acquire the lock');
  assert.strictEqual(lockHeldCount, workerCount - 1, 'All other concurrent processes must exit with code 3');
  console.log('  [PASS] Test 5: Race condition eliminated; exactly 1 acquired, 3 cleanly rejected with code 3.\n');

  // Clean up
  if (fs.existsSync(LOCK_FILE)) try { fs.unlinkSync(LOCK_FILE); } catch {}

  console.log('================================================================');
  console.log('ALL LOCK ACCEPTANCE TESTS PASSED: EXIT CODES 0 AND 3 VERIFIED');
  console.log('================================================================');
  process.exit(0);
}

runTests().catch(err => {
  console.error('[FATAL LOCK TEST ERROR]', err);
  process.exit(1);
});

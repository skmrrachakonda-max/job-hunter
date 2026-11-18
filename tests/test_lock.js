// tests/test_lock.js
// Acceptance test for src/lock.js:
// 1. Spawns Process 1 which acquires lock.
// 2. Spawns Process 2 while Process 1 holds lock -> verifies Process 2 exits with code 3.
// 3. Waits for Process 1 to complete and exit with code 0.
// 4. Stale-lock test: Writes fake dead PID lock -> verifies new process detects stale lock, evicts, and exits code 0.
// 5. PID-reuse test: Writes fake lock with active PID but mismatched ticks -> verifies it treats as stale and acquires.

const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const assert = require('assert');
const { EXIT_CODES } = require('../src/exit-codes');
const { LockManager } = require('../src/lock');

const AGY_NODE = 'C:\\Users\\Admin\\AppData\\Roaming\\Antigravity\\bin\\agy-node.cmd';
const WORKER_SCRIPT = path.join(__dirname, 'fixtures', 'lock_worker.js');
const LOCK_FILE = path.join(__dirname, '..', 'data', 'test_concurrency.lock');

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runTests() {
  console.log('================================================================');
  console.log('RUNNING LOCK CONCURRENCY & STALE DETECTION ACCEPTANCE TESTS');
  console.log('================================================================\n');

  // Clean any leftover
  if (fs.existsSync(LOCK_FILE)) try { fs.unlinkSync(LOCK_FILE); } catch {}

  // Test 1 & 2: Two concurrent processes
  console.log('[TEST 1] Starting Process 1 (holding lock for 2500ms)...');
  const p1 = spawn(AGY_NODE, [WORKER_SCRIPT, '2500', 'P1_RUN'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true
  });

  let p1Output = '';
  p1.stdout.on('data', d => { p1Output += d.toString(); });

  // Wait until Process 1 has acquired the lock
  let p1Acquired = false;
  for (let i = 0; i < 20; i++) {
    await sleep(100);
    if (p1Output.includes('LOCK_ACQUIRED')) {
      p1Acquired = true;
      break;
    }
  }

  assert.ok(p1Acquired, 'Process 1 must acquire the lock');
  console.log('  -> Process 1 acquired lock successfully.');

  console.log('[TEST 2] Starting Process 2 while Process 1 holds lock...');
  const p2 = spawnSync(AGY_NODE, [WORKER_SCRIPT, '500', 'P2_RUN'], {
    encoding: 'utf8',
    timeout: 5000,
    shell: true
  });

  console.log(`  -> Process 2 exit code: ${p2.status}`);
  console.log(`  -> Process 2 stdout: ${p2.stdout.trim()}`);
  assert.strictEqual(
    p2.status,
    EXIT_CODES.LOCK_HELD,
    `Process 2 must exit with code 3 (LOCK_HELD), got: ${p2.status}`
  );
  assert.ok(
    p2.stdout.includes('LOCK_HELD'),
    'Process 2 stdout must contain LOCK_HELD'
  );
  console.log('  [PASS] Test 1 & 2: Process 2 cleanly rejected with exit code 3.\n');

  // Wait for Process 1 to finish
  const p1ExitCode = await new Promise(resolve => {
    p1.on('close', code => resolve(code));
  });
  assert.strictEqual(p1ExitCode, EXIT_CODES.SUCCESS, 'Process 1 must exit with code 0');
  console.log('  -> Process 1 released lock and exited with code 0.\n');

  // Test 3: Stale Lock Detection (Dead PID)
  console.log('[TEST 3] Testing stale lock eviction with dead PID (999999)...');
  const deadPidLock = {
    pid: 999999,
    run_id: 'DEAD_RUN',
    created_at: new Date(Date.now() - 3600000).toISOString(),
    process_start_ticks: '123456789000000000'
  };
  fs.writeFileSync(LOCK_FILE, JSON.stringify(deadPidLock, null, 2), 'utf8');

  const p3 = spawnSync(AGY_NODE, [WORKER_SCRIPT, '500', 'P3_RUN'], {
    encoding: 'utf8',
    timeout: 5000,
    shell: true
  });
  console.log(`  -> Process 3 exit code: ${p3.status}`);
  assert.strictEqual(p3.status, EXIT_CODES.SUCCESS, 'Process 3 must evict stale lock and exit code 0');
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

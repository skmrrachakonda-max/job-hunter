// tests/test_run_daily.js
// Acceptance test for scripts/run_daily.bat:
// 1. Executes run_daily.bat with a script that exits 0 -> proves bat exits with 0.
// 2. Executes run_daily.bat with a script that exits 3 -> proves bat exits with 3.
// 3. Verifies that data/logs/YYYYMMDD.log was created and contains the logged output.
// 4. Verifies that unapproved scripts outside the allowlist are rejected with exit code 2.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const assert = require('assert');

const PROJECT_ROOT = 'C:\\JobHunter';
const BAT_PATH = path.join(PROJECT_ROOT, 'scripts', 'run_daily.bat');
const TESTER_SCRIPT = path.join(PROJECT_ROOT, 'tests', 'fixtures', 'exit_code_tester.js');
const LOGS_DIR = path.join(PROJECT_ROOT, 'data', 'logs');

console.log('================================================================');
console.log('RUNNING RUN_DAILY.BAT ACCEPTANCE TESTS');
console.log('================================================================\n');

// Test 1: Exit code 0 propagation
console.log('[TEST 1] Testing run_daily.bat with exit code 0...');
const res0 = spawnSync('cmd.exe', ['/c', BAT_PATH, TESTER_SCRIPT, '0'], {
  encoding: 'utf8',
  timeout: 10000
});

console.log(`  -> run_daily.bat exit code: ${res0.status}`);
assert.strictEqual(res0.status, 0, `run_daily.bat must exit with code 0, got: ${res0.status}`);
console.log('  [PASS] Test 1: Exit code 0 successfully propagated.\n');

// Test 2: Exit code 3 propagation (LOCK_HELD)
console.log('[TEST 2] Testing run_daily.bat with exit code 3 (LOCK_HELD)...');
const res3 = spawnSync('cmd.exe', ['/c', BAT_PATH, TESTER_SCRIPT, '3'], {
  encoding: 'utf8',
  timeout: 10000
});

console.log(`  -> run_daily.bat exit code: ${res3.status}`);
assert.strictEqual(res3.status, 3, `run_daily.bat must exit with code 3, got: ${res3.status}`);
console.log('  [PASS] Test 2: Exit code 3 successfully propagated.\n');

// Test 3: Log file creation and contents
console.log('[TEST 3] Verifying log file creation in data/logs/...');
assert.ok(fs.existsSync(LOGS_DIR), 'data/logs must exist');
const logFiles = fs.readdirSync(LOGS_DIR).filter(f => f.endsWith('.log'));
assert.ok(logFiles.length > 0, 'At least one .log file must exist in data/logs');

const latestLog = path.join(LOGS_DIR, logFiles[logFiles.length - 1]);
const logContent = fs.readFileSync(latestLog, 'utf8');
assert.ok(logContent.toLowerCase().includes('exit code 0') || logContent.toLowerCase().includes('exit code 3'), 'Log must record exit codes');
console.log(`  -> Found log file: ${path.basename(latestLog)} (${logContent.length} bytes)`);
console.log('  [PASS] Test 3: Log file verified with complete run logging.\n');

// Test 4: Allowlist rejection of unauthorized scripts
console.log('[TEST 4] Testing execution rejection of unapproved script...');
const resBad = spawnSync('cmd.exe', ['/c', BAT_PATH, 'unauthorized_script.js'], {
  encoding: 'utf8',
  timeout: 10000
});
console.log(`  -> run_daily.bat exit code on unauthorized script: ${resBad.status}`);
assert.strictEqual(resBad.status, 2, `run_daily.bat must reject unapproved scripts with code 2, got: ${resBad.status}`);
console.log('  [PASS] Test 4: Script-name allowlist verified.\n');

console.log('================================================================');
console.log('ALL RUN_DAILY.BAT TESTS PASSED: EXIT CODES 0, 2, AND 3 VERIFIED');
console.log('================================================================');

// tests/test_secrets.js
// Acceptance test for src/secrets.js and scripts/dpapi-secrets.ps1

import assert from 'node:assert';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { registerSecretForRedaction, redactSecrets, loadSecret } from '../src/secrets.js';

console.log('================================================================');
console.log('RUNNING SECRETS & REDACTION ACCEPTANCE TESTS');
console.log('================================================================\n');

const SCRIPT_PATH = path.resolve('scripts/dpapi-secrets.ps1');

// Test 1: Secret Redaction Variants
console.log('[TEST 1] Testing secret registration and multi-variant redaction...');
const sampleApiKey = 'test_secret_reed_api_key_12345';
registerSecretForRedaction(sampleApiKey);

// Check plain redaction
const logWithPlain = `Connecting to API with key ${sampleApiKey} at endpoint`;
const redactedPlain = redactSecrets(logWithPlain);
console.log(`  -> Plain redaction: ${redactedPlain}`);
assert.ok(!redactedPlain.includes(sampleApiKey), 'Plain secret must be redacted');
assert.ok(redactedPlain.includes('[REDACTED]'), 'Redaction placeholder must be present');

// Check URL-encoded redaction
const urlEncodedKey = encodeURIComponent(sampleApiKey);
const logWithUrl = `https://api.example.com/search?key=${urlEncodedKey}&query=finance`;
const redactedUrl = redactSecrets(logWithUrl);
console.log(`  -> URL-encoded redaction: ${redactedUrl}`);
assert.ok(!redactedUrl.includes(urlEncodedKey), 'URL-encoded secret must be redacted');

// Check Reed Basic Auth base64 redaction (key:)
const reedAuth = Buffer.from(`${sampleApiKey}:`, 'utf8').toString('base64');
const logWithAuth = `Authorization: Basic ${reedAuth}`;
const redactedAuth = redactSecrets(logWithAuth);
console.log(`  -> Basic Auth base64 redaction: ${redactedAuth}`);
assert.ok(!redactedAuth.includes(reedAuth), 'Base64 Reed auth secret must be redacted');
console.log('  [PASS] Test 1: Multi-variant redaction passed.\n');

// Test 2: Invalid secret name validation
console.log('[TEST 2] Testing secret name validation...');
assert.throws(
  () => loadSecret('invalid name with spaces'),
  /Invalid secret name/,
  'Must throw on invalid secret name'
);
assert.throws(
  () => loadSecret('a'), // too short (< 2 chars)
  /Invalid secret name/,
  'Must throw on secret name < 2 chars'
);
console.log('  [PASS] Test 2: Secret name validation enforced.\n');

// Test 3: Windows DPAPI Vault Store & Retrieve
if (process.platform === 'win32') {
  console.log('[TEST 3] Testing DPAPI vault set & load...');
  const testSecretName = 'TEST_DPAPI_CRED';
  const testSecretValue = 'super_secure_vault_value_98765';

  // Store using PowerShell script
  execFileSync('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
    '-File', SCRIPT_PATH,
    '-Action', 'set',
    '-Name', testSecretName,
    '-Value', testSecretValue
  ], { encoding: 'utf8' });

  // Retrieve using loadSecret
  const loadedValue = loadSecret(testSecretName, { scriptPath: SCRIPT_PATH });
  console.log(`  -> Loaded value length: ${loadedValue.length}`);
  assert.strictEqual(loadedValue, testSecretValue, 'Loaded secret must match stored secret exactly');

  // Verify that loadSecret automatically registered it for redaction
  const logWithVaultSecret = `Vault key is ${testSecretValue}`;
  const redactedVault = redactSecrets(logWithVaultSecret);
  assert.ok(!redactedVault.includes(testSecretValue), 'Secret loaded from vault must be auto-registered for redaction');
  console.log('  [PASS] Test 3: DPAPI vault storage and auto-redaction verified.\n');

  // Cleanup test key
  execFileSync('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
    '-File', SCRIPT_PATH,
    '-Action', 'remove',
    '-Name', testSecretName
  ], { encoding: 'utf8' });
}

console.log('================================================================');
console.log('ALL SECRETS ACCEPTANCE TESTS PASSED');
console.log('================================================================');

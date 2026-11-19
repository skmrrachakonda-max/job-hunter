// src/secrets.js
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const registeredPatterns = new Set();

export function registerSecretForRedaction(secretValue) {
  if (!secretValue || typeof secretValue !== 'string') return;
  const variants = [
    secretValue,
    encodeURIComponent(secretValue),
    Buffer.from(secretValue, 'utf8').toString('base64'),
    Buffer.from(`${secretValue}:`, 'utf8').toString('base64'), // Reed Basic Auth form
  ];
  for (const v of variants) {
    if (v.length >= 4) registeredPatterns.add(v);
  }
}

export function redactSecrets(text) {
  let out = String(text);
  for (const token of registeredPatterns) {
    out = out.split(token).join('[REDACTED]');
  }
  return out;
}

export function loadSecret(name, { scriptPath = path.resolve('scripts/dpapi-secrets.ps1') } = {}) {
  if (!/^[A-Z0-9_]{2,64}$/.test(name)) {
    throw new Error(`Invalid secret name: ${name}`);
  }

  if (process.platform === 'win32') {
    const value = execFileSync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, '-Action', 'get', '-Name', name],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
    );
    registerSecretForRedaction(value);
    return value;
  }

  if (process.env.JOBHUNTER_ENV === 'production') {
    throw new Error('Production secret loading requires Windows DPAPI vault');
  }
  const envVal = process.env[name];
  if (!envVal) throw new Error(`SECRET_NOT_FOUND:${name}`);
  registerSecretForRedaction(envVal);
  return envVal;
}

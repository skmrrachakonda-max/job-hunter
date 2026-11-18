// src/lock.js
// Exclusive file lock implementation with stale-lock detection that survives PID reuse.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { EXIT_CODES } = require('./exit-codes');

function getProcessStartTicks(pid) {
  if (process.platform !== 'win32') {
    return null;
  }
  try {
    const cmd = `try { (Get-Process -Id ${pid} -ErrorAction Stop).StartTime.ToUniversalTime().Ticks } catch { '0' }`;
    const out = execFileSync('powershell.exe', ['-NoProfile', '-Command', cmd], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 4000
    }).trim();
    const ticks = BigInt(out);
    return ticks > 0n ? ticks.toString() : null;
  } catch {
    return null;
  }
}

function isProcessAliveAndSameInstance(pid, recordedTicks) {
  // 1. Basic OS signal check (does any process with this PID exist?)
  try {
    process.kill(pid, 0);
  } catch (err) {
    // ESRCH means process does not exist
    return false;
  }

  // 2. PID Reuse Defense: Verify that the process currently holding this PID
  // is the exact same process instance that created the lock, not a newly spawned
  // unrelated process that was assigned the recycled PID.
  if (recordedTicks) {
    const currentTicks = getProcessStartTicks(pid);
    if (!currentTicks) {
      // Process died while querying
      return false;
    }
    // If the process start ticks do not match, PID was recycled!
    if (currentTicks !== recordedTicks) {
      return false;
    }
  }

  return true;
}

class LockManager {
  constructor(lockFilePath) {
    this.lockFilePath = lockFilePath;
    this.fd = null;
    this.lockData = null;
  }

  acquire(runId) {
    const dir = path.dirname(this.lockFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const currentPid = process.pid;
    const currentTicks = getProcessStartTicks(currentPid);
    const lockPayload = {
      pid: currentPid,
      run_id: runId || `RUN_${Date.now()}`,
      created_at: new Date().toISOString(),
      process_start_ticks: currentTicks
    };

    try {
      // Atomic exclusive creation ('wx' flag fails if file exists)
      this.fd = fs.openSync(this.lockFilePath, 'wx');
      fs.writeFileSync(this.fd, JSON.stringify(lockPayload, null, 2), 'utf8');
      this.lockData = lockPayload;
      return { acquired: true, lockData: lockPayload };
    } catch (err) {
      if (err.code !== 'EEXIST') {
        throw err;
      }

      // Lock file already exists. Inspect if it is stale or actively held.
      let existingData = null;
      try {
        const raw = fs.readFileSync(this.lockFilePath, 'utf8');
        existingData = JSON.parse(raw);
      } catch (parseErr) {
        // Corrupt or empty lock file is treated as stale
        try { fs.unlinkSync(this.lockFilePath); } catch {}
        return this.acquire(runId);
      }

      const isAlive = isProcessAliveAndSameInstance(
        existingData.pid,
        existingData.process_start_ticks
      );

      if (isAlive) {
        // Lock is actively held by a running instance
        return {
          acquired: false,
          reason: 'LOCK_HELD',
          holder: existingData
        };
      }

      // Lock is STALE (process died or PID was recycled)
      // Evict stale lock safely and acquire
      try {
        fs.unlinkSync(this.lockFilePath);
      } catch {}
      return this.acquire(runId);
    }
  }

  release() {
    if (this.fd !== null) {
      try { fs.closeSync(this.fd); } catch {}
      this.fd = null;
    }
    if (fs.existsSync(this.lockFilePath)) {
      try {
        // Only unlink if we are the owner
        const raw = fs.readFileSync(this.lockFilePath, 'utf8');
        const data = JSON.parse(raw);
        if (data.pid === process.pid) {
          fs.unlinkSync(this.lockFilePath);
        }
      } catch {
        try { fs.unlinkSync(this.lockFilePath); } catch {}
      }
    }
    this.lockData = null;
  }
}

module.exports = {
  LockManager,
  getProcessStartTicks,
  isProcessAliveAndSameInstance
};

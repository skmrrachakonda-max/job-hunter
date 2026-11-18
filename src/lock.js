// src/lock.js
// Exclusive file lock implementation with atomic creation and stale-lock detection that survives PID reuse.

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
  // is the exact same process instance that created the lock.
  if (recordedTicks) {
    const currentTicks = getProcessStartTicks(pid);
    if (!currentTicks) {
      return false;
    }
    if (currentTicks !== recordedTicks) {
      return false;
    }
  }

  return true;
}

class LockManager {
  constructor(lockFilePath) {
    this.lockFilePath = lockFilePath;
    this.lockData = null;
    this.fd = null;
  }

  acquire(runId, retryCount = 0) {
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
      // ATOMIC WRITE: Use flag 'wx' in a single writeFileSync call
      // This creates AND writes content in a single atomic OS operation.
      // Eliminates the empty-file window that previously existed between openSync and writeFileSync.
      fs.writeFileSync(this.lockFilePath, JSON.stringify(lockPayload, null, 2), { flag: 'wx' });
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
        // RACE DEFENSE: If JSON.parse fails, do NOT immediately delete the lock file.
        // Another process might still be finishing write or flush.
        if (retryCount < 2) {
          // Sleep synchronously for 50ms before retrying parse
          const start = Date.now();
          while (Date.now() - start < 50) {}
          return this.acquire(runId, retryCount + 1);
        }

        // Only evict if file remains unparseable and is older than 5000ms
        try {
          const stats = fs.statSync(this.lockFilePath);
          if (Date.now() - stats.mtimeMs > 5000) {
            fs.unlinkSync(this.lockFilePath);
            return this.acquire(runId, 0);
          }
        } catch {}

        return { acquired: false, reason: 'LOCK_UNREADABLE' };
      }

      if (!existingData || typeof existingData.pid !== 'number') {
        try { fs.unlinkSync(this.lockFilePath); } catch {}
        return this.acquire(runId, 0);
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
      return this.acquire(runId, 0);
    }
  }

  release() {
    if (this.fd !== null) {
      try { fs.closeSync(this.fd); } catch {}
      this.fd = null;
    }
    if (fs.existsSync(this.lockFilePath)) {
      try {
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

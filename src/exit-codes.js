// src/exit-codes.js
// Standard process exit codes for the Job Hunter pipeline.

const EXIT_CODES = {
  SUCCESS: 0,
  FATAL: 1,
  CONFIG: 2,          // config error — was CONFIG_ERROR, now CONFIG to match all callers
  CONFIG_ERROR: 2,    // alias kept for backward compat
  LOCK_HELD: 3,
  NETWORK_PREFLIGHT_FAILED: 4,
  DEADLINE_PARTIAL: 6,
  TEMP_FAILURE: 75
};

module.exports = { EXIT_CODES };

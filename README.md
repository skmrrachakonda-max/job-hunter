# Job Hunter

Automated job discovery and intake workflow system built for Windows 11.

## Architecture & Governance
- **Strict Dry-Run Prototype:** `SUBMISSION_DISABLED = true`.
- **Fact-Based Profile:** Candidate profile facts are traceable via `[FACT_ID]` markers in `profile/master-resume.md`.
- **Concurrency & Locking:** Exclusive lock with process start-time verification to prevent race conditions and handle PID reuse (`src/lock.js`).
- **Network Sandbox:** Outbound requests restricted to GET-only through allowlisted endpoints.

## Project Structure
- `.agents/` - Build rules and specialized agent instructions.
- `config/` - Target role preferences, geographies, and allowlists (`targets.yaml`).
- `data/` - Runtime logs and lock files.
- `docs/` - Architecture decisions (`decisions.md`), Phase 0 and Phase 1 completion reports.
- `output/` - Generated resumes and tailored artifacts.
- `profile/` - Candidate master resume (`master-resume.md`).
- `scripts/` - Diagnostics (`preflight.js`), batch runners (`run_daily.bat`), and scheduler definitions.
- `src/` - Core library modules (locking, exit codes, networking, scoring).
- `tests/` - Acceptance and concurrency tests.

## Running Diagnostics & Tests
```powershell
agy-node scripts/preflight.js
agy-node tests/test_lock.js
agy-node tests/test_run_daily.js
```

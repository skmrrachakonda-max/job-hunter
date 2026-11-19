# Open Findings & Review Audit Matrix

**Review Authority:** Senior Engineering Design Review  
**Project:** Job Hunter Automation Pilot  
**Audit Status:** Active Triage & Verification

---

## 1. Finding Resolution Matrix

| # | Finding Description | Severity | Status | Verification & Resolution Evidence |
|---|---|:---:|:---:|---|
| **1** | **Lock race on creation** (`openSync` + separate `writeFileSync` allowed microsecond window where file was empty) | Critical | **RESOLVED** | Atomic single-call `writeFileSync(path, payload, { flag: 'wx' })` implemented. Verified in `tests/test_lock.js`. |
| **2** | **Stale-lock takeover race** (Unparseable lock file immediately deleted without backoff) | High | **RESOLVED** | Added 2-attempt backoff retry (50ms sync delay) + strict 5,000ms `mtime` threshold before evicting corrupt files. |
| **3** | **Undefined `EXIT_CODES.CONFIG`** in `src/runner.js` | Critical | **RESOLVED** | Standardized `CONFIG: 2` export in `src/exit-codes.js`. Tested and confirmed with Node runtime. |
| **4** | **Invalid YAML in `config/targets.yaml`** (`keywords:` nested under sequence without mapping key) | Major | **RESOLVED** | Separated into distinct top-level `target_keywords:` mapping. Validated across YAML parsers. |
| **5** | **Missing `src/runner.js` entry point** | Major | **RESOLVED** | Implemented `src/runner.js` with lock acquisition, rule checks, dry-run enforcement, and signal traps. |
| **6** | **Arbitrary script execution via `run_daily.bat`** | Major | **RESOLVED** | Strict script-name allowlist implemented in batch wrapper. Tested in `tests/test_run_daily.js` (Test 4 rejects code 2). |
| **7** | **Atomic concurrent race test missing** | Medium | **RESOLVED** | Added Test 5 to `test_lock.js` spawning 4 simultaneous workers. Confirmed: exactly 1 acquired, 3 exited code 3. |
| **8** | **Loose experience years rule** | Medium | **RESOLVED** | Added `hard_reject_above_years: 5.0` to `config/targets.yaml` to strictly reject postings demanding > 5 years. |
| **9** | **Candidate PII exposed in public GitHub repo** | Critical | **RESOLVED** | Both GitHub repositories set to **PRIVATE**. Public mirror created with fully redacted sanitized profile (`[REDACTED]`). |
| **10**| **Unverified CV facts / inferences** in master resume | High | **RESOLVED** | Replaced inferred visa status, completion dates, and LinkedIn slug with `UNKNOWN`. All 61 `FACT_ID` tags intact. |
| **11**| **Narrow `.gitignore`** | Low | **RESOLVED** | Expanded to ignore `data/logs/*.log`, `data/lock.json`, `*.tmp`, `*.log`, `.env`, and document binaries (`*.docx`, `*.pdf`). |
| **12**| **Preflight script static hardcoded assertions** | Medium | **OPEN** | `scripts/preflight.js` needs refresh to dynamically query system stats and check UK time formatting dynamically. |
| **13**| **Scheduler XML points to preflight rather than runner** | Low | **RESOLVED** | `JobHunterDailyTask.xml` updated to execute `run_daily.bat` with default `src/runner.js`. |
| **14**| **Unified SQLite schema reconciliation** | Major | **IN PROGRESS**| Reconciling `Downloads/job hunter/data/ledger.db` schema into production `C:\JobHunter\data\ledger.db`. |
| **15**| **Cryptographic one-use approval binding** | Critical | **PLANNED** | Schema and logic for SHA-256 hash binding (`profile_hash`, `jd_hash`, `resume_hash`, `approval_id`) planned for Phase 9. |
| **16**| **Submission state machine (`SUBMISSION_UNKNOWN`)** | High | **PLANNED** | Two-phase dispatch: record `IN_FLIGHT`, execute browser action, confirm or transition to `SUBMISSION_UNKNOWN`. |
| **17**| **Playwright `setInputFiles()` verification** | Medium | **PLANNED** | Custom pre- and post-upload validation assertions to compensate for lack of Playwright native actionability checks on file inputs. |

---

## 2. Summary of Open Items for Phase 1 Vertical Slice

To complete the first vertical slice without violating any governance constraints:
1. Initialize the authoritative SQLite ledger at `C:\JobHunter\data\ledger.db`.
2. Connect one permitted UK job discovery source (official UK Government 'Find a Job' API / public feed).
3. Ingest vacancies into normalized records with stable identity hashing (`source_provider:requisition_id`).
4. Apply hard eligibility gates (`src/gates.js`) to filter non-UK and over-seniority listings.
5. Render a local evidence view (read-only SQLite query / HTML report) with zero submissions, zero uploads, and zero email transmissions.

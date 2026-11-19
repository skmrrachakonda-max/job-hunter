# Implementation Inventory

**Audit Date:** 2026-11-19  
**Host Context:** Windows 11 (User: Admin)  
**Active Workspaces:** `C:\JobHunter` (Authoritative Scaffolding & Governance) and `c:\Users\Admin\Downloads\job hunter` (Prototype Ingestion & Ledger)

---

## 1. Executive Summary

A comprehensive dual-tree audit was performed across both workspace locations to reconcile existing prototype modules with formal Phase 0/Phase 1 governance requirements. 

| Dimension | `C:\JobHunter` | `Downloads\job hunter` | Unified Target |
|---|---|---|---|
| **Role** | Core governance, lock manager, test suites, targets | Prototype database, hard gates, tailor, dashboard | Single integrated local application shell |
| **Runtime** | `agy-node` (Node.js v24.22.0) | `node:sqlite` (Node.js v24.22.0) | Standard `agy-node` runtime |
| **State Store** | `data/lock.json`, `data/logs/` | `data/ledger.db` (SQLite WAL) | `C:\JobHunter\data\ledger.db` |
| **Submission Control**| `SUBMISSION_DISABLED = true` | Dry-run prototype logic | Hard one-use cryptographic approval |

---

## 2. Directory Tree & File Inventory

### Tree A: `C:\JobHunter` (Production Scaffolding)
```
C:\JobHunter
├── .agents/
│   └── rules/
│       └── job-hunter-build.md        # 8 mandatory build rules (SUBMISSION_DISABLED, GET-only net, facts from resume)
├── config/
│   └── targets.yaml                   # D2-D6 targeting config (target_titles, target_keywords, exclusions, years)
├── data/
│   ├── logs/                          # Daily run logs (e.g. 20261119.log)
│   └── lock.json                      # Process lock file (PID, start ticks, run ID)
├── docs/
│   ├── decisions.md                   # Formal D1-D6 architectural decisions
│   ├── phase0-report.md               # Phase 0 foundation report
│   └── phase1-report.md               # Phase 1 diagnostic and preflight report
├── profile/
│   └── master-resume.md               # 61 FACT_ID tagged facts, unstated fields marked UNKNOWN
├── scripts/
│   ├── fact-ids-check.js              # Validation suite for master-resume.md FACT_IDs
│   ├── JobHunterDailyTask.xml         # UTF-16 Windows Task Scheduler task definition
│   ├── preflight.js                   # Node, SQLite WAL, PDF, IST clock, disk space, Gmail checks
│   └── run_daily.bat                  # Daily batch runner with script-name allowlist and exit code propagation
├── src/
│   ├── exit-codes.js                  # Standard exit code map (0, 1, 2, 3, 4, 6, 75)
│   ├── lock.js                        # Exclusive lock manager with atomic 'wx' creation & tick verification
│   └── runner.js                      # Primary orchestrator enforcing rules & lock lifecycle
├── tests/
│   ├── fixtures/
│   │   ├── exit_code_tester.js        # Test helper script exiting with specified code
│   │   └── lock_worker.js             # Lock acquisition test worker
│   ├── test_lock.js                   # 5-test concurrency suite (rejection, dead PID, PID reuse, atomic race)
│   └── test_run_daily.js              # 4-test batch runner suite (codes 0, 3, logging, allowlist rejection)
├── .gitignore                         # Excludes runtime logs, locks, doc binaries, secrets
└── README.md                          # Architecture and execution documentation
```

### Tree B: `c:\Users\Admin\Downloads\job hunter` (Prototype Implementations)
```
c:\Users\Admin\Downloads\job hunter
├── data/
│   ├── artifacts/resumes/             # Tailored test resume markdown files
│   ├── logs/                          # Run logs
│   ├── tracker/applications.csv       # Flat-file backup tracker
│   ├── index.html                     # Local interactive single-page dashboard
│   └── ledger.db                      # SQLite WAL database (run_journal, jobs, submissions, outbox_digests)
├── profile/
│   └── master-resume.md               # Candidate resume markdown
├── src/
│   ├── config.js                      # Prototype configuration paths and constants
│   ├── dashboard.js                   # Dashboard HTML generator and web server / renderer
│   ├── db.js                          # DatabaseSync initialization and helper queries
│   ├── gates.js                       # Tri-state hard gate evaluator (geography, scope, mandatory credentials)
│   ├── runner.js                      # Daily run orchestrator
│   ├── scorer.js                      # Multi-attribute scoring engine (domain, systems, governance)
│   └── tailor.js                      # Resume tailoring and fact assembly engine
└── tests/
    └── run_acceptance_test.js         # End-to-end dry-run integration acceptance test
```

---

## 3. Database Schema Audit (`ledger.db`)

The SQLite database in the prototype utilizes `node:sqlite` (`DatabaseSync`) in Write-Ahead Logging (WAL) mode:
1. `run_journal`: Tracks daily run execution lifecycle (`run_key`, `started_at`, `completed_at`, `status`, `jobs_scanned`, `jobs_qualified`, `jobs_submitted`, `failure_reason`).
2. `intake_messages`: Records scanned alert emails and message IDs.
3. `jobs`: Canonical job store (`requisition_key`, `company`, `role`, `canonical_url`, `source_provider`, `posted_at`, `freshness_status`, `fit_score`, `gate_verdict`, `gate_reason`, `application_status`, `resume_path`, `resume_sha256`).
4. `submissions`: Records submission lifecycle events (`submission_id`, `requisition_key`, `initiated_at`, `resume_sha256`, `outcome`, `external_confirmation_id`, `notes`).
5. `outbox_digests`: Outbound email digest logs.

---

## 4. Test Suite Baseline

All tests in `C:\JobHunter` currently execute and pass with zero errors:
- `fact-ids-check.js`: Verified 61 unique `[FACT_ID]` markers.
- `test_lock.js`: Passed 5 tests (Process 2 rejection code 3, dead PID cleanup code 0, PID reuse detection code 0, atomic 4-worker simultaneous race test).
- `test_run_daily.js`: Passed 4 tests (code 0 propagation, code 3 propagation, log persistence, allowlist script rejection code 2).
- `preflight.js`: Passed (Node v24.22.0, SQLite WAL active, rollback verified, pure-Node PDF text extracted, IST formatting valid, disk space 55.5 GB free).

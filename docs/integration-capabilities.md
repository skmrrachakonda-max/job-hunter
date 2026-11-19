# Host Integration Capabilities & Runtime Audit

**Host Target:** Windows 11 Pro (Host: `Rachakonda`, User: `Admin`)  
**Audit Scope:** Host tools, execution runtimes, background automation, and security sandboxes.

---

## 1. Runtime Environment

| Component | Host Status | Evidence / Path | Operational Boundary |
|---|---|---|---|
| **Node.js** | **Available** | `v24.22.0` via `C:\Users\Admin\AppData\Roaming\Antigravity\bin\agy-node.cmd` | Full modern ECMAScript, ES modules, CommonJS, native Web APIs |
| **`node:sqlite`** | **Available** | Built into Node v24 (`DatabaseSync`) | Zero external npm dependencies required for SQLite WAL operation |
| **PowerShell** | **Available** | PowerShell 5.1 (`C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe`) | Used for process start-time ticks and Task Scheduler coordination |
| **MinGit** | **Available** | `v2.56.1.windows.1` at `C:\Users\Admin\AppData\Local\Programs\MinGit\cmd\git.exe` | Stored in User PATH and configured with local credential helper |
| **Python** | **Not Installed Globally** | Not in standard system PATH | RenderCV or Python components require isolated portable venv |
| **Disk Space** | **Healthy** | > 55.5 GB free on system drive (`C:`) | Sufficient for SQLite ledger, logs, and document staging |

---

## 2. Capability Analysis

### A. SQLite Storage & Concurrency
- **Engine:** Node.js native `DatabaseSync` (`node:sqlite`).
- **Journal Mode:** Write-Ahead Logging (`PRAGMA journal_mode = WAL;`).
- **Synchronous:** `NORMAL`.
- **Integrity:** Survives transaction rollbacks (`BEGIN / ROLLBACK`) and process aborts without corruption.
- **Portability:** Single-file database (`data/ledger.db`), zero daemon, zero external configuration.

### B. Document Rendering & Text Extraction
- **Current Baseline:** Pure-Node PDF 1.4 ATS-safe generator implemented in `scripts/preflight.js`. Generates standard selectable PDFs without binary native dependencies.
- **RenderCV Assessment:** MIT-licensed Python framework producing Typst and LaTeX resumes. Requires Python 3.12+ and system fonts. To be evaluated in Phase 7 via isolated runner rather than polluting the core Node runtime.

### C. Timezone & Scheduling
- **UK Market Alignment:** UK vacancy timestamps, interview schedules, and daylight savings transitions must be evaluated using `timeZone: 'Europe/London'` via `Intl.DateTimeFormat`.
- **IST Daily Operations:** Daily cap tracking and batch run log indexing uses `Asia/Kolkata` (`System.TimeZoneInfo` / `Intl.DateTimeFormat`), immune to host `process.env.TZ` variations.
- **Scheduler:** Windows Task Scheduler (`schtasks.exe`) using UTF-16LE XML definitions (`scripts/JobHunterDailyTask.xml`) calling `scripts/run_daily.bat`.

### D. Network Sandbox (`src/net.js`)
- **Policy:** GET-only requests to pre-approved domains listed in `config/allowlist.json`.
- **Prohibited:** No automated POST, PUT, DELETE, or form dispatching to employer endpoints without explicit cryptographic one-use approval.
- **Audit Logging:** Every outbound call logs timestamp, URL, response status, and byte count to `data/logs/`.

### E. Gmail Read-Only Boundary
- **CLI Tool:** Gmail Go CLI installed; currently unauthenticated.
- **Security Boundary:** Google OAuth scope `gmail.readonly` permits reading message headers and alert bodies; `gmail.compose` allows draft creation. 
- **Enforcement:** The application codebase will strictly enforce draft-only behavior; no automatic message transmission (`gmail.send`) will ever be invoked.

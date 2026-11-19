# Job Hunter Project Charter & Operating Rules

**Document Version:** 1.0.0  
**Effective Date:** 2026-11-19  
**Status:** Frozen & Binding

---

## 1. Product Scope

The platform is designed to automate job research and preparation while preserving total human authority over all submissions, sensitive disclosures, legal declarations, and external communications.

The platform must:
1. **Discover Permitted UK Vacancies:** Ingest vacancies strictly through official APIs, authorized public feeds, and approved email alerts.
2. **Preserve Source Evidence:** Store original job descriptions, raw requirements, observed timestamps, and requisition hashes immutably in SQLite.
3. **Separate Eligibility from Suitability:** Evaluate hard constraints (right to work, geographic jurisdiction, credentials, experience ceilings) before applying suitability scoring.
4. **Prepare Truthful Tailored Artifacts:** Generate resumes, cover letters, and structured answers derived exclusively from verified facts in `profile/master-resume.md` (`[FACT_ID]`). If a fact is unstated, record `UNKNOWN`. Never fabricate or infer.
5. **Fill Supported Application Forms:** Automate form navigation and field entry using stable, accessible locators and deterministic Playwright actionability checks.
6. **Show Disclosures & Packages Clearly:** Present a human-readable review package in the local dashboard displaying the exact proposed answers, documents, and disclosures before requesting action.
7. **Submit Only After Explicit Approval:** Enforce cryptographic, single-use, time-bounded approval tied to exact document hashes and form contents. Never auto-submit.
8. **Track Communications & Outcomes:** Record recruiter correspondences, status transitions, interview schedules, and application outcomes durably.
9. **Resume Safely After Failures:** Implement stateful recovery (`SUBMISSION_UNKNOWN`) preventing duplicated or orphaned submissions when network or host crashes occur.

---

## 2. Non-Goals for the First Pilot

To ensure delivery of an ironclad, reliable system without scope creep or fragility, the first pilot explicitly excludes:
- **Universal Portal Support:** No attempt to support every arbitrary portal; focus on verified high-volume ATS platforms (e.g. Ashby, Greenhouse, Workday) and official UK feeds.
- **CAPTCHA Solving & Bypass:** Zero attempts to defeat bot challenges, CAPTCHAs, or rate-limiting barriers.
- **Automatic Legal / Immigration Declarations:** No automated completion of immigration status, criminal records, or compliance affirmations without manual human sign-off.
- **Guaranteed Interview Outcomes:** The system is an intake and preparation assistant, not an interview guarantee engine.
- **Unlimited Hosted Inference:** Strict enforcement of a $0 recurring budget utilizing local heuristics, lexical matching, and free-tier hosted allowances.
- **Automatic Sending of Recruiter Replies:** Ingestion and drafting are supported; automatic email transmission is prohibited.
- **Public Multi-User SaaS:** Designed strictly as a single-user local application hosted on the user's Windows 11 machine.

---

## 3. Core Architecture & Ownership Rules

```mermaid
flowchart TD
    SCH["Single Scheduler (Windows Task Scheduler)"] --> TASKS["Persistent Tasks (data/ledger.db)"]
    TASKS --> DISC["UK Discovery Adapters (Find a Job / Feeds)"]
    DISC --> NORMAL["Normalize & Deduplicate"]
    NORMAL --> EXTRACT["Extract Requirements & Evidence"]
    EXTRACT --> ELIG["Eligibility Hard Gates (src/gates.js)"]
    ELIG --> MATCH["Explainable Lexical Matching (BM25)"]
    MATCH --> EMP["Employer Research"]
    EMP --> DOC["CV / Letter / Answers Synthesis"]
    DOC --> VALID["Fact Provenance Validation ([FACT_ID])"]
    VALID --> DISCLOSE["Sensitive Disclosure Review"]
    DISCLOSE --> BROWSER["Browser Adapter (Playwright)"]
    BROWSER --> REVIEW["Completed Form Review Packet"]
    REVIEW --> APPROVAL["Exact Single-Use Cryptographic Approval"]
    APPROVAL --> SUBMIT["Submit Once & Reconcile"]
    
    DB[("Authoritative Ledger (SQLite WAL)")]
    STORE["Private Versioned Artifacts"]
    UI["Local Dashboard (data/index.html)"]
    MAIL["Gmail Monitor (Read-Only)"]
    DRAFT["Local Draft Replies & Reminders"]

    NORMAL --> DB
    ELIG --> DB
    MATCH --> DB
    DOC --> STORE
    SUBMIT --> DB
    MAIL --> DB
    MAIL --> DRAFT
    UI --> DB
    UI --> REVIEW
    UI --> DRAFT
```

### Inviolable Invariants
1. **Backend Owns State:** The Node.js application controls state transitions; browser drivers and models have no autonomous workflow authority.
2. **Database Owns Audit History:** SQLite WAL `ledger.db` is the single source of truth for workflow execution.
3. **Master Profile Owns Truth:** Candidate facts originate only in `profile/master-resume.md`.
4. **Renderers Own Format, Not Content:** Document renderers format text; they cannot alter claims.
5. **Models Propose, Humans Dispose:** AI models propose structured text and scores; they cannot grant submission permission.

# Phase 0 Report — Project Foundation & Profile Calibration

**Date:** 2026-11-18  
**Project Root:** `C:\JobHunter`  
**Host:** Windows 11 | User: `Admin` | Runtime: `agy-node` (Node.js v24.22.0)  
**Status:** COMPLETE — All Phase 0 Acceptance Criteria Satisfied

---

## 1. Deliverables & Files Created

| Path | Description | Status |
|---|---|---|
| `C:\JobHunter\.agents\rules\job-hunter-build.md` | Mandatory build-time constraints for coding agent (SUBMISSION_DISABLED, net.js sandbox, untrusted inputs). | Created & Verified |
| `C:\JobHunter\docs\decisions.md` | Authoritative decision log recording D1–D6 based on explicit user confirmation. | Created & Verified (0 PENDING) |
| `C:\JobHunter\profile\master-resume.md` | Single source of truth candidate facts with 61 unique `[FACT_ID]` tags. Unstated items preserved as UNKNOWN. | Created & Verified |
| `C:\JobHunter\config\targets.yaml` | Machine-readable targets: titles, exclusions, geographies, remote policy, seniority, scoring thresholds. | Created & Verified |
| `C:\JobHunter\scripts\fact-ids-check.js` | Deterministic acceptance validator ensuring every bullet fact has a unique `[FACT_ID]`. | Created & Verified |
| `C:\JobHunter\docs\phase0-report.md` | This Phase 0 milestone report. | Created |

---

## 2. Decision Log Summary (D1–D6)

- **D1 (Project Root):** `C:\JobHunter` (Explicitly chosen by user).
- **D2 (Target Roles):**
  1. Financial Analyst
  2. Credit Analyst
  3. Restructuring / Insolvency Administrator
  4. Junior Insolvency Administrator
- **D3 (Geographies & Remote):** London / UK (onsite/hybrid/remote), India (onsite/remote - citizen), Global remote (India accepted). UK Graduate Route Visa active.
- **D4 (Seniority):** Junior to Mid-level. Maximum required years capped at 5 (reject postings demanding $\ge 6$ years).
- **D5 (Exclusions):** VP, Vice President, Director, CFO, Chief Financial Officer, Head of, Partner.
- **D6 (Scoring & Execution):** Threshold = 4.00 (unrounded); Daily Cap = 10; Weights = 50% domain / 30% systems / 20% governance; `SUBMISSION_DISABLED = true`.

---

## 3. Real Commands Executed & Output

### 3.1 Directory Tree Creation
```powershell
New-Item -ItemType Directory -Force -Path @(
  "C:\JobHunter",
  "C:\JobHunter\.agents\rules",
  "C:\JobHunter\.agents\skills",
  "C:\JobHunter\config",
  "C:\JobHunter\profile",
  "C:\JobHunter\src",
  "C:\JobHunter\tests\fixtures",
  "C:\JobHunter\scripts",
  "C:\JobHunter\data",
  "C:\JobHunter\output",
  "C:\JobHunter\docs"
)
```
*Output: All 11 directories created successfully.*

### 3.2 Fact ID Acceptance Check (`scripts\fact-ids-check.js`)
```cmd
Set-Location "C:\JobHunter"; agy-node scripts\fact-ids-check.js
```
*Real Command Output:*
```
fact-ids-check: reading C:\JobHunter\profile\master-resume.md

fact-ids-check PASSED
  61 unique FACT_IDs verified
  IDs: PERS_01, PERS_02, PERS_03, PERS_04, PERS_05, PERS_06, PERS_07, AUTH_01, AUTH_02, AUTH_03, SKILL_01, SKILL_02, SKILL_03, SKILL_04, SKILL_05, SKILL_06, SKILL_07, SKILL_08, EXP1_01, EXP1_02, EXP1_03, EXP1_04, EXP1_05, EXP1_06, EXP1_07, EXP1_08, EXP1_09, EXP2_01, EXP2_02, EXP2_03, EXP2_04, EXP2_05, EXP2_06, EXP2_07, EXP2_08, EXP2_09, EXP3_01, EXP3_02, EXP3_03, EXP3_04, EXP3_05, EXP3_06, EDU_01, EDU_02, EDU_03, EDU_04, EDU_05, EDU_06, EDU_07, EDU_08, CERT_01, CERT_02, CERT_03, CERT_04, DEV_01, MISSING_01, MISSING_02, MISSING_03, MISSING_04, MISSING_05, MISSING_06
```

---

## 4. Acceptance Test Verification

| Gate | Acceptance Criteria | Result | Evidence |
|---|---|---|---|
| **Gate 1** | `fact-ids-check.js` passes with zero errors and no duplicate IDs | **PASS** | Exit code 0, 61 unique IDs |
| **Gate 2** | `docs/decisions.md` has no `PENDING` for D1, D2, D3 before Phase 1 | **PASS** | D1–D6 all confirmed |
| **Gate 3** | `config/targets.yaml` values are 100% traceable to user decisions | **PASS** | Matches confirmed titles & rules |
| **Gate 4** | Candidate facts come strictly from source CV with unstated facts as `UNKNOWN` | **PASS** | 6 explicit `MISSING_*` tags for salary, notice period, graduation years |

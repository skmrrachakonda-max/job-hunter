# docs/decisions.md
# Project Decisions Log

Recorded from user conversation on 2026-11-18. No value is chosen by the agent;
every entry reflects an explicit user answer. PENDING means the user has not yet
answered; a phase that depends on a PENDING value cannot start.

---

## D1 — Project Root Path

**Value:** `C:\JobHunter`
**Source:** Explicit user selection on 2026-11-18T18:12:40Z
**Status:** CONFIRMED

---

## D2 — Target Role Titles

**Source:** Explicit user confirmation on 2026-11-18T18:11:15Z
**Status:** CONFIRMED

| # | Title                                    |
|---|------------------------------------------|
| 1 | Financial Analyst                        |
| 2 | Credit Analyst                           |
| 3 | Restructuring / Insolvency Administrator |
| 4 | Junior Insolvency Administrator          |

---

## D3 — Accepted Geographies and Remote Policy

**Source:** User: "keep everything as it is" (2026-11-18T18:11:15Z)
**Status:** CONFIRMED (defaults carried forward)

| Geography                                      | Policy                       |
|------------------------------------------------|------------------------------|
| London / United Kingdom (on-site or hybrid)    | ACCEPTED                     |
| UK-wide remote                                 | ACCEPTED                     |
| India-based / India remote                     | ACCEPTED (candidate is citizen) |
| Global remote (India explicitly accepted)      | ACCEPTED                     |
| Roles requiring UK visa sponsorship            | ACCEPTED (Graduate Route Visa active) |

Work authorisation facts:
- UK: Graduate Route Visa — authorised to work full-time
- India: Citizen — authorised for any employer

---

## D4 — Minimum Seniority and Maximum Required Years

**Source:** User: "keep everything as it is" (2026-11-18T18:11:15Z)
**Status:** CONFIRMED (defaults carried forward)

| Parameter                            | Value                                   |
|--------------------------------------|-----------------------------------------|
| Minimum seniority to target          | Junior / Analyst level                  |
| Maximum seniority to target          | Mid-level (no Director / VP / Head-of)  |
| Max required years before rejection  | 5 years (reject if posting demands ≥ 6) |

---

## D5 — Titles to Exclude

**Source:** User: "keep everything as it is" (2026-11-18T18:11:15Z)
**Status:** CONFIRMED (defaults carried forward)

| Excluded Title Pattern          | Reason                                 |
|---------------------------------|----------------------------------------|
| VP / Vice President             | Seniority exceeds profile scope        |
| Director of Finance / Director  | Seniority exceeds profile scope        |
| CFO / Chief Financial Officer   | Seniority exceeds profile scope        |
| Head of Finance / Head of …     | Seniority exceeds profile scope        |
| Partner-level roles             | Seniority exceeds profile scope        |

---

## D6 — Scoring Threshold, Daily Cap, and Weighting

**Source:** User: "keep everything as it is" (2026-11-18T18:11:15Z)
**Status:** CONFIRMED (defaults carried forward)

| Parameter          | Value                                                   |
|--------------------|---------------------------------------------------------|
| Score threshold    | 4.00 (unrounded; 3.96 fails and is displayed as 3.96)   |
| Daily cap          | 10 applications per IST calendar day                    |
| Scoring weights    | 50 % domain / 30 % systems & tools / 20 % governance    |
| Submission flag    | SUBMISSION_DISABLED = true (Release 1 is dry-run only)  |

# HumanType Source Audit & Classification

**Document ID:** AUDIT-HUMANTYPE-01  
**Audit Target:** `HumanType` / `humantyping` / `humantype`  
**Classification:** Low-level Keystroke Cadence Simulator (Utility)

---

## 1. Upstream Identification & Source Inspection

Across the open-source automation ecosystem, the moniker `HumanType` refers specifically to typing simulation utilities designed to emulate human keystroke timing, cadence, typos, and backspace corrections. Two primary implementations exist:

1. **Python (`Lax3n/HumanTyping`)**:
   - **Repository:** `https://github.com/Lax3n/HumanTyping`
   - **Implementation:** Markov Chain-based typing delay generator.
   - **Capabilities:** Bigram interval modeling, typo probability (adjacent QWERTY key strike), instant and delayed backspace correction, typing fatigue curves.
   - **Integration:** Wraps Selenium or Playwright `page.keyboard.type()` or `locator.press_sequentially()`.

2. **Node.js (`w21180239/human-typing` / npm `humantype`)**:
   - **Implementation:** Generates a deterministic array of keystroke timing actions (`{ action: 'type' | 'pause' | 'backspace', delay: number }`).
   - **Capabilities:** Uneven inter-key latency, code-block paste emulation, burst typing.

---

## 2. Functional Classification Matrix

| Capability Category | HumanType Property | Production Finding |
|---|:---:|---|
| **Form Locators & Navigation** | ❌ None | Relies entirely on underlying Playwright / Selenium driver |
| **Field Mapping & Heuristics** | ❌ None | Does not inspect DOM, labels, ARIA tags, or inputs |
| **Decision-Making & Eligibility** | ❌ None | Zero awareness of candidate profile or job requirements |
| **Submission Authority** | ❌ None | Cannot make authorization decisions or submit forms |
| **Keystroke Cadence Simulation** | ✅ Yes | Delays inter-keystroke events by variable normal/gamma curves |

---

## 3. Architectural Verdict & Safety Policy

> [!IMPORTANT]
> **Architectural Ruling:** `HumanType` is strictly a **keystroke timing utility**. It is **not** an agent, not a browser wrapper, and not an autonomous applicant.

1. **No Decision Boundary:** `HumanType` must never be granted authority to identify vacancies, score suitability, confirm disclosures, or execute form submissions.
2. **Reliability vs. Simulation:** For production ATS interaction, Playwright's native **actionability checks** (waiting for DOM visibility, stability, enabled state, editable state, and event reception) provide deterministic reliability. Synthetic random typing delays do not solve underlying DOM state races and must not replace Playwright's retrying assertions.
3. **Designated Scope:** In our unified architecture, `HumanType` is retained solely as an optional low-level helper for text entry when interacting with sensitive text-input fields where anti-bot keystroke timing is required. Form navigation, validation, file attachments, and submission lifecycle are strictly managed by our Playwright adapter.

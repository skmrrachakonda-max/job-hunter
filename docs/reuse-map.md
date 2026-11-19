# Modular Library Reuse Map & Candidate Evaluation

**Objective:** Evidence-gated selection of mature open-source libraries and modules to avoid bespoke reinvention or sprawling dependency bloat.

---

## 1. Candidate Evaluation Matrix

| Capability Module | Candidate Repositories | Best Candidate (Tested) | Lightweight Alternative | Most Customizable | Verdict / Architectural Strategy |
|---|---|---|---|---|---|
| **1. UK Discovery** | [career-ops](https://github.com/career-ops-hq/career-ops), [JobSpy](https://github.com/speedyapply/JobSpy), [Scout](https://github.com/joelkanyi/scout), [JobTrail](https://github.com/kaylaehman/jobtrail) | **UK Gov 'Find a Job' API** (Official) | Curated Ashby / Greenhouse public ATS feeds | Career-Ops adapters | Use official UK Gov API first; add normalized ATS feed adapters. Reject scraping portals without API terms. |
| **2. Extraction & Structuring** | [Trafilatura](https://github.com/adbar/trafilatura), [Docling](https://github.com/docling-project/docling), [Readability](https://github.com/mozilla/readability), [Pydantic](https://github.com/pydantic/pydantic), [Instructor](https://github.com/instructor-ai/instructor) | **Trafilatura** (HTML/Text) | Readability.js | Pydantic / Instructor | Trafilatura for robust HTML parsing; Pydantic / JSON schema for structured requirement validation. |
| **3. Matching & Scoring** | [Sentence Transformers](https://github.com/huggingface/sentence-transformers), [scikit-learn](https://github.com/scikit-learn/scikit-learn), [rank-bm25](https://github.com/dorianbrown/rank_bm25), [Resume Matcher](https://github.com/srbhr/Resume-Matcher) | **rank-bm25** (Lexical Baseline) | TF-IDF / Token overlap | Sentence Transformers | Strict tri-state hard gates (`src/gates.js`) first; explainable BM25 lexical ranking second; optional embeddings third. |
| **4. Resume Preparation** | [RenderCV](https://github.com/rendercv/rendercv), [Resume Matcher](https://github.com/srbhr/Resume-Matcher), [Reactive Resume](https://github.com/Reactive-Resume/Reactive-Resume), [OpenResume](https://github.com/xitanggg/open-resume) | **RenderCV** (CLI / Schema) | Built-in Pure-Node PDF 1.4 | Reactive Resume JSON | Retain built-in Node PDF engine for zero-dependency baseline; evaluate RenderCV via CLI interface for rich Typst layout. |
| **5. Letters & Answers** | Resume Matcher, Reactive Resume, Scout, career-ops | **Scout / Career-Ops prompt patterns** | Structured Markdown templates | Instructor schemas | Template-driven fact assembly directly linked to `[FACT_ID]` markers. Disallow free-form hallucinations. |
| **6. Browser Automation** | HumanType, [Playwright](https://github.com/microsoft/playwright), [Stagehand](https://github.com/browserbase/stagehand), [Browser-use](https://github.com/browser-use/browser-use) | **Playwright** (Native) | Puppeteer-core | Stagehand | Playwright underneath narrow application interface. Retain HumanType only as optional keystroke-timing helper. |
| **7. Job Forms & Portals** | Scout, [ApplyPilot](https://github.com/Pickle-Pixel/ApplyPilot), [AIHawk](https://github.com/feder-cr/Jobs_Applier_AI_Agent), [smart-job-apply-mcp](https://github.com/godikemahesh/smart-job-apply-mcp) | **Scout field-mapping** | Custom JSON schema mapper | ApplyPilot heuristics | Adopt Scout's explicit field classification patterns. Reject AIHawk's unapproved automatic submission loops. |
| **8. Gmail Integration** | [Google Node samples](https://github.com/googleworkspace/node-samples), [Google Python samples](https://github.com/googleworkspace/python-samples) | **Google Node SDK / Go CLI** | Local Maildir / EML export | Node Gmail API Client | Incremental checkpoint-based message sync. Strict read-only header inspection and local draft creation. Zero auto-send. |
| **9. Local Dashboard** | [JobSync](https://github.com/Gsync/jobsync), JobTrail, [JAT](https://github.com/ashtonmths/JAT), Reactive Resume | **Local SQLite HTML View** (`data/index.html`) | Terminal table output | JobSync web UI | Self-contained static HTML / vanilla JS dashboard reading directly from `ledger.db`. Zero external SaaS or cloud dependencies. |
| **10. Workflow & Recovery** | [Prefect](https://github.com/PrefectHQ/prefect), [Temporal](https://github.com/temporalio/temporal), [Celery](https://github.com/celery/celery), [n8n](https://github.com/n8n-io/n8n) | **Local SQLite State Machine** (`run_journal`) | File-based lock / checkpoints | Temporal | SQLite persistent tasks table (`run_journal`, `submissions`) is optimal for single-user pilot. Prefect/Temporal rejected as operational overkill. |

---

## 2. Selection Gates Applied

Every shortlisted candidate was evaluated against the 7 mandatory gates:
1. **License Suitable:** MIT, Apache-2.0, or BSD only (no AGPL or commercial restrictions).
2. **Permitted Data Access:** Official APIs, structured RSS/JSON feeds, or user-consented browser sessions.
3. **Compatible Installation:** Must execute on Windows 11 under `agy-node` or isolated portable Python venv.
4. **Acceptable Credentials:** No hardcoded tokens; local OS keyring or encrypted local credentials only.
5. **Exportable Data:** SQLite WAL storage and standard Markdown/JSON file formats.
6. **No Hidden Paid Dependency:** Must operate with strict $0 recurring budget.
7. **Maintainable Boundary:** Integrated via documented library API or CLI, avoiding internal module forks.

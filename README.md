# Tunic Pay — Company Risk Assessment

A prototype system that gathers and structures company data to risk-assess payment beneficiaries. Enter a company name or registration number, and the system runs concurrent data source queries, passes the raw results through an LLM to produce a structured profile, then derives a risk score.

## Quick start

```bash
# From the repo root
npm install -g pnpm   # skip if pnpm is already installed
pnpm install
pnpm dev
```

- Client: http://localhost:5173  
- Server: http://localhost:3000  
- API docs (OpenAPI): http://localhost:3000/docs or http://localhost:3000/reference


**Env variables required** — create `apps/server/.env`:

```
OPENROUTER_API_KEY=sk-or-...        # required
OPENROUTER_MODEL=google/gemini-flash-2.0   # optional; must support JSON mode
```

Search always returns the same three mock companies regardless of query. Selecting one triggers a real LLM call to structure the stub data into a risk profile — so the search input is cosmetic, but the assessment output is computed live.


## What is stubbed

All three data sources return fixed mock data keyed by registration number — no live APIs are called searching company data.

| Source | Real API | Stub location |
|---|---|---|
| `companies_house` | Companies House REST API | `companies-house.mocks.ts` |
| `insolvency_register` | Insolvency Service API | `insolvency.mocks.ts` |
| `web_search` | Search engine / scraper | `web-search.mocks.ts` |

Three companies are seeded with distinct profiles so each produces a different risk score:

| Company | Reg. | Risk |
|---|---|---|
| TUNIC PAY LTD | 14582362 | Low |
| ACME CORP LTD | 15234567 | Medium |
| TECH INNOVATIONS PLC | 16789012 | High |

Unknown registration numbers fall back to the TUNIC PAY LTD defaults.

---

## Design decisions and trade-offs

- **SSE over WebSockets** — assessment is a one-shot server push; no bidirectional channel needed.
- **LLM for structuring only** — `computeRisk` is a deterministic rule table; the LLM never influences the final score, making it auditable.
- **Retry with corrective prompting** — failed Zod validation injects the flattened error back as correction feedback; hard throw after two failures rather than returning bad data.
- **JSON mode enforced** — all LLM calls use `responseFormat: { type: "json_object" }` to eliminate formatting failures.
- **Prompt hash logging** — each call logs a SHA-256 prefix of the prompt so output quality changes can be correlated to prompt versions in `logs/assessments.ndjson`.
- **In-process Map cache** — repeated queries for the same company skip sources and LLM entirely; production would use Redis with TTL.
- **Jurisdiction strategy pattern** — `registry.ts` maps jurisdiction strings to strategies; adding a new country means implementing one object, not touching the pipeline.
- **Shared `@tunic/models`** — Zod schemas defined once, consumed by both client and server; no codegen step.

---

## What I'd do differently with more time

- **Real data sources.** Replace the stubs with live Companies House API calls (free, documented) and a web scraping layer (e.g. a search API + Playwright for full-page content). The source interface is already designed for this — each source is a `{ name, role, timeoutMs, run }` object.
- **Persistent cache.** Swap the in-process Map for Redis or a lightweight database. Add TTL so cached assessments expire and refresh naturally rather than persisting for the lifetime of the server process.
- **Prompt versioning and evaluation.** Store prompt templates with a version field (e.g. `v1`, `v2`). Log the version alongside the hash so the NDJSON log can be queried to compare completeness score distributions across prompt versions. Add a simple eval harness that runs a fixed set of fixture inputs and diffs structured outputs against a golden file.
- **Token budget guardrail.** The LLM client currently has no max-token limit on the completion. Adding a token budget (e.g. `max_tokens: 1000`) prevents runaway costs and forces the model to be concise. A corrective retry would adjust the budget if the first attempt was truncated.
- **Multi-jurisdiction support.** Add a strategy for at least one non-UK jurisdiction (e.g. Ireland via the CRO API) to validate that the strategy pattern scales. The registry wiring is already in place.
- **Tests for the LLM pipeline.** Current tests cover `compute-risk`, `score-completeness`, and the source normalisation logic. The `structureWithRetry` path is tested by mocking `callLLM`. A more robust approach would include snapshot tests against the LLM's actual output on fixture inputs, run in CI with a low-cost model.

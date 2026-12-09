# Testing Strategy & Observed Results — BriefReady

## Separation of Test Types

BriefReady strictly separates deterministic automated tests (using mocked LLM/API providers) from live Groq API verification:

- **Deterministic Unit, Regression, Integration, and Component Tests (Vitest + RTL):** Run locally without external network calls or API keys. Mocked tests verify validation, evidence matching, normalization, error mapping, API routes, and UI behavior; they do **not** claim live LLM extraction accuracy.
- **End-to-End Tests (Playwright):** Exercise the compiled Next.js application in headless Chromium with `page.route("**/api/analyze", ...)` providing deterministic responses so the full browser workflow, responsive layouts, clipboard behavior, and recovery flows are verified reliably.
- **Live Provider Verification:** Requires a real `GROQ_API_KEY` at runtime (tested locally with `.env.local` or after authorized Vercel deployment).

## Test Suites

### 1. Unit Tests (`tests/unit/`)
- `input-validation.test.ts` (5 tests): Line-ending normalization, valid requests, empty/whitespace rejection, `15,000`-char boundary, Unicode & special characters.
- `ai-schema.test.ts` (3 tests): `RawAiExtractionSchema` validation, invalid status rejection, `GROQ_EXTRACTION_JSON_SCHEMA` strictness invariants.
- `evidence-and-normalization.test.ts` (7 tests): Exact UTF-16 offset calculation, repeated phrase sequential matching, Unicode & multiline text, fabricated quote rejection, missing-item quote stripping, semantic downgrades (negation flip, optional, conditional, example), deduplication, grounded brief/checklist generation, and clipboard export formatters.
- `regression-cases.test.ts` (20 tests — **mocked provider**): Covers all 20 synthetic edge cases (vague, detailed, single-sentence, explicit deadline, ASAP, negations, optional, conditional, contradictory, non-software, multiline email, special chars, prompt injection, fabricated instructions, empty/meaningless info, repeated phrases, explicit exclusions, sensitive-looking data, very long request, irrelevant payment integration).

### 2. API Integration Tests (`tests/integration/analyze-route.test.ts`)
- 10 tests (**mocked Groq SDK**) covering: 200 normalized output with unverified quote downgrade, 400 `EMPTY_INPUT`, 400 `INVALID_JSON`, 413 `INPUT_TOO_LONG`, 503 `MISSING_API_CONFIG`, 504 `PROVIDER_TIMEOUT`, 502 `INVALID_PROVIDER_CREDENTIALS` without secret leakage, single controlled repair attempt success & failure, and 429 `RATE_LIMITED` with `Retry-After`.

### 3. Component Tests (`tests/components/`)
- `RequestWorkspace.test.tsx` (2 tests): Editor rendering, char count, sample loading, loading/cancel state, error/retry state.
- `AnalysisWorkspace.test.tsx` (2 tests): Status filter tabs, XSS payload rendered safely as text, source quote highlighting, brief editing & reset confirmation dialog, checklist toggles, and clipboard fallback dialog.

### 4. End-to-End Tests (`tests/e2e/briefready.spec.ts`)
- 4 tests (**mocked `/api/analyze` route**) covering:
  1. Complete desktop user journey (input -> analyze -> filter -> quote highlight -> brief edit -> copy brief -> checklist -> copy questions -> start new review).
  2. API failure recovery, duplicate submission prevention, and keyboard tab navigation.
  3. Mobile viewport (`390x844`) zero horizontal overflow, mobile source tab highlight switching, and clipboard permission failure fallback dialog.
  4. Default in-memory clearing on browser refresh + opt-in local draft persistence and explicit deletion.

## Commands

```bash
npm run test:unit
npm run test:integration
npm run test:components
npm test
npm run test:e2e
```

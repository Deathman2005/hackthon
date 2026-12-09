# Architecture — BriefReady (Round 2 MVP)

## Layered Structure

BriefReady separates concerns across four layers so AI provider logic never mixes into UI components:

1. **Presentation Layer (`app/`, `components/`, `hooks/`)**
   - `app/page.tsx`: Switches between `RequestWorkspace` (Screen A) and `AnalysisWorkspace` (Screens B–E) using `useBriefReadySession`.
   - `hooks/useBriefReadySession.ts`: Holds in-memory session state, handles `AbortController` cancellation, guards against stale out-of-order responses via sequence counters, and manages opt-in `localStorage` draft persistence.
   - `hooks/useClipboardCopy.ts`: Wraps `navigator.clipboard.writeText` with graceful fallback to `ClipboardFallbackDialog` when clipboard permission fails.
   - `components/editor/RequestWorkspace.tsx`: Request input, character counter, synthetic sample selector, privacy notice, loading/cancel state, and error recovery.
   - `components/review/OriginalRequestViewer.tsx`: Read-only immutable request renderer with exact `<mark>` span highlighting and reduced-motion-aware scrolling.
   - `components/review/RequirementsPanel.tsx`: Status filter tabs (`All`, `Confirmed`, `Unclear`, `Missing`) and evidence-linked requirement cards.
   - `components/brief/BriefEditor.tsx`: 12-section brief editor with `To be confirmed` defaults, `User-edited` badges, and reset confirmation.
   - `components/brief/DeliverablesChecklist.tsx`: Confirmed-only deliverables checklist plus separated unresolved items.
   - `components/brief/ClarificationQuestions.tsx`: Prioritized (`Critical`, `Important`, `Optional`), editable questions with copy actions.

2. **Application Layer (`app/api/analyze/route.ts`, `lib/ai/groq-provider.ts`, `lib/security/`)**
   - `app/api/analyze/route.ts` (`runtime = "nodejs"`, `maxDuration = 30`):
     - Applies best-effort per-IP rate limiting (`lib/security/rate-limit.ts`).
     - Enforces raw request body byte limits (`MAX_JSON_BODY_BYTES`).
     - Validates JSON payload against `AnalyzeRequestSchema`.
     - Links client disconnect `request.signal` with a server timeout `AbortController`.
     - Normalizes all thrown errors into safe `AnalyzeApiErrorPayload` responses (`lib/security/errors.ts`).
   - `lib/ai/groq-provider.ts`:
     - Uses `groq-sdk` with server-only `GROQ_API_KEY` and `GROQ_MODEL`.
     - Uses `json_schema` (`strict: true`) for models supporting constrained decoding (`openai/gpt-oss-*`, `meta-llama/llama-4-*`, `moonshotai/*`, `qwen/*`) and `json_object` for other models (e.g., `llama-3.3-70b-versatile`), with a single automatic fallback to `json_object` if a custom model rejects `json_schema`.

3. **Analysis Layer (`lib/ai/prompts.ts`, `lib/ai/analyze-request.ts`, `lib/requirements/normalize.ts`)**
   - `lib/ai/prompts.ts`: Wraps user requests inside `<project_request>` tags with closing-tag neutralization and untrusted-data instructions.
   - `lib/ai/analyze-request.ts`: Calls the provider, parses JSON, performs at most one controlled repair attempt on malformed/invalid outputs, invokes deterministic evidence & normalization, and validates the final `AnalysisResult`.
   - `lib/requirements/normalize.ts`: Deduplicates requirements and questions, sorts questions by priority, derives `confirmedDeliverables` and `unresolvedDeliverables`, and generates `briefSections` strictly from confirmed requirements.

4. **Validation & Evidence Layer (`lib/validation/`, `lib/requirements/evidence.ts`)**
   - `lib/validation/input-schema.ts`: CRLF-to-LF normalization, non-empty check, and `15,000`-character cap.
   - `lib/validation/ai-schema.ts`: Strict Zod schemas (`RawAiExtractionSchema`, `AnalysisResultSchema`) and `GROQ_EXTRACTION_JSON_SCHEMA`.
   - `lib/requirements/evidence.ts`: Deterministic quotation matching, sequential repeated-phrase offset resolution, missing-evidence stripping, and conservative semantic downgrading for unpreserved negations, optional phrasing, conditional phrasing, and example references.

## Data Flow

```text
Client Editor -> POST /api/analyze -> Input Validation & Rate Limit
  -> Groq API (strict json_schema or json_object)
  -> Zod Raw Schema (+ at most 1 repair attempt)
  -> Evidence Verification (verbatim match + offsets + semantic checks)
  -> Normalization (dedupe + briefSections + confirmed deliverables)
  -> Final AnalysisResultSchema check -> JSON Response -> Split-Pane Workspace
```

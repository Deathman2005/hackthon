# Known Limitations — BriefReady (Round 2 MVP)

1. **Process-Local Rate Limiting in Serverless Deployments**
   - `lib/security/rate-limit.ts` uses an in-memory map per warm Node.js/serverless instance. In multi-instance deployments (such as Vercel), rate limits are not shared across instances. Durable distributed rate limiting (e.g., Redis) is omitted in Round 2 to avoid external database infrastructure.

2. **Live AI Verification Requires Runtime `GROQ_API_KEY`**
   - Automated unit, regression, integration, component, and E2E test suites run deterministically using mocked Groq SDK responses and mocked `/api/analyze` routes. Live LLM extraction quality depends on configuring a valid `GROQ_API_KEY` and supported `GROQ_MODEL` at runtime.

3. **Heuristic Semantic Checks**
   - Round 2 conservative semantic checks (`lib/requirements/evidence.ts`) detect explicit negation flips, optional/conditional/example cues, and multiple confirmed deadline/budget entries. Deep cross-clause semantic contradiction detection is reserved for Round 3 (`docs/ROUND_3_IMPROVEMENTS.md`).

4. **No Cross-Device or Multi-User Persistence**
   - Client state is strictly in-memory by default (with opt-in single-browser `localStorage` for the input draft only). Closing or refreshing the tab clears analysis state, edits, and checklist progress.

5. **Clipboard Permission Dependency**
   - Browser security policies may block `navigator.clipboard.writeText` in restricted frames or unpermitted contexts. BriefReady handles this via `ClipboardFallbackDialog`, allowing manual keyboard selection and copy.

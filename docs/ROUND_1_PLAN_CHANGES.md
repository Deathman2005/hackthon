# Changes from Round 1 Plan — BriefReady

This document records deliberate engineering adjustments made while implementing the Round 2 MVP relative to the initial Round 1 proposal:

1. **Groq Structured Output Mode Adaptation**
   - *Initial assumption:* All Groq models would use `response_format: { type: "json_schema", strict: true }`.
   - *Round 2 implementation:* Verification of Groq's model support showed that `openai/gpt-oss-120b` (and `openai/gpt-oss-20b` / Llama 4 models) support strict `json_schema` constrained decoding, whereas `llama-3.3-70b-versatile` uses `json_object` mode. `lib/ai/groq-provider.ts` defaults to `openai/gpt-oss-120b` and automatically selects `json_schema` vs. `json_object` based on `GROQ_MODEL`, with a single fallback to `json_object` if a custom model rejects `json_schema`.

2. **System Font Stack Instead of External Google Font Fetch**
   - *Initial idea:* Load `Inter` via `next/font/google`.
   - *Round 2 implementation:* Used a clean system/Inter sans-serif font stack in `app/globals.css` so builds and offline/restricted environments never fail due to external `fonts.googleapis.com` network calls and zero third-party requests occur at runtime.

3. **Webpack Build/Dev Flag for Windows Node 24 Compatibility**
   - *Round 2 adjustment:* Next.js 16.5.1 Turbopack spawns child-process sockets for PostCSS that fail with `connect EACCES 127.0.0.1` on Windows Node 24 in restricted local environments. Configured `npm run dev` and `npm run build` with `--webpack`, producing clean, deterministic Next.js App Router builds compatible with Vercel.

4. **Strict Round 2 vs. Round 3 Boundary**
   - Advanced contradiction/traceability auditing, the weighted Project Readiness Score heuristic, and interactive client-answer resolution remain reserved for Round 3 (`docs/ROUND_3_IMPROVEMENTS.md`) so Round 2 stays focused, reliable, and free of half-finished features.

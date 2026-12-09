# Security Architecture — BriefReady

## Key Security Controls Implemented

1. **Server-Side Secrets Only**
   - `GROQ_API_KEY` is read strictly on the server in `lib/ai/groq-provider.ts`.
   - No secret environment variable uses the `NEXT_PUBLIC_` prefix.
   - `.env*` files are excluded in `.gitignore`; `.env.example` contains placeholders only.

2. **Safe Error Handling & Zero Secret Leakage**
   - `lib/security/errors.ts` and `lib/ai/groq-provider.ts` map Groq SDK exceptions (`AuthenticationError`, `RateLimitError`, `APIConnectionTimeoutError`, `BadRequestError`, `APIError`) to sanitized application error codes.
   - Raw provider error messages, stack traces, API keys, and raw project requests are never returned to the client or written to server logs.

3. **Input Size & Schema Validation**
   - `app/api/analyze/route.ts` enforces a raw JSON byte ceiling (`MAX_JSON_BODY_BYTES`) before JSON parsing.
   - `AnalyzeRequestSchema` caps `projectRequest` at `15,000` characters and rejects empty/whitespace-only payloads.
   - AI outputs are validated with `RawAiExtractionSchema` and `AnalysisResultSchema` (`Zod`).

4. **Prompt Injection Hardening & Evidence Verification**
   - User input is wrapped inside `<project_request>...</project_request>` delimiters with closing-tag escaping (`</project_request_escaped>`) and explicit untrusted-data instructions in `ANALYSIS_SYSTEM_PROMPT`.
   - Even if an adversarial prompt causes the LLM to emit fabricated claims, `lib/requirements/evidence.ts` rejects any `confirmed` claim whose `sourceQuotation` cannot be verified verbatim in the original text.

5. **XSS & Unsafe HTML Prevention**
   - Client components (`OriginalRequestViewer`, `RequirementsPanel`, `BriefEditor`, `DeliverablesChecklist`, `ClarificationQuestions`) render all user-supplied and AI-generated strings exclusively as React text nodes and `<textarea>`/`<input>` values. Zero `dangerouslySetInnerHTML` or `eval` calls exist.

6. **HTTP Security Headers (`next.config.ts`)**
   - `Content-Security-Policy` (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`)
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()`
   - `X-DNS-Prefetch-Control: off`
   - `poweredByHeader: false`

7. **Rate Limiting & Limitations**
   - `lib/security/rate-limit.ts` enforces a fixed-window IP rate limit (`15` requests per `60s` by default).
   - Because serverless deployments do not share process memory across isolated instances, this serves as a warm-instance safeguard rather than a distributed global limiter.

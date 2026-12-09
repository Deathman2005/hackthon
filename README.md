# BriefReady

**From vague requests to clear commitments.**

BriefReady is a Round 2 MVP web application built for the **TryHackingMe Hackathon** (organized by We Code Coders). It transforms unstructured client project inquiries into structured, editable, and evidence-backed project briefs without silently inventing requirements.

- **Registered team name:** `anuragkumarprajapati8`
- **Participant:** Anurag Kumar Prajapati
- **Official development window:** 10 December 2026, 10:00 AM IST to 13 December 2026, 10:00 AM IST
- **Schema version:** `2.0.0`

---

## Problem Statement

Freelancers, independent developers, and small agencies routinely receive vague project requests via email or chat that omit critical details such as exact deliverables, design expectations, timelines, budget, content ownership, technical constraints, and acceptance criteria. Guessing these details leads to scope creep, rework, and client disputes.

## Target Users

- Independent freelancers and technical consultants
- Small web/software/design agencies
- Project leads and delivery managers reviewing incoming client inquiries

## Proposed Solution & Main Workflow

BriefReady enforces strict separation between what a client **explicitly committed**, what is **unclear**, and what is **missing**:

1. Open BriefReady directly with no sign-in required.
2. Paste a client request (or load one of 5 synthetic sample requests).
3. Review the concise privacy notice and click **Analyze request**.
4. The backend validates input size/shape and sends the text (wrapped as untrusted data) to the Groq inference API.
5. Server-side Zod validation and deterministic evidence verification check every quotation verbatim against the original input and compute exact character offsets.
6. Conservative semantic checks downgrade unverified or tentative/conditional/example claims from Confirmed to Unclear.
7. Review the split-pane workspace: immutable **Original Request** on the left, classified **Requirements** (`Confirmed`, `Unclear`, `Missing`) on the right. Click any quoted evidence to highlight and scroll to the exact text in the original request.
8. Review and edit the grounded **Project Brief** (unresolved fields are marked `To be confirmed`, user edits are clearly tagged).
9. Track confirmed items in the **Deliverables Checklist** (unresolved items stay separated).
10. Refine and copy prioritized **Client Clarification Questions** (`Critical`, `Important`, `Optional`) individually, all at once, or as a client-ready message.
11. Start a new review cleanly in memory.

## Completed Round 2 Features

- Immediate request workspace (no login or marketing gate) with character counter and 5 synthetic samples
- Server-side `POST /api/analyze` route with Zod input/output validation, configurable Groq model, timeout/abort handling, and at most one controlled JSON repair attempt
- Deterministic exact quotation verification, server-computed UTF-16 offsets, repeated-phrase handling, and conservative semantic downgrading
- Split-pane review workspace with status filters (`All`, `Confirmed`, `Unclear`, `Missing`) and click-to-highlight source inspection
- Editable 12-section Project Brief with `To be confirmed` defaults, `User-edited` indicators, and confirmation dialog before resetting edits
- Confirmed-only Deliverables Checklist with separate Unresolved/Proposed panel
- Prioritized Clarification Questions (`Critical`, `Important`, `Optional`) with individual, bulk, and client-message copy + manual copy fallback when clipboard access is denied
- In-memory client state by default, with strictly opt-in local draft persistence and explicit deletion
- Security headers, prompt-injection delimiter wrapping, safe text rendering (React text nodes), and zero raw request/secret logging

## Architecture

- **Presentation layer:** `app/`, `components/editor/`, `components/review/`, `components/brief/`, `components/ui/`, `hooks/`
- **Application layer:** `app/api/analyze/route.ts`, `lib/ai/groq-provider.ts`, `lib/security/`
- **Analysis layer:** `lib/ai/prompts.ts`, `lib/ai/analyze-request.ts`, `lib/requirements/normalize.ts`
- **Validation & evidence layer:** `lib/validation/input-schema.ts`, `lib/validation/ai-schema.ts`, `lib/requirements/evidence.ts`

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full details.

## Technology Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript (strict mode)
- **Styling & Icons:** Tailwind CSS v4, Lucide React
- **AI Inference:** Groq SDK (`groq-sdk`) with configurable `GROQ_MODEL` (defaults to `openai/gpt-oss-120b`)
- **Validation:** Zod v4
- **Testing:** Vitest, React Testing Library, Playwright

## Local Installation

```bash
npm install
cp .env.example .env.local
```

Edit `.env.local` and provide your server-side Groq API key:

```env
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=openai/gpt-oss-120b
ANALYZE_TIMEOUT_MS=25000
RATE_LIMIT_MAX_REQUESTS=15
RATE_LIMIT_WINDOW_MS=60000
```

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GROQ_API_KEY` | Yes (for live AI) | — | Server-side Groq API key (never prefix with `NEXT_PUBLIC_`). |
| `GROQ_MODEL` | No | `openai/gpt-oss-120b` | Supported Groq model ID (`openai/gpt-oss-120b` uses strict `json_schema`; models like `llama-3.3-70b-versatile` use `json_object`). |
| `ANALYZE_TIMEOUT_MS` | No | `25000` | Provider request timeout in milliseconds (clamped up to `55000`). |
| `RATE_LIMIT_MAX_REQUESTS` | No | `15` | Per-IP fixed-window limit per warm serverless/Node instance. |
| `RATE_LIMIT_WINDOW_MS` | No | `60000` | Rate-limit window duration in milliseconds. |

## Testing Instructions

```bash
# Type checking and linting
npm run typecheck
npm run lint

# Unit, regression (mocked), integration (mocked), and component tests
npm test

# Production build
npm run build

# End-to-end tests (Playwright with mocked /api/analyze)
npm run test:e2e
```

See [docs/TESTING.md](docs/TESTING.md) for exact test scope and mocked vs. live evaluation boundaries.

## Deployment Instructions (Vercel)

1. Push the approved branch to GitHub.
2. Import the repository in Vercel (`Framework Preset: Next.js`).
3. Configure server-side environment variables in Vercel Project Settings (`GROQ_API_KEY`, `GROQ_MODEL`, `ANALYZE_TIMEOUT_MS`).
4. Deploy. `app/api/analyze/route.ts` runs on the Node.js runtime (`maxDuration = 30`).
5. After deployment, test the live URL in an incognito browser session with a real project request to verify live Groq responses, copy actions, and mobile layout.

## Privacy & Security Considerations

- No accounts, database, or server-side persistence of project requests.
- Raw project requests and API keys are never logged.
- External AI processing via Groq is disclosed upfront before analysis.
- All user input is rendered as safe text nodes to prevent XSS.
- See [docs/SECURITY.md](docs/SECURITY.md) and [docs/PRIVACY.md](docs/PRIVACY.md).

## Known Limitations

- Rate limiting uses process-local memory per warm serverless instance (not distributed across multiple Vercel instances).
- Live Groq API evaluation requires a valid `GROQ_API_KEY` at runtime.
- See [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md).

## Round 3 Roadmap

Three major improvements are specified and reserved for Round 3:
1. **Advanced Evidence Verification Engine**
2. **Project Readiness Score** (transparent heuristic)
3. **Interactive Clarification and Resolution**

See [docs/ROUND_3_IMPROVEMENTS.md](docs/ROUND_3_IMPROVEMENTS.md).

## Participant & Disclosures

- **Participant:** Anurag Kumar Prajapati (`anuragkumarprajapati8`)
- **External Services:** Groq API (LLM inference), Vercel (target deployment platform)
- **AI Assistance & Libraries:** See [docs/AI_AND_EXTERNAL_TOOLS.md](docs/AI_AND_EXTERNAL_TOOLS.md)

# AI Assistance, External Services, and Library Disclosures — BriefReady

## External Services

- **Groq API (`groq-sdk`):** Used on the server (`POST /api/analyze`) for structured requirement extraction from user-pasted project requests.
- **Vercel:** Target deployment hosting architecture for the Next.js App Router application.

## Open-Source Libraries Used

- `next` (`16.5.1`) — App Router framework and server Route Handlers (MIT)
- `react` / `react-dom` (`19.3.1`) — UI rendering (MIT)
- `typescript` (`5.8.x`) — Static type checking (Apache-2.0)
- `tailwindcss` / `@tailwindcss/postcss` (`4.3.5`) — Utility styling (MIT)
- `lucide-react` (`1.89.0`) — UI icons (ISC)
- `zod` (`4.6.7`) — Runtime input and AI output schema validation (MIT)
- `groq-sdk` (`1.6.0`) — Official Groq TypeScript SDK (Apache-2.0)
- `clsx` / `tailwind-merge` — Class name utilities (MIT)
- `vitest`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`, `@playwright/test`, `eslint`, `eslint-config-next` — Automated testing and linting (dev dependencies)

## AI Coding Assistance Disclosure

- Antigravity AI coding assistant was used during Round 2 development to assist with architecture structuring, TypeScript implementation, test authoring, and documentation drafting, with all code, tests, and build outputs verified in the workspace by running type checks, ESLint, Vitest, Playwright, and Next.js production builds.

## Sample Data Disclosure

- All 5 sample project requests in `lib/samples/sample-requests.ts` are synthetic, purpose-written test fixtures created for demonstration and evaluation. None represent actual customer data.

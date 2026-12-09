# Privacy Policy & Data Handling — BriefReady

## Data Handling Principles

1. **No Accounts & No Server Persistence**
   - BriefReady does not require sign-in and has no database.
   - Submitted project requests are processed transiently in memory during `POST /api/analyze` and are never stored on the server by BriefReady.
   - Server code does not log raw project request text.

2. **In-Memory Client State by Default**
   - All pasted requests, extracted requirements, brief edits, checklist states, and clarification questions live strictly in browser memory by default and clear when the page refreshes or when **Start new review** is selected.
   - Optional local browser persistence (`localStorage`) is **off by default**, requires explicit user opt-in via checkbox, stores only the draft request text, and provides a one-click **Delete saved draft** action.

3. **External AI Provider Disclosure**
   - When the user clicks **Analyze request**, the text is sent from BriefReady's backend to **Groq** (`api.groq.com`) for LLM inference.
   - This is disclosed directly in the Request Workspace before submission.
   - BriefReady does not claim zero data retention on behalf of external third-party inference providers unless verified for the deployment's specific Groq account tier.

4. **Zero Third-Party Trackers**
   - BriefReady loads no third-party analytics, advertising, or external font/CDN scripts.

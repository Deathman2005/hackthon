# Round 3 Planned Improvements — BriefReady

The following three major improvements are **intentionally reserved for Round 3** and are **not** claimed as completed in Round 2.

---

## Improvement 1 — Advanced Evidence Verification Engine

**Round 2 baseline:** Deterministic verbatim quotation matching, server-computed offsets, repeated-phrase handling, missing-evidence stripping, and conservative regex-based downgrading of obvious negation flips, optional/conditional wording, and example phrases.

**Round 3 planned scope & acceptance criteria:**
- **Cross-requirement contradiction detection:** Detect semantic conflicts across scope, features, timeline, and budget (for example, "static brochure site" vs. "user accounts and payment checkout").
- **Conditional requirement modeling:** Represent conditional branches explicitly (`Condition -> Contingent Scope`) rather than simply flagging them as generic unclear items.
- **Semantic evidence consistency checks:** Verify that extracted requirement descriptions faithfully preserve quantities, exclusions, and stakeholders stated in the quotation.
- **Unsupported claim warnings & traceability audit:** Provide a per-brief audit view tracing every brief statement and deliverable back to exact verified quotation spans.

---

## Improvement 2 — Project Readiness Score

**Round 3 planned scope & acceptance criteria:**
- Transparent, weighted readiness heuristic computed strictly from applicable project decisions:
  - Project scope: `25%`
  - Features and functionality: `25%`
  - Timeline and deadline: `20%`
  - Content and responsibilities: `15%`
  - Acceptance criteria: `15%`
- Automatic weight normalization when a category is genuinely inapplicable to the project type.
- Category-by-category breakdown showing exact contribution to the total score.
- Critical unresolved-decision warnings triggered regardless of total score.
- Explicit UI disclosure stating that the score is a **transparency heuristic**, not a scientifically validated prediction of project success.

---

## Improvement 3 — Interactive Clarification and Resolution

**Round 3 planned scope & acceptance criteria:**
- Allow freelancers or clients to enter answers directly against generated clarification questions.
- Update linked requirement statuses (`Unclear` / `Missing` -> `Confirmed`) when resolved by explicit user/client input.
- Regenerate brief sections and deliverables checklist incrementally while maintaining a clear audit trail distinguishing **original request evidence** from **subsequent clarification answers**.
- Maintain an immutable decision history log so original client wording is never overwritten.

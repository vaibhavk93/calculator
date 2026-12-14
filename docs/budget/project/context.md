# Project context — Budget Tracker (Calc)

Written for the `requirement-to-design` skill, from this repo's own docs and code on 2026-12-08.
Labels: ✅ read in a named source · ⚠️ inferred · ❓ not found.

## Goal

Budget Tracker is the Budget tab of **Calc**, an offline-first personal calculator app for Android
(iOS later). Two questions split the feature in half: **Budget home answers "how am I doing this
month?" and Spend Summary answers "where did it go?"** ✅ `docs/BUDGET-PLAN.md` section B.

There is no stated north-star metric for Budget anywhere in the docs ❓. The metrics in
`01-requirement-simplified.md` are proposed by this run and marked ⚠️.

## People

| Who | Role |
|---|---|
| Vaibhav Kumawat | owner. Every product decision is his. |
| AI sessions | build, test and document. Several can run in parallel (`docs/PARALLEL-WORK.md`). |

There is no second stakeholder, no sponsor and no design team on this project ✅ (no doc names one).
"What this means for Umang" in the source prompt therefore becomes **"Decisions only the owner can
make"**.

## Sources, in reading order

1. `docs/BUDGET-PLAN.md` — the original plan (2026-11-02). Its header still says "nothing here is
   built", which is now wrong ✅ (see conflicts in `02-requirement-end-to-end.md`).
2. `docs/THE-PLAN.md` — the one list of everything planned, by phase.
3. `docs/PRD.md` sections G and H; `docs/FEATURES.md`; `docs/PROJECT-STATUS-2026-11-11.md`.
4. `docs/SMS-CAPTURE.md`, `docs/SMS-INBOX-PLAN.md`, `docs/PLAY-SMS-POLICY.md`.
5. `docs/SESSION-STATE.md` (rounds 41–44), `docs/EVOLUTION-PLAN.md` sections 14–15, `docs/RESUME-HERE.md`.
6. The code: `src/lib/budget.ts`, `src/lib/recurring.ts`, `src/lib/inbox.ts`, `src/store/app.ts`,
   `src/store/persistence.ts`, `src/features/budget/*`.
7. `docs/DESIGN-SYSTEM.md`, `docs/FORMS-AND-SHEETS.md`, `docs/design-reference/`.

**No meetings exist.** There is no Confluence, Jira, Drive or transcript source for this project ❓.
Phase 3 therefore reports decisions and open questions from dated doc entries instead.

## Requirement facts (summary; details and citations in docs 01 and 02)

- Entry cost is the hard constraint: **amount plus note, at most 2 extra taps** ✅ `PRD` P6 gate.
- Category and payment instrument are optional on an entry ✅ `BUDGET-PLAN` bottom line.
- Money is never a JS `number`; totals are computed from entries, never stored ✅ `CLAUDE.md`,
  `BUDGET-PLAN` section D.
- Two levels of category only; two levels of payment (mode = the route, instrument = the account) ✅ `BUDGET-PLAN` D1, D3.
- Limits: overall per month, per category, per subcategory. Alert states in words at 80% / 100% /
  over, never colour alone. **No push notifications in v1** ✅ `BUDGET-PLAN` F.
- Settlements (card-bill payment, own-account transfer) and money in are never spending ✅ `BUDGET-PLAN` D5.
- SMS capture is an owner override (2026-11-03) and is built: review-first by default, auto-add
  optional, encrypted queue, parser fails closed ✅ `SMS-CAPTURE`, `SMS-INBOX-PLAN`.
- Ruled out: bank linking, cloud sync, accounts, YNAB envelopes and rollover, pie/treemap/Sankey
  charts, a built-in card-rate database, AI categorisation, push limit alerts in v1 ✅ `BUDGET-PLAN` I,
  `THE-PLAN` section 9.

## System model (validated in `03-system-capabilities.md`)

Everything is on the phone. `src/engine/` holds pure decimal maths; `src/lib/budget.ts` holds the
budget rules; `src/store/app.ts` holds the actions; `src/features/budget/*` holds the screens. The
budget "engine" is a set of pure functions over one `BudgetData` object, read through `sanitizeBudget`
on every load. There is no server, no sync and no network call in Budget ✅.

## Design asks for this run

Translated from the source prompt in `../00-PROMPT-ADAPTED.md`. In short: raise logging frequency and
limit use, use honest behavioural hooks with written rationale, keep a dark-pattern lab for research
only, better infographics within the no-pie rule, four usage states that change only the Budget tab,
and final screens in Aurora dark and light.

## Constraints

- `docs/DESIGN-SYSTEM.md` and `docs/FORMS-AND-SHEETS.md` are binding. A rule may be changed only
  deliberately, with the doc, never worked around ✅ `CLAUDE.md`.
- Radii 4 / 10 / 20 only. Accent under 10% of a screen. No shadows, gradients, uppercase tracking,
  nested cards, pie charts, counting-up numbers.
- Every control at least 44 px in one direction; type in `rem`; works at 360 dp and 200% font.
- Tool ids and field ids never change: saved items store inputs by field id ✅ `CLAUDE.md`.
- A UI change is not done until `e2e/smoke.mjs` passes and the screenshots have been looked at ✅ `CLAUDE.md`.

## Internal-only terms (must never appear in user-facing text)

`lc_stage`, "usage state", Empty / Starting / Running / Lapsed, `countsAsSpend`, `CLOSE_AT`,
`limitState`, `needsAttention`, `paceLeft`, `summarise`, `planDrain`, `autoAddCheck`, `driftTripped`,
H1–H14, and every file or function name.

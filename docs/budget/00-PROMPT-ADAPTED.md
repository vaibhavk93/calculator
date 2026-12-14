# The prompt, adapted to Budget Tracker

The source prompt was written for a Paytm **Lifecycle Rewards** requirement landing on a Promo
backend: four roles (PM, systems analyst, UX researcher, product designer), ten phases, a stage
classifier, a coin economy, Confluence and Google Drive sources, and a Claude Design canvas.

Budget Tracker is a feature of **Calc**, an offline-first personal calculator app for Android. There
is no backend, no promo engine, no rewards currency, no meetings and no Confluence. Running the
prompt literally would have produced fiction. This file records exactly what was translated, what
was re-interpreted, and what was dropped — so the gap between the two is visible rather than hidden.

## Sources: Paytm -> Calc

| Source in the prompt | Replacement here |
|---|---|
| `Requriements/Paytm Lifecycle Rewards v3.html` (CEO deck) | `docs/BUDGET-PLAN.md`, `docs/PRD.md`, `docs/THE-PLAN.md`, `docs/SMS-CAPTURE.md` |
| Existing analysis docs 01-09 | `docs/evaluation/*`, `docs/UX-AUDIT.md`, `docs/TOOLS-UX-REVIEW.md`, `docs/history/TEST-REPORT-budget.md` |
| Meetings (1 / 3 / 7 Dec), Gemini notes, Drive | **No meetings exist.** Replaced by the decision log in `docs/SESSION-STATE.md`, `docs/EVOLUTION-PLAN.md` s14-15 and dated decisions inside `docs/DESIGN-SYSTEM.md` |
| Confluence via Rovo (Promo architecture, catalogs) | The code itself: `src/lib/budget.ts`, `src/store/`, `src/features/budget/` |
| Promo charter folder, daily logs | `docs/budget/PROGRESS.md` (this run) |
| `paytm-design-language` skill, Paytm home page | `docs/DESIGN-SYSTEM.md`, `docs/FORMS-AND-SHEETS.md`, `docs/UX-GUIDELINES.md` |
| Claude Design canvas | Self-contained HTML in `docs/budget/` + `docs/design-reference/screens/` (the convention this repo already uses) |

## People

The prompt had six named stakeholders and a sponsor. Here there is one owner (Vaibhav) and AI
workers. So "action items for Vaibhav" survives; "action items for Umang" becomes **"decisions only
the owner can make"**. Nothing is attributed to a person who does not exist.

## Phases

| Prompt phase | Here |
|---|---|
| 0 Orient | Same. Read the docs and the code first. |
| 1 Understand the requirement | Doc 01. What Budget Tracker is for, in plain words, with what the docs claim vs what ships. |
| 2 Understand the current system | Doc 02. Capability map of the real code, every claim labelled and cited. |
| 3 Meetings and action items | Doc 03. **No meetings.** Decisions already made, decisions waiting on the owner, and contradictions between docs. |
| 4 Gap analysis | Doc 04. One table per layer: capture, categorise, summarise, limits, bills, instruments, import/export, privacy, measurement. PRESENT / IMPROVE / ADD / DECIDE. |
| 5 Stage ladder simulator | Doc 07 (HTML). The classifier has no analogue; the thing worth simulating is the **month engine**: dated expenses -> month boundary -> limits and alerts -> rollover -> recurring bills. Same purpose: make an invisible rule visible and testable. |
| 6 Research for design | Doc 05. Kept almost whole: capture friction, habit formation, what each usage stage values, CCPA 2023 dark patterns, accessibility, how other apps lay out spend summaries. |
| 7 Front-end approach | Doc 06. The prompt's "native CBO widgets vs independent H5" has no analogue; the real fork is **inside the existing Budget tab vs a new screen**, which is a design-system question. State matrix kept in full. |
| 8 Exploration | Variants per step, in repo HTML. Kept. |
| 9 Final designs | Kept, but against **Calc's** design system, not a Paytm theme (see below). |
| 10 Devil's advocate and handoff | Doc 09. Kept. The 20 Dec code freeze is a Paytm org freeze and does not apply; the real constraint is this repo's own release state. |

## The design requirements, line by line

The prompt's 16 design requirements were written for a rewards product. Honest mapping:

| # | Prompt asked for | Here |
|---|---|---|
| 1 | Raise transactions, GMV, cross-sell | **Re-aimed.** No GMV. The levers are: expenses logged per week, months with a limit set, and days from install to first expense. |
| 2 | Tie every idea to a requirement line and a metric | **Kept as written.** |
| 3 | Psychological hooks with written rationale | **Kept, trimmed.** Goal gradient, endowed progress, small steps and journey preview translate to a logging habit. "Total at stake", "back-loaded bonus" and "peer proof" need a reward and other users; Calc has neither, and on-device data means peer counts would have to be invented. Dropped with the reason stated. |
| 4 | Dark-pattern lab mapped to CCPA 2023 | **Kept as written.** Research only, never shipped. |
| 5 | Better infographics, kit per theme | **Kept**, but bound by `DESIGN-SYSTEM.md` s3: no pie, treemap or Sankey (already ruled out), a picture must show what a number cannot. |
| 6 | Interactive prototype: tick, card flip, confetti, count-up balance, "Gold unlocked" | **Mostly refused, and this is a real conflict.** `DESIGN-SYSTEM.md` s6 bans counting-up numbers ("a number that animates is a number you can't read yet"), bans shadows and gradients, and limits motion to 150-250ms state changes. Confetti and card flips are decoration in a money screen. What survives: state transitions, row collapse on delete, reduced-motion alternatives. |
| 7 | Remove expiry, "coins never expire" | **N/A.** No currency. |
| 8 | Redeem paths, coin-value chart | **N/A.** No currency. |
| 9 | Each reward type its own colour shade + label | **Re-aimed** at category and instrument identity, which must obey the four colour meanings in `DESIGN-SYSTEM.md` s3 (tint = identity, never state). |
| 10 | Several streaks at once | **Re-aimed, one only.** A logging streak is defensible for a habit; a "GMV streak" would reward spending more money, which is against the user's interest in a budgeting app. Stated as a design position, not a silent drop. |
| 11 | FOMO and peer proof, researched for fit | **Kept as a research question**, with the expectation that most of it fails the fit test here. Used / discarded table required either way. |
| 12 | Animations wherever they help | **Kept, narrowly**, under s6. |
| 13 | Phases change only the My Rewards section | **Re-aimed.** The six lifecycle stages become four **usage states** derived from on-device data only: *Empty* (no expenses), *Starting* (1-20, under a month), *Running* (a month or more with a limit), *Lapsed* (nothing logged for 14+ days). These are presentation states, never shown as labels. |
| 14 | Push to the next goal, habit loop | **Kept.** Cue -> action -> reward -> investment, where the "reward" is a clearer number, not a prize. |
| 15 | Paytm blues 50-70%, Paytm Day / Night variants | **Replaced.** Calc has three colour themes (Graphite, Marigold, Aurora) x dark and light, accent under 10% of a screen. "Day and Night" = dark and light in Aurora. Six combinations get checked, not two invented ones. |
| 16 | Devil's advocate, then final designs | **Kept as written.** |

## What was dropped entirely, and why

- Tiers, coins, vouchers, digital gold, cash-to-bank, scratch cards, NBA families, CleverTap
  segments, Kafka, campaign budget counters, H1-H14 segments: none exist and none have an analogue.
- Meeting notes and charter logs: there were no meetings to process.
- The 20 Dec code freeze.
- Claude Design canvas links: no canvas was created for this run; deliverables are files in this repo.

## Rules carried over unchanged

Grounding labels on every claim (OK = read in a source with a citation, INFER = inferred, ASK = not
found); facts, inferences and unknowns kept apart; read before writing; parallel subagents for broad
sweeps; `PROGRESS.md` updated after each phase; plain English, short sentences, acronyms defined
once; ask only when genuinely blocked; never claim something was verified that was not.

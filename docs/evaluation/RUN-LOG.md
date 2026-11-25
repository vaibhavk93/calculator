# Evaluation run log

The run of `docs/prompts/EVALUATE-AND-EVOLVE.md`, started 2026-11-24 at the owner's request ("run that prompt").

**Where this lives, and why.** Another session was working in the main folder on `dev` at the same time (uncommitted changes in
`src/store/app.ts`, `src/store/boot.ts`, `src/lib/backupNudge.ts`, `src/features/onboarding/tours.ts`, `e2e/shots-matrix.mjs`,
`src/components/StorageBanner.tsx`). The owner asked that this run not disturb it. So this run works in its own git worktree,
`.claude/worktrees/evaluation`, on branch `eval/evaluate-and-evolve` (from `1cc1173`), with its own preview port (4317), and keeps
its log here instead of in `docs/SESSION-STATE.md`. Merge into `dev` only when the other session has committed or finished.

| Phase | State | Output |
|---|---|---|
| 1. First principles | Done | `FIRST-PRINCIPLES.md`: must / should / must never, 10 hypotheses (H1–H10) |
| 2. Simulated users | **Done**: 66 jobs, 50% solved, 36% workaround, 9% wrong, 5% impossible | `PERSONAS-AND-JOBS.md`, `ASSUMPTIONS-AUDIT.md`, `cards/*.md`, **`USE-CASES.md`** (summary, top 10, hypotheses, heuristics, 10 questions for the owner) |
| 3. Does everything work | **In progress**: property tests, pre-filled values audit, lost first tap done; all 26 e2e suites running in the background | `COVERAGE-MATRIX.md` |
| 4. Speed and smoothness | Not started | `PERFORMANCE.md` (phone part needs the owner) |
| 5. Evolution | Not started | `FEATURE-EVOLUTION.md` |
| 6. Build and report | Not started | `PLAN.md` |

## How to resume if this session stops

1. Work in `.claude/worktrees/evaluation` (branch `eval/evaluate-and-evolve`). Do not edit the main folder: another session uses it.
2. Phase 2 cards: one file per area in `docs/evaluation/cards/`. Expected: `savings-investing.md`, `loans.md`, `tax.md`,
   `everyday-business.md`, `memory-layer.md`. Any file missing = that area's helper did not finish: re-run it with
   `docs/evaluation/AGENT-BRIEF.md` and its job ids from `PERSONAS-AND-JOBS.md` (ports 4811 to 4815; scratch folders under the
   session scratchpad `eval/<area>`, which may be gone after a reboot).
3. Then: merge the cards into `USE-CASES.md` (summary by gap type, top gaps), check each helper's strongest claims in the code before
   relying on them, then Phase 3 (`COVERAGE-MATRIX.md`) and Phase 4 (`PERFORMANCE.md`; run browser timings only when no other browser
   work is running; the phone part needs the owner).

## Findings so far (checked against the code unless marked)

| Area | Finding | Checked |
|---|---|---|
| Loans (11 jobs) | Maths matched an independent model to the paisa in every job. 7 solved, 2 with a workaround, 1 mildly misleading, 1 impossible | helper's oracle |
| Loans J22 | **No calculator answers "prepay or invest"**, the brief's headline use case. Two tools, outputs not comparable | helper |
| Loans J28 | Extra EMI planner opens with **₹5,000 pre-filled** in "Extra paid with every EMI" (`loans.ts:271`); Pay off several loans too (`:903`). Filling only the yearly lump gives a silently wrong answer | **yes** |
| Loans J30 | Home loan tax saving uses the slab without 4% cess by default; the cess is only a hint on the slab field ("add 4% cess, so 30% becomes 31.2%"). 80C-used defaults to 0 under More options | **yes** (the helper wrongly said cess is not mentioned) |
| Search | One literal phrase, not words: "home loan emi", "EMI calculator", "prepay or invest", "mortgage" find nothing | helper |
| Input | "50L", "1L", "50 lakh", "1cr" rejected with a bare "Enter loan amount" | helper |
| Loans J21/J25 | "Reduce tenure or EMI" shown one at a time under More options, never side by side | helper |
| Search (code) | **H1 confirmed.** `ToolsScreen.tsx:15`: the whole query must be one substring of a title, blurb or keyword. Single words work ("sip", "scss", "xirr"); any phrase in a person's words finds nothing ("1 lakh every year", "10k per month sip", "senior citizen scheme", "how long will it last") | **yes** |
| Investing (17 jobs) | 8 solved, 8 with a workaround, 1 minor wrong (J11 SWP months one short of the total paid), 0 impossible. All other numbers matched python decimal | helper's oracle |
| Investing J03 | The two goal-SIP calculators give different answers for the same inputs (₹8,077.62 vs ₹7,828.16) | helper, to check in Phase 3 |
| Investing J04/J06/J13 | No "when will I reach X" date; no FD-vs-SCSS or FD-vs-equity comparison (3 tools, ~20 taps) | helper |
| Investing J01 | "In today's money" exists only via More → Use in another tool → a 55-row list → Inflation (~8 taps) | helper |
| Input J02 | "10k" accepted visually, then "Enter investment amount" with no hint that the letters are the problem | helper |
| Bug J08 | First tap on a picker after typing in an amount box can miss: the box's hint disappears on blur and the picker moves up 22 px. Same class as the known Add-expense first-tap issue in `docs/TESTING.md`. Seen in Playwright, not yet on a phone | helper, to check in Phase 3 |
| Minor | "Checked against Excel XIRR…" line shows on the two-value return screen; "Use in another tool" lists unrelated tools (Discount, GST, Fuel) | helper |
| **Tax: example values count as input (P1)** | **Income tax: old vs new opens with ₹15 lakh salary, ₹1.5 lakh 80C, ₹25,000 80D and ₹2 lakh home-loan interest filled in, none marked `example`** (`tax.ts:73`), so the app's own "Uses example values for …" line (`ToolScreen.tsx:477`) never shows. A person with no home loan who types only a salary gets an old-regime figure with a ₹2 lakh deduction they do not have. Helper saw the same in advance tax (₹50,000 TDS, "4 months late"), 44ADA (₹8 lakh expenses), LTCG harvest, home loan benefit | **yes** for income tax |
| Tax (9 jobs) | Every figure matched a hand calculation from the Finance Bill 2026 memorandum and the Income-tax Act 2025 gazette, **once the example values were cleared**. 6 solved, 3 with a workaround | helper's oracle (independent; HRA city list from news only) |
| Tax J44 | Advance tax answers "interest if you never pay" (₹10,860), not "what do I pay now" (₹90,000 by 15 Dec, interest ₹2,160). Cumulative amounts, ISO dates ("2026-06-15") | helper |
| Tax hints | Hints show only while a box has focus: the 80C → s.123 mapping, the cess note, "self and family only" on 80D. HRA's "one of the 8 cities" never lists the cities | helper; 80C hint text **yes** |
| Tax hand-offs | HRA, home-loan benefit and take-home all have to be retyped into Income tax | helper |
| Everyday + business (18 jobs) | 7 solved, 8 with a workaround, **3 wrong or misleading**, 0 impossible | helper |
| **Defaults that change the answer (pattern)** | A/B sample size defaults to "Absolute" lift (`metrics.ts:271`): "3% base, 10% lift" gives 115 visitors / 1 day instead of 53,211 per variant / 22 days. Marks and GPA keeps sample credits 4, 3, 2 (80.64% instead of 78.40%). Compare pack prices starts row 1 in g and row 2 in kg. Gold bill's rate box is 24K; a jeweller's 22K rate typed there gives ₹91,365 instead of ₹99,671. Same pattern as the tax example values and the Extra EMI ₹5,000 | A/B **yes**; others helper |
| Keypad (J70) | "+ 18%" adds 18% of the number to its left (what people expect). "5900 − 18%" gives 4,838, not the pre-GST 5,000. "3480 + 10% ÷ 5" needs brackets. Copy asks "with or without commas" first | helper |
| Currency offline (J68) | Opens from saved rates and says so. 100 USD shows 10 decimals (9,494.8727687049). After going offline mid-session it still says "refreshed within the last 6 hours" | helper |
| 200% font | No sideways overflow; "Discount" title breaks "Discoun / t", tab "Calculate" cut to "Calc…", docked result bar covers a hint | helper |
| Gaps | Age only "as of today"; World time has Los Angeles but not San Francisco; Tip and split has no "I paid, others owe me"; payback shows 9.5238095238 months | helper |
| Investing (code) | H2 mostly rejected: assumptions are stated in notes; missing is a **switch** (yearly SIP start/end of year: ₹2.1 lakh at 12%, 10 years). Loan compare leaves GST on the fee out | **yes** |

## Owner direction, 2026-11-24 (after Phase 2)

- Pre-filled values are intended: not a gap (recorded in `USE-CASES.md` §3).
- The audit so far felt shallow ("lame"). Owner wants depth on **all four**: visual design quality, feel on the real phone, living
  with it over weeks, strategy and delight. Added work:
  - `LONG-TERM.md`: a year of simulated use with a fake clock (helper, port 4816).
  - `STRATEGY.md`: competitors, store reviews, habit and delight (helper, web research).
  - `DESIGN-CRITIQUE.md`: every screen against the calculator page, before/after mock-ups (me, after the e2e run).
  - `PERFORMANCE.md`: browser timings after the e2e run; the phone (Calc QA) when the owner says it is free.

## Step 1 fixes (owner: "start working on step 1 but do not screw around with the session that is going in parallel")

**Coordination:** the other session runs its own whole-app plan (`docs/EVOLUTION-PLAN.md`, on `dev`). Before starting, `dev`'s
committed work was merged into this branch (`f9b9ad5`); its uncommitted work (backup encryption, auto backup, storage) was not touched.
Items it had already done were dropped from Step 1 (lost first tap = its L1; stale tests = its T6; plurals/durations = its C7). Items
it has planned were left to it (start-up lazy loading = its E3; design polish incl. number wrapping and tab labels = its batch 22).
Mark-paid duplicate / cap warnings wait: they touch `store/` files it is editing.

| Item | Commit | Evidence |
|---|---|---|
| Tools search understands people's words | `b765054` | 43 tests from the personas' real phrases; "home loan emi" → Loan EMI first in the browser |
| Number boxes read 10k, 1L, 10 lakh, 2.5 crore; exact digits shown on leaving the box | `b1159af` | 4 tests; browser: "50L" → ₹43,391.16 (independent 43,391.16), box shows 50,00,000. Phone number pad has no letters: helps paste and keyboards |
| Goal SIP tools explain their difference; no "Open question" | `9f6694c` | tests updated to forbid the phrase |
| Currency to 2 places, rate to 4 | `81d27d9` | 1,080 tool tests pass. Payback months left: it belongs to the Decimal places setting, not a one-off |
| Advance tax: "Pay by <next date>" first; readable dates; false rounding note fixed | `a74a2cc` | 5 tests (J44 by hand: ₹90,000 by 15 Dec, ₹2,160 already due); screenshots 100% and 200% |

Verification: `npm run check` 4004 passed / 16 skipped; build clean; `smoke.mjs` 82/82 (own port 4319); all 26 e2e suites running,
failures to be compared by ID against `f9b9ad5` (the code before these fixes).

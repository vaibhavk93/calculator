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
| 2. Simulated users | **Running** (loans and investing done; tax, everyday, memory still working) | `PERSONAS-AND-JOBS.md`, `ASSUMPTIONS-AUDIT.md`, `cards/*.md`, then `USE-CASES.md` |
| 3. Does everything work | Not started | `COVERAGE-MATRIX.md` |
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
| Investing (code) | H2 mostly rejected: assumptions are stated in notes; missing is a **switch** (yearly SIP start/end of year: ₹2.1 lakh at 12%, 10 years). Loan compare leaves GST on the fee out | **yes** |

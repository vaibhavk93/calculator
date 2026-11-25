# Phase 3: does everything work?

Started 2026-11-24 in the evaluation worktree (branch `eval/evaluate-and-evolve`, clean of the other session's edits).

## 1. Baseline

| Check | Result |
|---|---|
| `npm run check` | 3886 passed, 16 skipped (147 files), including the 11 new property tests below |
| `npm run build` | Clean. **One JavaScript file of 884 KB (284 KB gzip)**; Vite warns about chunks over 500 KB. Input to Phase 4 |

## 2. Money maths: oracles, properties, metamorphic tests (`src/engine/properties.test.ts`, new)

60 seeded cases each (reproducible), across rates 0–20%, 1–30 years, ₹500 to ₹1 crore.

| Kind | What is checked | Result |
|---|---|---|
| Independent oracle | Yearly SIP (start of year), monthly SIP (start of month), lump sum, EMI against closed-form formulas written in the test | Pass |
| Property | Value ≥ invested at return ≥ 0; equals invested at 0%; more years / higher rate / bigger deposit never gives less (SIP, yearly, lump sum, RD); a schedule paid at its EMI ends at zero with total ≥ loan | Pass |
| Metamorphic | Doubling deposits doubles SIP, yearly, lump sum, RD and EMI; the goal-SIP answer, invested, reaches the goal; the two goal-SIP engines agree when nothing is saved; SWP length unchanged when money and withdrawal both double | Pass |
| **Proof the suite bites** | Switched the yearly engine to end-of-year deposits (the ₹2.1 lakh difference): the yearly oracle failed; restored, all pass | Done |

**Conclusion for H7 so far:** the investing and loan engines are right, as all four use-case helpers also found to the paisa. The
wrong answers people get come from **defaults, conventions and the screens**, not from the formulas. H7 stays open for the tax and
small-savings engines (Phase 3, next).

## 3. Findings checked in the code during Phase 3

| Finding | Evidence | Severity |
|---|---|---|
| The two goal-SIP calculators disagree when money is already saved (₹8,077.62 vs ₹7,828.16): one grows savings yearly, one monthly. They agree exactly with nothing saved (property test above), so it is a convention, not a bug | `savings.ts:491`, `properties.test.ts` | Trust |
| **Goal SIP by date shows the person a developer note**: "Open question: the older 'SIP for a goal' tool grows saved money once a year instead…", and a test requires that text (`goalSipDateSpec.test.ts:47`) | `savings.ts:491` | Trust: the app tells the user it does not know which answer is right |

## 4. Pre-filled values that change the answer (the most common way to a wrong number)

A scan of every field of every calculator (2026-11-24): **199 number fields open with a value, in 65 of 71 calculators; only 4 are
marked `example`** (the flag that makes the result say "Uses example values for …", `ToolScreen.tsx:477`). Most are harmless: a main
input (loan amount, salary) shows a worked answer on open and is obviously typed over, or the value is 0, or it is a standard
(12% EPF share, 5% significance, 80% power). The dangerous ones are **optional fields holding a non-zero value**, which stay in the
sum after the person changes the main inputs:

| Calculator | Field | Opens with | Where | Effect seen in Phase 2 |
|---|---|---|---|---|
| Income tax: old vs new | Home loan interest | ₹2,00,000 | visible | Old regime gets a ₹2 lakh deduction the person may not have (₹82,450 vs ₹1,44,850 saving) |
| Income tax: old vs new | 80C, 80D | ₹1,50,000, ₹25,000 | visible | Same: deductions assumed |
| Income tax: old vs new | Basic + DA | ₹6,00,000 | More options | Feeds HRA and NPS limits silently |
| Extra EMI planner | Extra paid with every EMI | ₹5,000 | visible | Filling only the yearly lump gives ₹19.5 lakh saved instead of ₹10.3 lakh |
| Pay off several loans | Extra each month | ₹5,000 | visible | Same pattern |
| Advance tax | TDS; months late | ₹50,000; 4 | visible; More options | ₹1.2 lakh due shown as ₹70,000; interest assumes you never pay |
| Freelancer tax (44ADA) | Actual expenses | ₹8,00,000 | visible | ₹93,600 vs ₹1,82,000 |
| Marks and GPA | Credits | 4, 3, 2 | visible (rows) | 80.64% instead of 78.40% |
| A/B sample size | Lift measured as | Absolute (a choice, not a number) | visible | 115 visitors instead of 53,211 per variant |
| Compare pack prices | Units | g in row 1, kg in row 2 | visible | "Dearer by 10,28,57,042%" |
| Gold jewellery bill | Rate box | labelled 24K | visible | A jeweller's 22K rate typed there: ₹91,365 instead of ₹99,671 |
| Home loan tax benefit | 80C already used | 0 | More options | Overstates the benefit for most salaried people |

**Rule for the fix (Phase 6, app level):** an optional field opens empty. A main field may show an example only if it is flagged
`example`, so the result says so until it is changed. A choice that changes the answer by orders of magnitude (absolute vs relative
lift, units) defaults to what the person most likely means and shows the other in words next to the result. A test in
`src/features/tools/` should enforce "no optional number field has a non-zero default unless flagged example".

## 5. First tap after typing is lost (layout moves under the finger)

**Reproduced in the browser with a real touch tap** (`page.touchscreen.tap`, 360 px, PPF): type in "Yearly deposit", tap "Total years"
once. The box's hint disappears as the box loses focus, the picker moves up **22 px**, and the tap lands on empty space: the sheet does
not open. Not yet tried on the phone.

**Root cause, app level:** field hints are shown only while the box has focus, and their line collapses when it is gone. Every screen
with a hinted field above another control has this. The same focus-only hints hide useful text the tax helper needed (the 80C → s.123
mapping, "add 4% cess", "self and family only"). The known Add-expense first-tap issue in `docs/TESTING.md` is the same class (an error
line appearing on blur). **Fix direction:** reserve the hint's line (or show hints always), so blurring a box never moves what is below
it; then the first tap always lands. One CSS/component change, then the smoke and form suites.

## 6. All 26 browser suites (run in the worktree, 2026-11-24, while 5 helpers also ran browsers)

**15 of 26 passed.** Compared with the 2026-11-11 record (`docs/E2E-STATUS-2026-11-11.md`):

| Suite | 11 Nov | Now | Reading |
|---|---|---|---|
| qa-cross | 25 / 44 | 25 / 44 | Unchanged, still never triaged |
| shell | 37 / 286 | 37 / 286 | Unchanged |
| tools1 | 31 / 461 | 31 | Unchanged count; includes stale expectations (e.g. "Loans 13", there are 14 calculators) |
| qa-tools | 82 / 163 | 66 / 163 | Better (the B-23 fix) |
| budget | 5 / 119 | 1 / 121 | Better; B-22 left |
| qa-budget-new | 6 / 111 | 5 / 111 | Unchanged known list |
| notes-todo | 5 / 48 | 4 / 48 | N36, N43, N45 known; N39 stale ("Saved to Notes") |
| calculator | 25 / 282 | 29 | +4, likely load (two were flaky on 11 Nov); includes 12 cursor-editing cases (typing or deleting mid-expression) — recheck on a quiet machine |
| tools2 | — | 8 / 208 | **All 8 are one stale step**: they look for a tile "SIP: monthly investing", renamed "SIP: regular investing" |
| qa-notes-due | — | 15 / 77 | Includes stale wording: N-057 "Saved to Notes"; **N-008 expected "1 notes and lists", which the Round 36 plural fix corrected to "1 note or list"** (a test that encoded the grammar bug) |
| phase2 | green | 1 failure | Recheck on a quiet machine |

**Reading:** no suite shows a new app regression attributable to today's changes. The red is mostly (a) tests left behind by
renames and wording changes, and (b) two suites never triaged (`qa-cross`, `qa-tools`). Updating the stale expectations is cheap and
would make the suites a usable gate again: a Phase 6 item. A per-ID baseline comparison was not done (it needs a quiet machine).

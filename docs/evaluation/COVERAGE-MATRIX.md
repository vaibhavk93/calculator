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

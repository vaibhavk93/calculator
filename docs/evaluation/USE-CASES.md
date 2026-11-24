# Phase 2: what happened when 8 personas tried 66 real jobs

Every job was tried in the real app in a browser at 360 px, in the persona's own words, against an answer computed independently.
The cards are in `cards/` (one file per area); this is the summary. "Checked" means I confirmed the cause in the code, not only the
helper's report.

## 1. Outcomes

| Outcome | Jobs | Share |
|---|---|---|
| Solved | 33 | 50% |
| Solved with a workaround (extra taps, two tools, hand comparison, a hidden option) | 24 | 36% |
| Wrong or misleading answer | 6 | 9% |
| Could not be done | 3 | 5% |

| Area | Jobs | Solved | Workaround | Wrong | Could not |
|---|---|---|---|---|---|
| Savings and investing | 17 | 8 | 8 | 1 | 0 |
| Loans and EMI | 11 | 7 | 2 | 1 | 1 |
| Tax and salary | 9 | 6 | 3 | 0* | 0 |
| Everyday and business | 18 | 7 | 8 | 3 | 0 |
| Notes, reminders, budget, cross-tab | 11 | 5 | 4 | 1 (J90 partial) | 1 |

\* Tax is "0 wrong" only because the helper cleared the pre-filled example values first. A person who does not would get wrong answers
in J40, J44 and J46 (section 3, gap 1).

**The maths is not the problem.** Every figure the helpers could check matched an independent calculation (to the paisa for loans;
from the Finance Bill 2026 memorandum and the Income-tax Act 2025 gazette for tax), and the Phase 3 property tests agree. People get
wrong answers from what the screens do around the maths.

## 2. Gap types (a job can have several)

| Gap type | Jobs | What it mostly was |
|---|---|---|
| Hidden assumption | 32 | Pre-filled values that stay in the sum; conventions stated only in a note under the result; a 24K label where a 22K rate is typed |
| Hard to find | 26 | Search finds nothing for a phrase; the right option under More options; two near-identical tools |
| Vocabulary mismatch | 23 | "XIRR" for return, "in hand", "senior citizen scheme", "feet", "date difference", "1L", "10k" |
| Input friction | 19 | "50L", "1cr", "10k" refused with "Enter amount"; "3 years" typed as EMI number 36; the lost first tap |
| Missing output | 14 | No "when do I reach X", no side by side, no "what to pay now", no "was / now" |
| Trust | 13 | Two goal-SIP tools disagree and say "Open question"; 10 decimals on money; an XIRR "checked" line on a CAGR screen |
| Missing capability | 11 | Prepay or invest; mark a loan EMI paid into Budget; age on a future date |
| Cross-feature break | 6 | Due's "Mark paid" does not reach Budget for a saved calculation; tax tools do not feed each other |
| Error or dead end | 1 | |

## 3. The top gaps, ranked by harm × how many people hit it

> **Owner decision, 2026-11-24:** pre-filled values in calculators are intended ("this is fine"). Gap 1 below is kept as a record of
> what was found, but it is **not** to be fixed or re-proposed. Choices that change what a number *means* (A/B lift type, pack units,
> the 24K label, GPA credits) are a separate question and stay open.

| # | Gap | Jobs | Checked | Harm |
|---|---|---|---|---|
| 1 | **Pre-filled values count as real input.** 199 number fields open with a value in 65 of 71 calculators; 4 are flagged as examples. Income tax opens with ₹2 lakh home-loan interest, ₹1.5 lakh 80C, ₹25,000 80D; Extra EMI with ₹5,000 a month; advance tax with ₹50,000 TDS; A/B test with "absolute" lift (460× off); GPA with credits 4/3/2 | J28, J40, J44, J46, J47, J30, J63, J64, J72, J96 | **yes** (`tax.ts:73`, `loans.ts:271`, `metrics.ts:271`, `COVERAGE-MATRIX.md` §4) | Wrong tax and money figures, confidently shown |
| 2 | **Search needs the whole phrase.** `ToolsScreen.tsx:15` matches the full query as one substring. 7 of 9 tax searches, every investing phrase, "home loan emi", "EMI calculator", "gst included", "feet" find nothing | ~40 of 66 jobs | **yes** | People conclude the app cannot do it |
| 3 | **Numbers in Indian shorthand refused.** "1L", "50L", "10 lakh", "1cr", "10k" give "Enter loan amount" with no hint that the letters are the issue | J02, J20, J23, J40 + | helper (×3) | Friction on the first input of a money job |
| 4 | **"Prepay or invest" cannot be answered**, the brief's own headline use case (`PRD.md` §5) | J22 | helper | The app's core promise |
| 5 | **A saved calculation's reminder does not reach Budget.** EMI → save → monthly reminder works; "Mark paid" adds nothing to Budget; the workaround creates a duplicate monthly row titled "Bills" | J89, J81 | helper | The "memory layer" differentiator breaks at the last step |
| 6 | **No side-by-side and no "when".** Reduce EMI vs tenure, same EMI vs same term, FD vs SCSS, FD vs equity, "when will I reach 1 crore" all need two runs or hand bisection | J04, J06, J13, J21, J25 | helper | The next question goes unanswered |
| 7 | **The first tap after typing is lost** (focus-only hints collapse, controls move 22 px) | J08, Add expense | **yes** (touch-reproduced, `COVERAGE-MATRIX.md` §5) | Every form; feels broken |
| 8 | **A deleted expense cannot be recovered** after the ~8 s Undo bar; it is kept 7 days but no screen shows it. Notes have a Trash, Budget does not | J90 | **yes** | Breaks "every delete is undoable" in practice |
| 9 | **Two answers for one question**: the goal-SIP tools disagree with savings, and one shows the user a developer's "Open question" note | J03 | **yes** (`savings.ts:491`) | Trust |
| 10 | **Answers to a different question**: advance tax shows interest if you never pay, not what to pay by 15 Dec; amounts cumulative; ISO dates | J44 | helper | Tax decisions |

Also seen, smaller: yearly SIP has no end-of-year switch (₹2.1 lakh at 12%, 10 years); "in today's money" takes ~8 taps; currency
shows 10 decimals; net worth hidden behind an unlabelled eye; ₹5,00,000 wraps mid-number at 360 px; tick boxes on a grocery list are
off by default; at 200% font "Calculate" and "Budget" tab labels clip and "Discount" breaks mid-word.

## 4. Hypotheses from Phase 1

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | People search in their own words and find nothing | **Confirmed**, the biggest single cause (gap 2) |
| H2 | Results hide assumptions | **Narrowed**: assumptions are written in notes (code audit); the harm comes from pre-filled values and missing switches (gap 1) |
| H3 | Results answer the first question, not the next | **Confirmed** (gap 6, 14 "missing output") |
| H4 | The savings group is fragmented | **Confirmed in part**: two goal-SIP tools disagree; SIP with a starting amount needs two tools; lump sum compounds yearly while SIP compounds monthly, so "12%" means two returns |
| H5 | Indian number shorthand is refused | **Confirmed** (gap 3) |
| H6 | Hand-offs between tabs break | **Confirmed** at the last step (gap 5); calculation → note → reminder works |
| H7 | Some unaudited calculator is wrong | **Not found so far**: every checked figure matched; property tests pass. Open for small savings and tax edge cases |
| H8 | Slow start, dropped frames | Phase 4 |
| H9 | Terms are not explained at the point of choice | **Confirmed** for tax (hints only while focused; HRA's "8 cities" never listed) and XIRR / CAGR |
| H10 | No plain "so what" | **Confirmed in part**: balance transfer and loan compare say "worth it"; most results do not |

## 5. Heuristic view (Nielsen's 10), from the cards

| Heuristic | Where the app is weakest |
|---|---|
| Match between system and the real world | Search vocabulary, "1L", "XIRR", 24K label, absolute lift |
| Error prevention | Pre-filled values; units that differ row to row; the lost first tap |
| Recognition rather than recall | Options under More options; hints only while focused |
| Help users recognize and recover from errors | "Enter amount" when the letters are the issue; no expense Trash |
| Flexibility and efficiency | No side by side; "in today's money" in 8 taps |
| Consistency | 12% compounds yearly in one tool and monthly in the next; two goal-SIP answers |
| Visibility of system status | Currency "refreshed within 6 hours" while offline |
| Aesthetic and minimalist design | Strong on the calculator page; long notes under results elsewhere |
| User control and freedom | Good on notes (Trash, undo); weak on budget |
| Help and documentation | Formulas and sources shown (a strength); terms not explained |

## 6. For the owner to confirm (predicted, not observed)

These come from persona reasoning, not from watching a person. Confirm or reject:

1. Would you type a question ("1 lakh every year 12% 10 years") into Tools search before browsing groups?
2. Do you type "50L" or "1cr" in money boxes?
3. Do you read the note under a result before acting on the number?
4. Did you assume the yearly SIP puts money in at the start of the year?
5. When Income tax opens with numbers in it, would you have cleared the home-loan interest if you have no home loan?
6. Do you want Due's "Mark paid" on a loan EMI to add the payment to Budget?
7. Would you use a "Prepay or invest" calculator monthly, as the brief says?
8. Is a Budget Trash (deleted expenses kept 7 days, restorable) worth a screen?
9. Do you need "when do I reach X" (a date) more than "how much SIP do I need"?
10. Is the net-worth number hidden by default what you want?

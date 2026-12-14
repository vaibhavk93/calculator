# Devil's advocate, the plan, and the handoff pack

## A. The case against this redesign

Written against my own work, because nobody else will.

| # | The objection | How serious | Answer |
|---|---|---|---|
| 1 | **The comparison-led hero rests on one study.** C4 is a single field experiment in a different product, on a different population | **Serious** | It is labelled a hypothesis everywhere it appears. The fallback is one line of copy, not a rebuild |
| 2 | **There is no way to know if any of this works.** No analytics, one user, no A/B | **Serious and permanent** | Accepted and stated on the Strategy board. Every claim is argued from a rule, a cited study or the owner's judgement |
| 3 | **The pace mark can read as permission to spend.** "₹2,850 a day" is an allowance | Real | It is the same risk the gray-area variant flagged. The words put "left" first and the pace second |
| 4 | **Competitor research saw no actual screens.** The teardown is store text and reviews | Real | Which is why conventions only confirm what Calc already does; the design decisions come from the craft sources |
| 5 | **The whole redesign assumes five tabs.** If the Money redesign (D3) is adopted, Budget merges with Due | **Blocking** | Named as decision D3 in doc 04. The boards are structural, so most survive a merge, but the navigation would change |
| 6 | **A 31-cell heatmap at 30px is below the 44px AAA target.** It is above the 24px AA floor | Minor | Noted on the Infographics board; each cell has a text label and there is a list alternative |
| 7 | **The seven-day strip is a new chart on the calmest screen** | Minor | It earns its place only if the owner finds it useful on the phone; it is the first thing to cut |
| 8 | **None of this is built.** The repo has none of these screens | True | This is a design pass, not an implementation. Doc 05 says what the code change would be per item |

## B. Pending, by area

| Area | What is pending |
|---|---|
| **Product** | D1–D9 in doc 04, with **D3 blocking**. Whether the seven-day strip and the pace mark ship at all |
| **Backend / engine** | Nothing is blocked. Three ADD rows touch `src/lib`: `usageState()`, the crossing snack, and the batch entry-cap check |
| **Data** | No analytics, by design, for ever. The owner's own phone is the only test population |
| **Legal** | Whether CCPA 2023 binds a free offline app; the gazette text of the final 13 patterns; the hosted privacy policy; the Play SMS declaration |
| **Ops** | Reminder delivery on a killed process, still unproven after four rounds; CSV export unproven on a phone; auto-add never run against a real bank message |
| **Design** | The 11 gray-area variants need a yes or no each. Hindi and other scripts untested. 200% font untested on the new boards |

## C. A dated plan

The source prompt's 20 December code freeze is a Paytm constraint and does not apply here. The real
constraint is that the release is on hold and the target is the QA copy on the owner's phone.

| When | What | Why this order |
|---|---|---|
| **Now, 15 minutes** | Answer **D3** (Money redesign: yes or no) | Four other decisions and every screen hang off it |
| **Same sitting** | Answer **D2** (80% line) and **D7** (over-limit bar) | One-line changes that touch every limit row |
| **Day 1** | Fix the over-limit bar; add "no pace once you are over" in words; mark a future month as future | Pure presentation, no data model change |
| **Day 1** | Confirm **B-23** (`-500` saving as `+500`) and **ST10** with a test run | A wrong sign in a money field is the worst bug class here |
| **Day 2** | `usageState()` in `src/lib` with tests, then the empty and after-a-gap screens | The one change that stops the app misleading a returning user |
| **Day 2–3** | The comparison line and the pace mark on the home hero | The redesign's core idea, smallest honest version |
| **Day 3** | A success line after a manual add; persist the bill-guess dismissal | Consistency fixes found in the code |
| **Then** | `e2e/smoke.mjs` plus `shots-matrix` at 360/412px, 100/200% font, dark and light, **and look at the screenshots** | The project's own rule: a UI change is not done until this passes |
| **Then, owner only** | Hand over masked bank-message examples; watch suggestions for a week; decide auto-add | Everything about SMS is synthetic until this happens |
| **Not scheduled** | Play release, privacy policy, SMS declaration | On hold since 2026-11-25 by the owner's decision |

## D. Handoff pack

### D.1 Where everything is

| Item | Path |
|---|---|
| Requirement, simplified and in full | `01-requirement-simplified.md`, `02-requirement-end-to-end.md` |
| What the system really does | `03-system-capabilities.md` |
| Decisions and open questions | `04-decisions-and-open-questions.md` |
| Gap analysis | `05-gap-analysis.md` |
| Research round 1 (behaviour, law, accessibility) | `06-design-research.md` |
| Research round 2 (competitors, craft) | `06b-competitor-design.md` |
| Front-end plan and state matrix | `07-frontend-plan.md` |
| Month-engine simulator | `08-month-simulator.html` |
| 50 variants, 10 flows | `09-exploration.md`, `prototypes/explore.html` |
| Dark-pattern lab | `prototypes/lab.html` |
| Final screens, repo copy | `final/home.html` |
| **The redesign canvas** | https://claude.ai/artifact/HnFrhiRBybyXzg96d6him8 |

### D.2 Copy deck (the lines that carry meaning)

| Where | Line |
|---|---|
| Home hero | "Spent so far in January" · "₹9,900 less than the same 18 days of December." |
| Pace | "₹39,900 left, and you are ₹14,700 under the pace for day 18." · "About ₹2,850 a day for the 14 days left." |
| Over the limit | "Food is over by ₹100" · "Over the limit by ₹100, with 13 days of the month left." |
| Close to the limit | "Shopping has ₹1,000 left" |
| After saving | "Saved. January is now ₹21,300." + Undo |
| Empty | "Nothing logged yet" · "Add what you spent today. An amount and a word is enough." |
| After a gap | "Last entry 19 days ago" · "That is almost certainly not everything you spent, so the limit, the pace and the comparison are switched off until there is enough to compare." |
| First week | "A week of entries is enough for the month total, the comparison and the category breakdown to mean something." |
| Statement cycle | "Billed on 15 January, due 2 February. This is the figure on the bill, not the figure for January." |
| Card bill | "A card bill you pay is not spending: it moves money you already counted." |
| Limit change | "A January-only change leaves February at ₹8,000." |

### D.3 Values that need the owner's sign-off

| Value | Current | Who decides |
|---|---|---|
| "Close to the limit" threshold | 80% | owner (D2) |
| "Needs a look" row count | 2 on the new home, 3 in code | owner |
| Lapsed window | 14 days | owner |
| "First week" window | 7 days / 20 entries | owner |
| Heatmap cell size | 30px (AA, not AAA) | owner |
| Whether the seven-day strip ships | drawn | owner |
| Whether the pace mark ships | drawn | owner |

### D.4 Validation plan, honest about having one user

| What to test | How | What counts as success |
|---|---|---|
| Taps per entry | Count them on the owner's phone, old sheet vs new | No more than today's; ideally fewer |
| Does the home answer "can I spend?" | Owner opens it cold for a week and says what he read first | The comparison or the "left" figure, not the raw total |
| Is the pace mark understood | Ask the owner to explain the mark without help | He describes it as "where I should be by now" |
| Does the after-a-gap screen avoid feeling told off | Owner returns after a real gap | He does not describe it as nagging |
| Accessibility | TalkBack pass on the new screens; 200% font; dark and light | Amounts read correctly, nothing clipped, every control reachable |
| Correctness | `npm run check`, then `e2e/smoke.mjs`, then look at the screenshots | Green, and the screenshots look right |

### D.5 Canvas click-through checklist (for the owner — I cannot sign in)

- [ ] Open the canvas; the first row is nine phone screens, left to right
- [ ] On "Home — settled month", press **Add expense**; it opens the Add board
- [ ] On the Add board, press **Add**; it opens "Just after saving"
- [ ] On the home board, press **All 6 entries**; it opens "Where it went"
- [ ] On "Where it went", press **Limits**; it opens "Food is over its limit"
- [ ] On "Where it went", press **Paid with**; it opens the cards and cycle board
- [ ] Row 2: the two light boards use the same layout with different colours
- [ ] Row 3: Evidence, Infographics, Strategy, Hooks, Lab, How it is built
- [ ] The Lab board is labelled "research only" and nothing links into it

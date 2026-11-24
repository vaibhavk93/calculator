# Phase 1: first principles

Part of the evaluation run from `docs/prompts/EVALUATE-AND-EVOLVE.md`, started 2026-11-24. This phase reasons from what the app is
for, before looking at how features are built. Its output is a set of **hypotheses**: things the reasoning predicts are wrong or
missing. Phases 2 to 4 test each one with evidence; nothing here is a finding yet.

## 1. Who, when, and what they need

The brief (`docs/PRD.md`) names one person: the owner, a product manager in India, replacing an ad-filled calculator app and five
finance websites. The Play Store widens that to people like him, and their families.

| Moment | What they bring | What they need back |
|---|---|---|
| Quick sum, split, discount, GST at a shop or desk | numbers in the head, one hand | the right number, instantly, no setup |
| A money decision (prepay or invest, old or new tax regime, which loan) | a question in their own words, some numbers, partial knowledge | an answer they can act on, the reasons, and what changes if an assumption changes |
| Planning ahead ("what does ₹1 lakh a year become", "when do I reach ₹1 crore") | a goal or a habit | a projection, year by year, in today's money too |
| Keeping track (bills, EMIs, spending, what I own) | a stream of small facts over months | nothing lost, reminded on time, totals that are always right |
| Coming back later | "what did I work out last month?" | the saved scenario, editable, not re-typed |

## 2. What the app must, should and must never do

**Must**
1. **Give a number that is right**, and show how it was reached (formula, inputs, sources). A wrong EMI looks exactly like a right one.
2. **Answer the question as asked**, in the person's words, without them first knowing which of 71 calculators holds it.
3. **Make every assumption that moves the answer visible**, and choosable when it moves it by more than about 5%.
4. **Never lose what was saved**, and undo every delete.
5. **Be instant**: the brief's own target is under 800 ms from a cold start to the first keystroke.
6. **Work offline** for all maths; only currency rates need the network.

**Should**
7. Answer the **next** question: year by year, the reverse ("how much do I need to put in"), the date ("when"), today's money.
8. Carry a number from one place to the next (calculation → note → reminder → budget) without retyping.
9. Say when a rate or rule may be out of date (it does, since Round 37 checked it).

**Must never**
10. Show a confidently wrong tax or rate figure (a missing calculator is recoverable; a wrong one is not).
11. Need an account, show ads, or send bank-message text anywhere.
12. Make a person pick the right tool from a list before they can ask their question.

## 3. The app as it is, held against that

71 calculators in 9 groups (Math 2, Money and shopping 6, Units and travel 3, Dates and health 5, Loans and EMI 14, Savings and
investing 24, Tax and salary 8, Business metrics 9), plus five tabs: Calculate, Tools, Notes, Due, Budget (with Portfolio inside).

What first principles say about that shape:

- **The calculator page is right by construction**: one job (arithmetic), instant, nothing to choose. It is the quality bar because it
  is the only screen where the person never has to translate their question into the app's structure.
- **Tools is organised by the app's maths, not by people's questions.** Seven of the 24 savings calculators (SIP, step-up SIP, lump sum,
  goal SIP, goal SIP by date, RD, PPF) are one model: money goes in on some pattern, grows at a rate, and you want the value, the
  deposit, or the date. A person has to know which variant fits before they can ask. The owner's yearly lump-sum question fell exactly
  into that gap.
- **Each result answers the first question.** "Next step" chips exist under some results, but whether they cover the next question
  people actually ask is unknown.
- **Business metrics (9 calculators) serve the owner's job**, not most Play Store users. That is fine as long as the module can be
  hidden; today modules exist for Budget and Notes, not for calculator groups.
- **The memory layer (Notes, Due, Budget) is the brief's differentiator** ("scenario persistence"). Its value depends on the hand-offs
  between tabs working, which no test follows end to end today (`qa-cross` is 25 of 44 failing, not triaged).

## 4. Hypotheses to test

Each will be confirmed or rejected in a later phase, with evidence.

| # | Hypothesis | Tested in |
|---|---|---|
| H1 | People search in their own words ("1 lakh every year", "12% XIRR", "how much will I have", "prepay or invest"); Tools search matches names and keywords, so many questions find nothing or the wrong calculator | Phase 2 (cards, search words) |
| H2 | Results hide assumptions that move the answer by more than 5%: deposit timing (the yearly SIP assumes start of year: ₹19,65,458 vs ₹17,54,874), compounding frequency, tax treatment, inflation | Phase 2 cards + a code audit of every investing and loan result |
| H3 | Results answer the first question but not the next one (year by year, the reverse, "when do I reach X", today's money), or the next one lives in a different calculator with nothing pointing to it | Phase 2 |
| H4 | The savings group is fragmented: the person must choose among 7 variants of one model before asking. A single planner (deposits: once / monthly / yearly / rising; ask for value, deposit or date; year-by-year table, nominal and real) would serve more jobs with fewer screens | Phase 2 scorecards, Phase 5 (needs the owner: a new screen) |
| H5 | Number entry fights Indian habits: "1L", "10 lakh", "2.5 cr", "1,00,000" pasted | Phase 2 + Phase 3 inputs |
| H6 | Hand-offs between tabs break or need retyping (save a result to a note, set its reminder, record the payment in Budget) | Phase 2 cross-tab jobs, Phase 3 |
| H7 | The 22 calculators never checked against an outside source contain at least one wrong figure under some input | Phase 3 oracles |
| H8 | The app misses the brief's 800 ms cold-start target, and long lists (Budget with thousands of entries) drop frames | Phase 4 |
| H9 | A person new to finance terms (SIP vs XIRR vs CAGR, old vs new regime) cannot tell which calculator or which option applies, and nothing explains it at the point of choice | Phase 2 (the first-time investor and tax personas) |
| H10 | Results show the formula but not the plain-words "so what" (is this good, what should I do, what would change it) | Phase 2 |

## 5. What a from-today design would be (to compare against, not to build wholesale)

THE-PLAN section 9 rules out a full from-scratch redesign, so this is a yardstick, not a proposal:

- **Ask first, tool second.** One search box that takes a question in plain words and numbers ("1 lakh a year 12% 10 years"), opens the
  right calculator with the numbers filled in, and says which assumption it made.
- **A few deep models instead of many shallow tools.** Grow money, borrow money, tax this year, convert, and the everyday calculator.
  Each answers value, reverse and date, year by year, nominal and real.
- **Every result ends in an action**: save, remind, record, compare with another scenario.
- **Assumptions are first-class**: listed under the result, each one tappable to change.

Phase 5 will rank which pieces of this are worth moving toward, inside the current structure.

# Audit, lens 1: money consistency (2026-12-18)

Read-only audit of commit `bb92248` (branch `r1/phase1-data`), done in a clean worktree. Nothing in the app was changed. Each figure was traced from `src/lib/budget.ts` and `src/lib/cardBill.ts` to every screen that shows it, and the suspect cases were run as throwaway unit checks (deleted afterwards). Design R2 is out of scope; these are logic, data and flow findings only.

## Findings

| Id | Severity | What goes wrong (for a real person) | Where | Fix | When |
|---|---|---|---|---|---|
| MON-1 | high | A refund after the statement clears the whole card. The card page says "Nothing owed", but the bill still says ₹5,000 to pay, the reminder rings and Mark paid suggests ₹5,000. Paying that leaves a ₹5,000 credit. Checked: owed 0, stillOwed 5000, state upcoming. | `src/lib/cardBill.ts:158-162`; read by `bell.ts:113`, `paidWith.ts:89-94`, `cardPage.ts:72-77` | `stillOwed = min(max(bill − paidSince, 0), max(owed, 0))`, and the state follows it, so it can be paid. Add a test row to section 8. | before phone test |
| MON-2 | high | A card added today with "Owed on this card now" ₹20,000 (last bill already paid, these are new charges) shows straight away as a past bill, "5 days overdue", on the bill page and the Home row. Checked: closedOn 18 Nov, dueOn 5 Dec, pastDue true. | `src/lib/cardBill.ts:138,163,167` | While `openingOwedOn` is after `closedOn`, count the opening amount as this cycle's charges (`soFar`) and never mark it past due. The "Of that, your last bill" line (review 2026-12-15, line 57) can come later. | before phone test |
| MON-3 | high | In Not an expense, "Self transfer ₹20,000 → Add" saves ₹20,000 as ordinary spending. It counts in the month, the limits and the card owed, and a transfer that came in is added as money spent. | `src/features/budget/ImportScreen.tsx:346-349`, `src/lib/messageList.ts:66-68` | For selfTransfer and own money, save `settlement: 'transfer'` (no category). The label should say "Add as transfer". Decide whether ATM cash counts as spending. | before phone test |
| MON-4 | medium | A subcategory is deleted (Food › Swiggy). The Food page shows ₹400 spent, but its list holds both entries (₹1,400), and "all time" and Search also say ₹1,400. Checked. | `src/lib/budget.ts:900` (entryMatches), `:1492` categoryTotal, `CategoryPage.tsx:45,57-59` | Resolve the category the way `summarise` does (live parent and child only) inside `entryMatches`, or move those entries to the parent when a subcategory is deleted. | before release |
| MON-5 | medium | A weekly ₹500 bill not on autopay, left unticked since 1 Sep, shows December "planned" as ₹9,000 across 18 payments. Overdue payments from earlier months are counted inside this month's total. | `src/lib/recurring.ts:331-332` | Count at most the latest overdue payment, or show overdue payments as their own line outside Planned. | before release |
| MON-6 | medium | Someone starts on 28 Oct (₹2,000 in 4 days) and spends ₹30,000 in Nov. In December "usually ₹16,000" and Set ₹16,000, half of a real month. Checked. | `src/lib/limits.ts:94`, `:148-153` | Skip the first tracked month when its first entry falls after about day 7, or scale it by the days tracked. | before release |
| MON-7 | medium | The review Done page reads "Added 2 · ₹1,500" after a ₹1,000 payment and a ₹500 refund (or income). Money in is added as if it were spent. | `src/lib/messageReview.ts:51`, `ReviewPaymentsPage.tsx:80,145-146` | Record the kind with each outcome. Total only the spending, and list refunds and income on their own line. | before release |
| MON-8 | low | Paid with lists "Credit card, no card picked" as Cash. After a card is deleted, all of its charges this month move to "Cash". | `src/lib/paidWith.ts:66-68`; detach in `app.ts` deleteInstrument | Split the rest by mode: Cash, then "Credit card, no card named" and so on. Never call a card payment cash. | before release |
| MON-9 | low | A charge dated in February counts in "owed now" today: the card page, the credit used and Net worth card bills all include it. Checked: owed 9000, state noBill. | `src/lib/budget.ts:1026-1045`, `validateDate` `:239-248` | Count only entries on or before today in owed and Net worth. Show later ones as "scheduled". | before release |
| MON-10 | low | Search with Type = Refund shows "3 entries · −₹1,500" while each day row shows "+₹500". | `src/lib/budgetSearch.ts:95-96`, `SearchScreen.tsx:167` | For the refund type, use the plain sum shown with "+", the same as the day rows. | later |
| MON-11 | low | Refunds net off in the month total, the heatmap and the limits, but not in the Home day totals. A refund on the 1st makes "Spent" negative and "left" bigger than the limit. | `budgetHome.ts:32-33` vs `budget.ts:1385`, `homeFigures` | Choose one rule. At least clamp the Home figure at ₹0 spent and say "₹X refunded". | later |
| MON-12 | low | "Paid bills" and the "Last payment" key point list a bill payment dated before the opening-owed day, which the maths ignores. Edit lets a payment be moved there without a word. | `src/lib/cardBill.ts:193-201`; `validateExpense` has no `firstPaymentDay` check | Pass `owedCountsAfter` into `cardBillPayments`, and give Edit the same date rule as Mark paid. | later |
| MON-13 | low | At 20,000 entries an autopay run adds nothing, but the reminder still moves on and payments left still count down, so the bill disappears from view without a word. | `src/store/app.ts:763,1240-1253` | Stop the run (no move) when `addBillEntry` returns null for the cap, and show "Entries full". | later |
| MON-14 | low | "A day" means two things: on Home it is what you can still spend each day, on the category page it is what you spent on average. | `CategoryPage.tsx:97`, `budgetHome.ts:157-161` | Rename the tile to "Average a day". | later |

## Solid (checked, agrees everywhere)

- Every spend total goes through `countsAsSpend` and `signedAmount`, and the architecture test guards it.
- Money is `Dec` from end to end. Only percentages and bar levels use JS numbers.
- The card owed is one function (`cardOutstanding` / `cardMove`), shared by the bill, the card page, Net worth and Delete card.
- The bill keeps its rule: carried + charges − payments = bill, and owed equals cardOutstanding (`cardBill.test.ts` identity).
- Statement days clamp the same way in `cycleRange` and `lastCloseOn` (days 29, 30, 31, February).
- Dates are compared as "YYYY-MM-DD" text in local time. Nothing uses UTC, so IST midnight entries stay in their month.
- payCardBill: one entry, a twin check, the bank message linked, fees dated inside the opening amount raise it, and Undo puts everything back.
- Deleting a card detaches its entries and Undo restores them exactly. Net worth leaves the deleted card out.
- Limit suggestions round up by exact `Dec` steps (₹100, ₹500, ₹1,000) and never suggest more than ₹10 crore.
- The CSV export signs money in and refunds as negative, and marks card bills and transfers in Type.
- Imports never set `income`. Messages with a matched card always get a mode, so refunds from messages lower what the card owes.
- Autopay never adds a day twice (`addedThrough` plus a same-day check), and the run is capped at 60 steps.

## Phase 6 watch item

`netWorthCardBills` is not on any screen yet. When P6-11 adds it, the total must not add both Budget card bills and the typed "Card due" holdings for the same card (gap 15). Also apply MON-9 there.

# Spec-gap defaults: review (2026-12-15)

**In short.** I checked all 20 accepted defaults against the code and the docs. **9 are right as they are. 11 need a change. None needs replacing.** No change reverses D1 to D9 or the owner's rules, and none needs a data migration (the schema stays at 4). Four of the changes matter now because the app is already saving data that is wrong or that cannot be fixed later:
- Bills not on autopay add themselves as spending on the due day, paid or not (gap 5).
- Mark paid with no amount saves a made-up average as a real entry (gap 6).
- A deleted card's debt stays in Net worth for good and can never be paid down (gap 14).
- The "already owed" amount has no date, so bank messages imported later count those charges twice (gap 1).

Three answers in the spec table also say something the code does not do (gaps 2, 7 and 17). Fixing that text costs nothing and stops a later builder from "correcting" the code the wrong way. Everything else can be written into the spec now and built with its screen, at the same cost.

Three reviewers (UX, scalability, consistency) went through the defaults. Where they disagreed, I settled it by reading the code. Each verdict below was checked in `src/` or `docs/`.

## All 20 gaps

| # | Question | Default (accepted) | Verdict | Why | Better answer | Cost now |
|---|---|---|---|---|---|---|
| 1 | Card added with money already owed | Optional "Already owed when added", counts as owed, not spending | Adjust | The amount has no date. Importing 30 or 90 days of messages adds those charges again. Cards have no created date to work it out from later | Save `openingOwedOn` automatically: the day it was typed, with no new control. Card entries on or before that day do not change owed. Label the field "Owed on this card now". Later, Edit card only: an optional "Of that, your last bill" | Small: one optional field and its sanitizer, `cardMove`/`cardOutstanding`/`cardBill` skip earlier entries, tests. No migration (no date means today's behaviour) |
| 2 | What is "the bill" on Mark paid | Last closed cycle's charges minus payments; "so far" before | Adjust (text only) | The code (A1) is right: balance at the statement day, carry included. The table's words describe something else | Reword: "Balance at the end of the last statement day (carried rest or credit, plus that cycle's charges, minus its payments), minus payments since. Before the first close: so far this cycle. Owed stays all-time" | None: doc text only |
| 3 | Credit card with no statement day | Owed only; form asks for statement day | Keep | Honest. Nothing stored, so it starts working the moment a day is added. The Home row must say "owed", not "bill" | - | None |
| 4 | Paid more than the bill | Owed goes below zero, "₹500 credit", left out of Net worth | Adjust | In India the extra is usually interest, a late fee, GST or forex that was never logged. A fake credit hides the real cost | Keep the credit. When Mark paid is above the bill, ask once on that page: "Fees or interest / Paid ahead". Fees adds a charge on the card dated the statement day, so owed lands at 0 | None now: Mark paid (R4) is not built. Needs a fees category id. No migration |
| 5 | Recurring bills add themselves on the due day? | Yes, shown under Already added with Undo | Adjust | Confirmed in `autoAddDates`: bills not on autopay also add. Rent paid late or skipped becomes spending that never happened. Paying by hand through Add expense then counts twice | Only autopay bills add themselves. Others stay in "Still to come" (monthPlan already counts them) until Mark paid, dated the day paid, as D2 does for cards | Small: `recurring.ts` non-autopay branch returns no dates and still moves `addedThrough`. Tests change. Entries already added stay and can be deleted. No migration |
| 6 | Estimate and entry for varying bills | Average of last three entries; reminder asks for the amount | Adjust | The code breaks the accepted answer: Due's one tap and the notification's Paid call `markPaid` with no amount and save the average as fact. Later estimates then average those | Keep the average for totals only. Mark paid on a varying bill always asks, prefilled with the last amount actually paid. With no history: "Amount varies", no figure, not in Planned | Small: `markPaid`/`settleBill` refuse a varying bill with no amount. Due and the notification open the amount page. monthPlan handles no history. Tests. No migration |
| 7 | What "Another rhythm" offers | Every N days, weeks or months, N 1 to 365 | Keep (fix docs) | Covers fortnightly, quarterly and 24-month insurance. But D3 and build plan section 8 still say "no weekly", and R1-4 built weekly | Note in D3 and section 8 that gap 7 (2026-12-15) replaces "no weekly". The form caps N per unit (days 365, weeks 52, months 60). The sanitizer stays loose | None to small: docs, plus one form check |
| 8 | End options: D3 or Add expense list | Follow D3: Never or After N payments | Keep | Locked D3. Fits EMIs. One countdown, survives backup | Show the computed end month ("ends Mar 2028") | None |
| 9 | When the reminder rings | 1 day before; card bills 3 days (D2) | Keep | Matches banks and CRED. The lead is kept on re-arm | Autopay bills: "will be debited tomorrow", not "pay" | None |
| 10 | Where to add a transfer between own accounts | Only on Edit and "Not an expense" | Keep | Accounts are labels with no balances (A6), so a transfer changes no figure. A kind-row button would add weight | Later: a "Not spending? Mark as transfer" hint on ATM or self entries. Add a "to account" only if balances are ever planned | None |
| 11 | Should Money in name the account | Yes, optional "Into which account" | Keep | Cheap and useful. Not built yet | Same rule as Paid from: cash or a bank, debit or wallet, never a credit card. Prefill the last one used. Under More options | None |
| 12 | Forms: full page or sheet | Full pages with Back; pickers stay sheets | Keep | The owner's 2026-12-13 rule. Long forms also work at 200% font | - | None |
| 13 | Net worth "since last update" | Total now vs total before the latest save day | Adjust | Confirmed in `changeSinceLastUpdate`: a new ₹5 lakh FD shows "+₹5,00,000". The change also covers holdings only, while the total includes card bills | Compare only holdings that had a value before that day, on both sides. Say nothing about new ones (no redundant text). Word it as holdings, or put it next to the holdings subtotal | Small: one condition in `portfolio.ts`, plus tests. No data |
| 14 | Which cards count in Net worth | Every credit card owing money, closed too, all-time owed | Adjust | "Closed" was built as "deleted". Delete freezes `closedOwed` for good, detaches the entries, refuses later payments, and says "can't be undone" (against the undo rule) | A deleted card leaves Net worth. Real closing waits for D4 (P6), where entries stay linked and payable. Until then, deleting a card that owes shows the amount and gives Undo | Small to medium: `deleteInstrument` stops writing `closedOwed` and keeps an undo snapshot. `netWorthCardBills` skips deleted cards. Stored `closedOwed` is ignored. No migration |
| 15 | Old "Card due" and "Loan" holdings | Loan becomes Other loan; Card due kept, one-time note | Adjust | A note alone leaves the double count in the total. Everyone agreed it needs an action | Same note, shown only when a card bill comes from Budget, with one action: "Remove typed card dues" (to Trash, with Undo) | None now: the screen is not built. Uses the existing holding delete |
| 16 | "Set ₹X" from usual spend | Mean of last 3 full months, rounded up to ₹500 | Adjust | A ₹180 category gets "Set ₹500". One Diwali month inflates the mean. Unused months count as ₹0. Overall uses last month (C1), categories use 3 | Median of the counted months (mean when 2). Step: ₹100 under ₹2,000, ₹500 up to ₹20,000, ₹1,000 above. Skip months with no Budget entries at all. One rule for overall and categories (owner to confirm the F5-2 copy) | Small: `limits.ts` (step function, median, empty-month check, `lastMonthSuggestion`), tests. Nothing stored |
| 17 | Undo time and Trash days | 6 seconds, then 30 days in Trash | Adjust | The code keeps 7 days (`TRASH_DAYS`), and Budget has no Trash view, so "30 days" is a false promise. Canvas boards say 30 too | Text: "6 seconds Undo; deleted entries kept 7 days (TRASH_DAYS)". Screens read the constant. The owner decides whether entries get 30 days and a Budget Trash view | None for the text. 30 days plus a view is small to medium |
| 18 | How long the month-turned screen shows | Until the first entry of the new month, or dismissed | Adjust | Autopay bills on the 1st, or messages imported overnight, end it before the person ever sees it | Count only entries the person adds, dated in the new month, or a dismiss. Store one month key | None now: R7-2 is not built |
| 19 | The extra card fields (holder, fee, UPI, notes) | Keep, under the drawn fields, Edit only | Keep | Keeps saved data and Add card light. The annual fee can later drive a fee-waiver nudge | - | None |
| 20 | Where card names come from | Bundled, each checked on the bank's page | Keep | Offline and private. Names are saved as text, so the list can change freely | While no name is checked, show the plain name field instead of a one-option picker. Add a `CATALOG_REVIEWED` step to the release checklist | None |

## Change now (cheaper now than later), most important first

1. **Gap 5. Stop auto-adding bills that are not on autopay.** Every day it runs, it writes spending that may not have happened into real data. That data then feeds totals, limits and Spend Summary. The fix is one branch in `src/lib/recurring.ts` plus tests.
2. **Gap 6. Never save an estimate as an entry.** The Due screen and the notification's Paid already save made-up figures, and those then feed the next estimate. Change `markPaid`/`settleBill` in `src/store/app.ts` and route both callers (`DueScreen.tsx`, `App.tsx`) to the amount page.
3. **Gap 14. Stop writing `closedOwed` when a card is deleted.** Each delete stores a debt that can never be paid. It also breaks "every delete is undoable". The fix: `deleteInstrument`, `netWorthCardBills`, and Undo for the delete. Stored values are simply ignored.
4. **Gap 1. Stamp `openingOwedOn` when the amount is saved.** Cards have no created date, so this cannot be worked out later. Only a few cards hold the amount today (it shipped in R1), so it is best done before Add card ships.
5. **Doc text for gaps 2, 7 and 17** in `docs/budget/25-design-vs-app.md` section 5. Also D3 and section 8 of `docs/budget/26-build-plan.md`, and the 30-day copy on canvas boards F8-2 and F1-4. Free. It stops builders "fixing" correct code to match the wrong text.
6. **Statement and due day 1 to 31** (today `dayProblem` caps at 28; `cardBill` already clamps to the month's length). Do it before Add card ships, or people with a day of 29 to 31 will save 28 and get wrong bills. Validation and tests only.
7. **Gap 13** before the Net worth screen is built on it. One condition in `portfolio.ts`.
8. **Gap 16** before the limit screens are built on it. Pure functions in `limits.ts`.

Settle these pairs together. Gaps 5 and 18: auto-adds hide the month screen. Gaps 1 and 15: an amount already owed causes the double count. Gaps 2 and 4: the bank's bill differs from the app's.

## Can wait (write into the spec now, build with the screen)

- **Gap 4:** the overpay question "Fees or interest / Paid ahead" goes on the Mark paid page (R4).
- **Gap 15:** the "Remove typed card dues" action goes on the Net worth note.
- **Gap 18:** only entries the person adds count, plus one stored month key (R7-2).
- **Gap 17:** the owner chooses 7 or 30 days for entries, and whether Budget gets a Trash view.
- **Gap 1:** the optional "Of that, your last bill" line on Edit card, to avoid a false "past due" when someone types the bank's total outstanding.
- **Gap 11:** store the account like Paid from and prefill the last one used.
- **Gap 7:** the N cap in the form. **Gap 8:** show the end month. **Gap 9:** autopay wording.
- **Gap 10:** the ATM or self "Mark as transfer" hint.
- **Gap 20:** no one-option picker. An optional `catalogId` on the card only if reward or fee rules are planned.
- **Gap 5 follow-up:** let a bank message match a bill entry within ±3 days for the same amount, so a late debit message is not counted twice.

## Cross-cutting risks

- **Drift when people do not log card payments** (gaps 2, 4, 14). A card paid by bank autopay and never logged grows "owed" every month and drags Net worth down. For a two-year user this is the biggest trust risk. Fix: when a bill becomes past due, the bell and the bill page ask "Was the ₹X bill for 5 Nov paid? Paid in full / Not yet", and one tap records the payment. Later, a per-card "Paid in full by autopay" setting. No schema change.
- **Salary month (decide now).** Every month figure assumes calendar months, but many people budget from payday. Decide now whether a "Month starts on" day will ever exist (default 1). If yes, add the parameter to the month helpers before Phase 2 adds more of them. Later it means touching every month function and its tests.
- **Due date model.** `dueDay` is a fixed day of the month. Some Indian issuers set the due date a fixed number of days after the statement, so it moves by 1 to 3 days. Check real statements before R4.
- **The 20,000-entry cap counts deleted entries,** and auto-add (bills and messages) returns nothing without telling the person when the cap is hit. A heavy user could reach it in 2 to 3 years. Count only live entries, and show a warning before the cap.
- **Storage size.** Everything is one JSON blob, rewritten on every change. At 20,000 entries that is several MB per write through Capacitor Preferences. Plan to split it (for example, entries by year) well before the cap.
- **Future sync.** There is no per-record `updatedAt` and no tombstones (purge hard-deletes). Adding an optional `updatedAt` now is cheap, while every write still goes through the store.
- **Changing a statement day re-cuts past bills.** Acceptable, but say so on Edit card.
- **Estimates shown as facts.** After gaps 5, 6 and 13 are fixed, screens must still say "about" wherever monthPlan's `estimated` flag is true.
- **Smaller points, fine to postpone:** amounts carry no currency (keep ₹ out of stored data); time zone and travel can shift a due day by one; memos re-scan every entry on each edit (fine at today's volumes, worth a shared month index at 20,000).
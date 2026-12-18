# Design R1 against the app: what is the same, what is not

Rewritten 2026-12-14 for the owner. It compares **Design R1** (the canvas frozen on 2026-12-14, mirrored in `docs/budget/canvas/`, see `design-releases.md`) with the app as it is in git today (commit `0b87ad5`, which includes the first-run screen). Nothing in the app was changed to write this.

**How it was checked.** Every board in the final zone (Flows 1 to 10) and the To check zone (Flow 11, Net worth) was read as text from its HTML file. The app was read in `src/features/budget`, `src/features/settings`, `src/lib/budget.ts`, `portfolio.ts`, `recurring.ts`, `inbox.ts`, `src/engine/investments/portfolio.ts`, `src/store/app.ts`, `src/components/SnackBar.tsx` and the CSS. The paused simple flow (Flow S), the dropped zone, and three loose board files not on the canvas (`F2-10`, `F3-14`, `F10-5`) are left out. Net worth follows `27-net-worth-flow.md` section 8, which overrides its older sections.

**Words used here**

- **Board**: one drawn screen on the canvas. Its id (for example `F6-5`) is the start of its file name in `docs/budget/canvas/`. F = flow, the number after it is the flow, the rest is the step.
- **To build**: drawn in the design, missing from the app.
- **App only**: in the app, not drawn. The owner decides: draw it, or drop it from the app.
- **Differs**: both have it, but they do not agree. Someone has to decide which one wins (the default is the design).
- **Size**: S = under half a day, M = about a day, L = several days.
- **(not checked in code)**: inferred from names or older notes; a developer should open the code before relying on it.

## 1. Totals

| Bucket | Items |
|---|---|
| To build | 49 |
| App only | 19 |
| Differs | 33 |
| Match (listed) | 3 |

The biggest pieces of work: the bank messages screens (Flow 7), card bills (Flow 6), Net worth (Flow 11), search and Summary (Flow 4), and the shared building blocks every screen needs first (full-page forms, boxed fields, the new toast).

## 2. Building blocks that cut across every flow

| Bucket | What | Where | Size |
|---|---|---|---|
| To build | Forms as full pages with Back and a pinned button. The app uses sheets that slide up for every form | All form boards; app `components/Sheet` used in `sheets.tsx`, `InstrumentForm.tsx`, `limits.tsx`, `BillsScreen.tsx`, `PortfolioScreen.tsx` | L |
| To build | Boxed input fields. The app draws only a line under each field | All form boards; app `styles/global.css` `.field` | L |
| To build | Toast inside the screen with a 3-second bar, then a smooth collapse | `F2-12`, `F10-6f`, `F11-3e` | M |
| Differs | Undo message stays 6 seconds in the design; the app keeps it 8 seconds and has no countdown bar | `F10-7b`, `F11-3d`; `SnackBar.tsx` (`VISIBLE_MS = 8000`) | S |
| To build | Coloured header block at the top of Home and Summary. The app's top figure has no coloured block, so "calmer header colours" has nothing to change yet | `F3-1`, `F4-1`, `F9-7`; `styles/budget.css` `.budget__sum`, `lib/theme.ts` (no header token) | M |
| Differs | Names. Design: Recurring, Learned payees, Net worth, type, Not an expense. App: Bills and subscriptions, Merchant rules, Portfolio, kind, Not a spend | Many boards; `BillsScreen.tsx`, `RulesScreen.tsx`, `PortfolioScreen.tsx`, `ReviewKit.tsx` | S |

## 3. Flow by flow

### Flow 1: first run

| Bucket | What | Where | Size |
|---|---|---|---|
| Differs | First screen. Design: "Nothing here yet" with four cards on what Budget can tell you. App: "Getting started" with two numbered steps. Both have Set a monthly limit and Just add an expense | `F1-1b`, `F3-0`; `FirstRun.tsx` | S |
| To build | Limit form: choose Everything or One category; round-number chips (₹30,000, ₹50,000, ₹60,000); for one category, its last three months and suggested amounts; "Skip, no limit for now". App asks only for one overall amount, every month or this month only | `F1-2`, `F1-2b`; `limits.tsx` `OverallLimitSheet` | M |
| To build | Warning when the limit is below what is already spent | `F5-3`; not found in `lib/budget.ts` | S |
| App only | A second read-failure message ("Your saved data is damaged… restore it from Settings") with Open Settings. Design shows only Try again | `F3-9`; `FirstRun.tsx` `Unreadable` | S |

### Flow 2: add an expense

| Bucket | What | Where | Size |
|---|---|---|---|
| Differs | Kind of entry. Design: three chips at the top (Expense, Money in, Refund); card bill payments start from the card page. App: five choices (Spending, Refund, Money in, Card bill, Transfer) inside the form | `F2-2`, `F2-15`; `sheets.tsx` `chooseKind` | M |
| Differs | Layout. Design: everything on one page (category, sub-category, how paid, which card, day, repeat). App: hides how it was paid, the card and repeat under "More options" | `F2-2`; `sheets.tsx` (`More options`) | M |
| To build | Amount typed as a sum ("1,250 + 450 + …" = 5,335) | `F2-1b`; app `MoneyInput` in `formKit.tsx` takes one number | M |
| To build | Day as chips: Today, Yesterday, Tomorrow, A date. App has a date box | `F2-2`; `sheets.tsx` | S |
| To build | Repeat choices Every week and Another rhythm. App: monthly, quarterly, yearly only | `F2-3`; `BILL_REPEATS` in `lib/budget.ts` | M (see Flow 7) |
| Differs | Save failed: design shows the message just above the pinned button for 6 seconds; app shows it at the top of the form | `F2-11`; `sheets.tsx` `storeError` | S |
| Differs | Adding a new category or card from inside the form. Design: its own small form with "Already exists" and similar names. App: an existing name is simply selected | `F2-8`, `F2-13`, `F2-14`; `sheets.tsx` | S |
| App only | Transfer between own accounts as a kind | `sheets.tsx`, `SETTLEMENT_LABEL` | S |
| App only | "Make it a bill" hint when an entry looks monthly | `sheets.tsx` (`looksMonthly`) | S |
| App only | "Remember this merchant" switch while reviewing a bank message | `sheets.tsx` | S |
| App only | A short history of changes on an edited entry | `sheets.tsx` (`expense__trail`) | S |

### Flow 3: Home

| Bucket | What | Where | Size |
|---|---|---|---|
| To build | Header icons: Net worth, Search, and a bell with a count | `F3-1`, `F10-1e`; `BudgetScreen.tsx` has none | S |
| Differs | Month choice. Design: a month menu with a year grid and "Also in Budget: Limits, Cards and accounts". App: previous and next arrows | `F3-13`, `F10-8-0a`; `SpendSummary.tsx` `MonthNav` | M |
| Differs | Top figure. Design: "Spent of limit", day 18 of 31, and the per-day amount always shown, with a Summary button. App: one figure, a limit bar, pace behind a link | `F3-1`, `F3-10`; `BudgetScreen.tsx` | S |
| Differs | List. Design: the whole month by day, with day totals. App: the 5 latest entries and "All entries (N)" | `F3-1`, `F3-4`; `BudgetScreen.tsx` | S |
| To build | Floating Limit and Add expense buttons | every Home board | S |
| To build | Notifications page: limits that need a look, bills, bank messages (decision D7 keeps the Home panel too) | `F3-7`; not in app | M |
| To build | Bill row on Home 3 days before a card bill is due; dismiss moves it to the bell with Undo | `F3-15`, `F3-16`; not in app | M |
| To build | After a gap: each missed day with Add manually or Find from messages | `F3-5`; not in app | M |
| Differs | Nothing logged yet: design offers Read bank messages and Add a recurring bill; app's empty state has a longer list of links | `F3-3`; `BudgetScreen.tsx` `EmptyState` | S |
| App only | Spending / Net worth switch at the top (decision D9 removes it) | `BudgetScreen.tsx` | S |
| App only | "More in Budget" sheet holding Summary, Bills, messages, settings, categories, rules | `BudgetScreen.tsx` | S |
| App only | Always-there "To review" row for bank messages | `BudgetScreen.tsx` | S |
| App only | "Kept ₹X of ₹Y that came in" line under the figure | `BudgetScreen.tsx` (`monthFlow`) | S |
| App only | "New here?" tour row | `BudgetScreen.tsx` (`useTour`) | S |

### Flow 4: read the month

| Bucket | What | Where | Size |
|---|---|---|---|
| Differs | Summary. Design: tabs Category, Day, Paid with, Biggest, and "Fair share so far". App: Summary and Entries tabs, cards for category, biggest, day by day, last 6 months, paid with, cards, limits | `F4-1`; `SpendSummary.tsx` | M |
| To build | Search as its own page with filter chips (category, paid with, type, day), totals per group, newest first | `F4-7`, `F4-7b`, `F4-7c`; app searches inside the Entries tab | L |
| To build | Filter and sort: by type (spending, refund, money in, card bill, transfer) and sort order. App filters by card or account only | `F4-8`; `FilterSheet.tsx` | M |
| To build | "Narrowed by" chips and "Nothing matches" with ways out | `F4-5`, `F4-10` | S |
| Differs | One category: design has its own page (limit, a day, last month, sub-categories). App opens the Entries list for that category (not fully checked in code) | `F4-3`; `SpendSummary.tsx` | M |
| Differs | One entry: design opens a read view with the card's bill cycle, then Edit. App opens the edit form straight away | `F4-4`; `BudgetScreen.tsx` `EntryRow` | M |
| Differs | One day: design dropped "See the week" on 17 Dec (no week screen); app has Add expense and Add a note | `F4-2`; `DayView.tsx` | S |
| App only | Statement cycle view (Calendar month or Statement cycle) | `SpendSummary.tsx` | S |
| App only | Last 6 months on Summary; compare with last month | `SpendSummary.tsx` | S |
| App only | Summary extras kept in the app and not drawn, by owner decision (17 Dec, Q40): statement-cycle view, last 6 months, compare with last month. Nothing to draw before release | `SpendSummary.tsx` | S |

### Flow 5: limits

| Bucket | What | Where | Size |
|---|---|---|---|
| To build | Limits page: month figure, counts (over, 75% or more, 50% or more, under 50%), bars in four quarters, "Set ₹X" from what you usually spend, New category with a limit | `F5-1`; app lists limits as rows in Categories and cards (`ManageScreen.tsx`) | M |
| To build | No limits yet: suggested month limit from last month, and per category | `F5-2` | S |
| Differs | Edit a category: design has limit, months available, sub-categories; app has the same plus delete (matches, small layout differences) | `F5-4`; `CategoryEditSheet.tsx` | S |
| (done) | "Close to the limit" at 75% (decision D1) is in the app | `CLOSE_AT = 0.75` in `lib/budget.ts` | — |

### Flow 6: cards, accounts and card bills

| Bucket | What | Where | Size |
|---|---|---|---|
| To build | Paid with page: credit cards with cycle and due date, bank and UPI, cash, a Card bills section, a link to recurring bills, Manage. App shows "Paid with" as a card inside Summary | `F6-1`, `F6-1b`; `PaidWithTree.tsx` | M |
| Differs | Cards and accounts. Design: grouped by type, "₹4,000 owed" or "Nothing owed" on each credit card. App: same idea, owed shown in the small grey line | `F6-2`, `F10-8a`; `ManageScreen.tsx` (uses `cardOutstanding`) | S |
| To build | Add a card as a full page: pick bank, then card from a bundled list, network filled in, "My card isn't listed" | `F6-3` to `F6-3i`; `InstrumentForm.tsx` (bank list only, `KNOWN_BANKS`) | M |
| To build | Reminder lead on the card: On the day, 1, 3, 5 days (3 by default). App: one switch, rings 1 day before | `F6-3`, `F6-5`; `InstrumentForm.tsx`, `store/app.ts` (`leadDays: 1`) | S |
| To build | Debit card "Pays from" an account; wallet chips (Paytm, PhonePe…) | `F6-3b`, `F6-3d`; no such field on `PayInstrument` | S |
| To build | Empty Paid with with one-tap Add credit card, debit card, wallet, bank account | `F6-4` | S |
| To build | A card's bill page: so far this cycle, due date, reminder, paid bills | `F6-5` | M |
| To build | Mark bill as paid: full, part (still owed shown), more than the bill (credit), paid in two; Undo. App: marking the reminder done records no payment | `F6-6`, `F6-6b`, `F6-6c`, `F6-7`, `F6-7b`, `F6-7c`; `17-card-bill-flow.md` | L |
| To build | Card page: owed, bill due, credit used, key points, See entries, Edit details | `F10-8d`, `F10-8e`; app opens the edit form | M |
| To build | Delete a card: shows what you lose, offers Close instead, then Undo for 6 seconds. App warns "can't be undone" and has no Undo (breaks the app rule "every delete is undoable") | `F10-8f`, `F10-8g`; `InstrumentForm.tsx` | M |
| To build | Close and Reopen a card, Closed section (decision D4: later) | `F10-8b`, `F10-8c`, `F6-2b` | M |
| App only | Extra card fields: name on card, annual fee, UPI ID, reward notes, account type; "this card so far" cost line | `InstrumentForm.tsx`, `cardCostIn` | S |
| Differs | Card owed rule. Both use: everything charged to the card minus every Card bill payment recorded for it (`cardOutstanding`). The design has no place for what was already owed when the card was added (spec gap 1) | `F10-8d`, `F11-3`; `lib/budget.ts` `cardOutstanding` | S |

### Flow 7: what the app enters for you (bank messages and recurring bills)

| Bucket | What | Where | Size |
|---|---|---|---|
| To build | Add from messages as one list: "Up to date · Check again", checks on opening, filters with counts, Needs a look first, add all recognised, Show more, Undo | `F7-5`, `F7-5b`, `F7-5d`, `F7-5f`; `ImportScreen.tsx` scans only when tapped, then groups by payee | L |
| Differs | How far back. App: 7, 30 or 90 days chosen before a scan. Design: no choice, just Check again | `F7-5`; `ImportScreen.tsx` | S |
| To build | Review one payment: Who is this (shop, person, bill, my own account), What was it for, See the message, Skip, Not an expense, Add; money in; card bill with Mark bill paid; All reviewed summary | `F7-3` to `F7-3d`, `F7-5c`; app has row buttons in `InboxScreen.tsx`, `ReviewKit.tsx` | L |
| To build | Not an expense list (card bill, own transfer, ATM, refund) with Mark paid, Add, Add refund; ignore the sender after | `F7-5e`, `F7-3e`; `IgnoreSheet.tsx` is a sheet | M |
| Differs | Messages off and blocked by Android: design has full pages; app has an explainer sheet | `F7-6`, `F7-6b`; `CaptureExplainer.tsx` | M |
| Differs | Learned payees first, "Picks for you / Asks you". App puts the rule form first and the learned list under it | `F7-7`, `F7-7b`; `RulesScreen.tsx` | S |
| App only | "Recently auto-added" list with one-tap Undo (last 14 days) | `InboxScreen.tsx` | S |
| App only | Two messages for one payment merged into one | `lib/dupes.ts` | S |
| Differs | Recurring page. Design: Planned this month, added and still to come, Coming up and Already added, "month 2 of 6". App: "Recurring spend / mo", groups Due this week, Later, Not running | `F7-1`; `BillsScreen.tsx` | M |
| To build | Bills whose amount varies ("Varies, ₹1,900 to ₹4,200 · Estimate") | `F7-1`; `RecurringItem.amount` is one fixed amount | M |
| Differs | When a bill's entry appears. Design: bills "add themselves each period". App: the entry is added only when the reminder is marked paid in Due | `F10-6d`, `F8-4`; `store/app.ts` `settleBill` | M |
| To build | Recurring empty page with starters (Rent, EMI, Netflix…) | `F10-6d` | S |
| To build | Add and edit a recurring bill as a full page; repeats every week, month, 3 months, 6 months, year, Another rhythm; next entry preview | `F7-2`, `F10-6c`, `F10-6e`; `BillsScreen.tsx` `BillSheet`, `BILL_REPEATS` | M |
| Differs | Pause, Resume, Stop. Both have them; design shows them in place with toasts, app as links and a sheet | `F10-6`, `F10-6b`, `F10-7`, `F10-7b`; `BillsScreen.tsx` | S |
| App only | Card bill reminders listed on the bills screen | `BillsScreen.tsx` | S |

### Flow 8: repair

| Bucket | What | Where | Size |
|---|---|---|---|
| To build | Edit an entry shows what the change does (month total, category, limit) before saving | `F8-1`; `sheets.tsx` | M |
| Differs | Delete. Design: a confirm page with what goes with it, then Undo. App: deletes at once with Undo | `F8-2`; `store/app.ts` `deleteExpense` | S |
| To build | "Unable to undo. The entry is still saved" message | `F8-3`; no such message found | S |
| To build | The month turned over: last month's result, bills waiting on the 1st, card bill still open | `F8-4`; not found in code | M |
| Match | Export expenses with a date range | `F8-5`; `ExportSheet.tsx` | — |

### Flow 9: themes

| Bucket | What | Where | Size |
|---|---|---|---|
| Match | Graphite, Marigold, Aurora (default), dark and light | `F9-1`, `F9-3`; `lib/theme.ts` | — |
| To build | Header colour choice in Appearance (theme default plus 7 colours) | `F9-7`, `F9-8`; no `headerColor` setting | S |

### Flow 10: settings

| Bucket | What | Where | Size |
|---|---|---|---|
| Differs | Settings page. Design: a short list of pages (Bank messages, Reminders, Backup and export, Appearance, Numbers). App: one long page with sections | `F10-9a`; `SettingsScreen.tsx` | M |
| Differs | Reminders as its own page with a summary at the top. App: a section, plus the reliable reminders sheet | `F10-9`; `SettingsScreen.tsx`, `ReliableRemindersSheet.tsx` | S |
| Differs | Backup and export page with last backup at the top. App: same features, no summary | `F10-10`; `BackupScreen.tsx` | S |
| Differs | Bank messages page with counts, learned payees and ignored senders. App: a section with capture, Review first or Auto-add (switches off after 2 of 10 undone), ignored, delete | `F10-11`; `BankMessages.tsx` | S |
| App only | Settings not on the design's page: Privacy (Lock Calc, hide in recent apps), Show in the app, Behaviour, Tips and tours, advance-tax offer, number details | `SettingsScreen.tsx` | S |

### Flow 11: Net worth

| Bucket | What | Where | Size |
|---|---|---|---|
| To build | Way in: trend icon in the Budget header opens Net worth as its own page with Back | `F10-1e`, `F11-3`; app uses the switch | S |
| To build | First visit page: what it is, values typed by hand, starters | `F11-1`; app "Nothing listed yet" | S |
| Differs | Add: design is a full page with I own / I owe first, then type chips. App: a sheet with one long kind picker | `F11-2`, `F11-2b`; `PortfolioScreen.tsx` | M |
| To build | Owe types: Home loan, Car loan, Personal loan, Education loan, Gold loan, Owed to a person, Other, all counted as Loans. App has only Loan and Card due | `F11-2b`; `engine/investments/portfolio.ts` `LIABILITY_KINDS` | M |
| To build | Header: total, "+₹62,000 since the last update", You own and You owe side by side | `F11-3`; app has total and own/owe, no change line | S |
| Differs | Old values: design marks each old row "· old" and the button says "Update 3 values". App shows a stale banner sentence | `F11-3`; `PortfolioScreen.tsx` `staleWords` | S |
| To build | Update values page: all old values on one page, saved together, a clear failure state | `F11-4`, `F11-4b`, `F11-3e`; no store action saves several at once | M |
| Differs | One list by type. App shows a "Split by kind" block and then the same totals again in the list | `F11-3`; `PortfolioScreen.tsx` | S |
| To build | Card bills under What you owe, filled from Budget per credit card | `F11-3` | M |
| To build | Chart with a ₹0 line, red below it; "went down" state; no caption | `F11-3c`, `F11-3f` | S |
| To build | One holding page: new value first, three past values, Edit name or type (own/owe locked), Remove with Undo toast | `F11-5`, `F11-6`, `F11-3d`; app has an "Update value" sheet | M |
| To build | Past values page: every stored value, correct or remove one | `F11-7`; values are stored (up to 120) but never shown | M |
| Match | Hide amounts (eye) hides numbers and bars | `F11-3b`; `PortfolioScreen.tsx` | — |
| App only | Two old kinds kept for existing holdings | `KIND_LABEL` in `lib/portfolio.ts` | S |

## 4. Not checked in code (open before building)

- One category page (`F4-3`): how much of it the Entries list already gives.
- Whether the Summary cards can be re-cut into the four design tabs without losing the app-only cards.
- Export page wording against `F8-5` (features match).
- The exact copy of each Home state (`F3-6`, `F3-8`, `F3-10`) against `BudgetScreen.tsx`.

## 5. Spec gaps: what the PRD must answer before building

The PRD (`docs/PRD.md`) covers Budget only in passing (G5 "mark paid", D14 net worth). These questions have no answer in the design or the docs. Each has a suggested default; if the owner says nothing, build the default.

**Answered 2026-12-15:** the owner chose the suggested default for all 20 questions. These are now the spec, and R1-1 to R1-11 were built on them. A later change to any answer goes into this table, with its date.

**Changed 2026-12-15** after the review (`docs/budget/reviews/2026-12-15-spec-gap-defaults.md`, "Change now" items 1 to 8, approved by the owner): gaps 1, 5, 6, 13, 14 and 16 have new answers, built and tested; gaps 2, 7 and 17 have corrected words (the code was already right). Each changed row says so.

| # | Question | Suggested default |
|---|---|---|
| 1 | A card is added with money already owed on it. Where is that typed, and how does it count? | **Changed 2026-12-15.** An optional amount, labelled "Owed on this card now" (credit cards only). It is added to what is owed (charges minus Card bill payments). Not spending, not in any month total. The app saves the day it was typed (`openingOwedOn`, no new control); card entries dated on or before that day are inside the amount, so they do not change owed or the bill (a bank message imported later is not counted twice). No day saved (older data): every entry counts. Later, Edit card only: an optional "Of that, your last bill" |
| 2 | What is "the bill" on Mark paid: everything owed, or only the last closed cycle? | **Words corrected 2026-12-15** (the code, A1, was right). The balance at the end of the last statement day (the rest or credit carried in, plus that cycle's charges, minus its payments), minus payments since. Before the first statement day: so far this cycle. The card page's "Owed" stays the all-time figure |
| 3 | A credit card has no statement day. What do the bill page and the Home row show? | Owed only; no cycle, no bill page; the form says "Add the statement day to see each bill" |
| 4 | More than the bill was paid. Where does the credit show? | Owed goes below zero and shows "₹500 credit" on the card page; Net worth leaves it out |
| 5 | Do recurring bill entries add themselves on the due day, or only when marked paid in Due (today's app)? | **Changed 2026-12-15.** Only autopay bills add themselves on the due day (shown under Already added with Undo), and their reminder moves on. A bill not on autopay adds nothing: it stays in "Still to come" until Mark paid, and its entry is dated the day it is paid. Entries the old rule already added stay and can be deleted |
| 6 | How is the estimate for a bill whose amount varies worked out, and what amount does its entry get? | **Changed 2026-12-15.** The average of its last three entries, for totals only; an estimate is never saved as an entry. No automatic entry. Mark paid always asks for the amount (Due's button, the notification's "Mark paid" and a tick in To-do open the amount page, prefilled with the last amount actually paid). With no history: no figure ("Amount varies"), and not counted in Planned |
| 7 | What does "Another rhythm…" offer? (The page is not drawn.) | Every N days, weeks or months, N from 1 to 365. **Note 2026-12-15:** this replaces "no weekly" in D3 and in build plan section 8 (R1-4 built weekly). The form caps N per unit (days 365, weeks 52, months 60); the sanitizer stays loose |
| 8 | Add expense shows "Until you stop it: No end, 6 months, 12 months, A date…"; the Recurring form shows "Never / After N payments" (decision D3). Which one? | Follow D3: Never or After N payments, on both |
| 9 | When does a recurring bill's reminder ring? | 1 day before, as today; card bills 3 days before (D2) |
| 10 | Transfers between own accounts are not on the new kind row. Where does a person add one? | Keep it only on Edit and from "Not an expense" in bank messages |
| 11 | Should Money in say which account it went into? | Yes, an optional "Into which account" |
| 12 | Add expense, the limit form and Mark paid are drawn with a close (X) like a sheet, but the owner's rule says tasks are full pages. Which? | Full pages with Back; only pickers (bank, card, month) stay as bottom sheets |
| 13 | Net worth "since the last update": holdings are updated on different days. Since when, exactly? | **Changed 2026-12-15.** Only the holdings that had a value before the most recent day any value was saved, on both sides: their values just before that day against now. A holding first valued on or after that day is left out (a new FD is not a gain), and nothing is said about it. Holdings only: word it as holdings, or show it by the holdings subtotal |
| 14 | Card bills in Net worth: which cards, and which figure? | **Changed 2026-12-15.** Each live credit card with owed above ₹0, using the all-time owed from gap 1. A deleted card leaves Net worth; deleting is undoable and the confirm shows what the card still owes. Nothing is frozen at delete (a stored `closedOwed` from older builds is ignored). Really closing a card, with its entries kept and payable, waits for D4 (P6) |
| 15 | People already have "Card due" and "Loan" holdings. What happens to them when owe types change and card bills come from Budget? | "Loan" becomes "Other loan"; "Card due" stays and is shown under Card bills marked "typed by you", with a one-time note about double counting |
| 16 | "Set ₹X" uses "what you usually spend". Over how many months, rounded how? | **Changed 2026-12-15.** The median of the counted months among the last three full months (the mean when exactly two count). Months with no Budget entries at all are skipped. Rounded up by a step: ₹100 under ₹2,000, ₹500 up to ₹20,000, ₹1,000 above. One rule for the overall limit and categories (the F5-2 "Based on last month" copy waits for the owner) |
| 17 | The delete board says "Undo for ten seconds, then thirty days"; the rule says Undo for 6 seconds. Which? | **Words corrected 2026-12-15.** 6 seconds of Undo on screen; deleted entries are kept 7 days (`TRASH_DAYS`), and screens read the constant. Owner's decision: Trash stays 7 days. (The 30-day copy on canvas boards F8-2 and F1-4 is out of date) |
| 18 | The month turned over: is that screen shown once on the 1st, or every time until something is added? | Until the first entry of the new month, or until dismissed |
| 19 | The app's extra card fields (name on card, annual fee, UPI ID, reward notes, account type) are not drawn. Keep or drop? | Keep them, under the drawn fields, on Edit card only |
| 20 | Where do the card list names come from, and how is the list kept current? | Bundled in the app; each name checked on the bank's own page before shipping; an unlisted card is typed by hand |


## Owner decision, 2026-12-18: months
A month is the calendar month, the 1st to the 30th or 31st. There is no "month starts on payday" setting, and none is planned. (Question raised in `docs/budget/reviews/2026-12-15-spec-gap-defaults.md`.)

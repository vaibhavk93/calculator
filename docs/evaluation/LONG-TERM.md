# Living with Calc for a year (long-term evaluation)

Method. A 12-month household seed (Dec 2025 to Nov 2026) was built by a script and loaded into the real app in headless Chrome at 360 px:
3,524 entries (3,518 live + 6 in Trash), 25 categories (16 top level, 9 sub), 2 credit cards, 2 bank accounts, 1 wallet, 9 recurring bills
(rent, home EMI, car EMI that ends 8 Jun 2026, SIP, electricity, phone, yearly insurance, quarterly school fees, a gym bill paused since Aug),
2 card-bill reminders, 77 notes/lists/saved calcs (5 pinned, 3 in Trash), 200 history rows (6 named, 4 locked), 8 holdings with monthly values,
34 inbox items, 6 merchant rules. Income twice a month; about 11 entries a day; refunds; card bills paid every month for the previous statement.
The fake clock was stepped to 1 Jan, 31 Mar, 9 Jun (day after the EMI's last payment), 9 Jul, 24 Nov, 11 Dec 2026 and 21 Mar 2027.
Every total was recomputed outside the app in BigInt paise and compared. Also a stress seed up to 17,300 and 20,000 entries (the cap).

Labels: OBSERVED = seen running in the browser. CODE = read from source and confirmed by a related run. PREDICTED = reasoned, not run.
Nothing was run on a phone. Timings are relative only (another test run was active).

Files: scripts and screenshots are in
`/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/aa789a94-d4d6-41d8-acbc-9c9baff06f7d/scratchpad/eval/longterm/`
(`gen.mjs` the seed and the independent sums; `s1`..`s16.mjs` the runs).

## Summary table

| Area | What holds up | What breaks or gets tedious | Severity | Evidence |
|---|---|---|---|---|
| Totals over 12 months | All 12 month totals and all 23 category lines match the independent sum to the paisa. Card owes (Regalia 52,982, Neo 21,996) and net worth (-24,89,368) match. Calendar-month card spend matches (20,611). | none found | none | s3, s5, s11, s13: 0 mismatches |
| Forgotten "Mark paid" | Due lists it as "80 days overdue"; catch-up works one tap per missed period | A bill's reminder only moves when you tick it. Until then the budget has no entry (month under-counted, nothing on Budget home says so) and no notification is ever sent again (overdue is "left to the Due tab") | wrong number (silent under-count) / tedious | OBSERVED s7 (3 taps to catch up rent); CODE lib/notifications.ts doc comment |
| Double entry on a bill | A second Mark paid for the same period is blocked | If the person already typed the rent by hand (no link to the bill), Mark paid adds a second one: rent doubled in the month | wrong number | OBSERVED s7: 2 rent entries in Nov (1 rec + 1 manual) |
| Entry cap (20,000) | Add expense says "You can keep up to 20000 entries." | Mark paid at the cap says `Done: "Rent"` and records NOTHING in the budget; no warning. No way to archive old years to make room | wrong number (silent) | OBSERVED s15 (20,000 entries). Cap reached after about 5 years at 11 a day |
| Variable bills | Mark paid creates the entry in one tap | Amount is always the saved one (electricity 3,200 every month). Real bills vary, so the person edits the entry each month, or the numbers are wrong | tedious / wrong number | CODE app.ts settleBill uses `item.amount`; OBSERVED 3,200 in every month |
| Card-bill routine | Owes, utilisation, statement-cycle view all correct | The reminder and the payment entry are two separate acts: Mark paid on "HDFC Regalia bill" adds no entry and changes no "Owes"; the entry is not prefilled with the statement amount. 8 taps plus typing per card, 16 for two | tedious | OBSERVED s16 (entries 3,536 before and after Mark paid; 6 taps + 5 digits for the entry) |
| Due total | Adds up fixed bills correctly (1,38,999 on 24 Nov) | "Amounts due in the next 30 days" leaves out card bills (no amount) although the app knows what each card owes (52,982 + 21,996 = 74,978 unlisted) | wrong number (understated) | OBSERVED s4/due.png |
| EMI that ends | Last tap says "Last payment recorded. This bill has ended."; card and reminder vanish; entries stay; one Undo reverses both | Ended bill disappears with no record (when it ended, total paid). Home-loan "228 payments left" is not tied to the Portfolio loan balance | clutter-free, but memory lost | OBSERVED s7 |
| Quarterly, yearly, year end | School fees 10 Mar 2027 to 10 Jun 2027; insurance 20 Mar 2027 to 20 Mar 2028; EMI month to month; anchor day kept | Lumpy bills (insurance 24,000, school 45,000) push March to 2,52,978 against a flat 1,70,000 monthly limit: "Over budget by" shows red in a planned month. Fix is a "this month only" limit each time | tedious | OBSERVED s4 (31 Mar), s14 |
| Paused bill | Resume jumps to the next future date (3 Dec), no backfill | Silent: three missed months leave no entries and no note | low | OBSERVED s14 |
| Income | Month "Kept" line right (35,394 of 1,90,000) | Income cannot repeat: salary is typed by hand twice a month, 24 a year. SIP, EMI, insurance count as spending, so "Kept" understates savings | tedious / misleading | CODE addExpense `makesBill` excludes income; OBSERVED Nov |
| Yearly view | 6-month trend works | No year total, no financial year (Apr to Mar), no carry-over, no "how did last month go" at month start. Export "This year" is the calendar year: 3,202 of 3,518 entries, Dec 2025 left out | missing / tedious | OBSERVED s9 export counts; CODE csv.ts |
| Volume | Boot 0.3 s even at 17,300 entries; summary 0.1 s; month list 150 ms; search across all months 0.3 s and caps at 200 rows with a message | Month Entries list is not paged (370 rows in a heavy month) but still smooth | none | OBSERVED s8 |
| Backup | 0.55 MB for the year (about 3 MB at the cap). Restore into an empty app: 11 data groups byte-identical. Banner nag every 14 days at launch | No automatic or off-phone copy: `allowBackup="false"`, file goes to Download/Calc on the same phone. After a restore, `lastBackupAt` comes back as the OLD date, so the "313 days old" nag shows again at once. Confirm text counts Trash ("3524 entries", 6 are in Trash) | data loss risk / low | OBSERVED s9; CODE AndroidManifest.xml |
| Cards that retire | Owes right while a card lives | Deleting a replaced card strips it from every past entry for good (warned, "can't be undone"). No "closed" state, so old cards stay in every picker or are erased from history | data loss (warned) / clutter | CODE app.ts deleteInstrument |
| Notes | 75 notes, 3 kinds, search, tags, pins; Trash purge works (10-day-old trash purged at launch, 1- and 5-day kept) | One long scroll (24 notes, 13 lists, 13 calcs). Finished lists, done tasks and old calcs have no archive; Trash is 7 days then gone | clutter | OBSERVED s10, notes.png |
| Due history | Reminder keeps up to 200 payments | That paid history is never shown anywhere (no screen reads it) | missing | CODE grep: only written in app.ts |
| Portfolio | Net worth correct; stale value flagged ("1 of 8 values older than 30 days", "updated 296 days ago") | Everything is hidden (dots) every time you open it. 8 holdings means 8 manual updates a month (about 22 taps); loan balance is not derived from the EMIs you already record; trend is 6 months | tedious | OBSERVED s11 |
| Calculator history | Named and locked rows survive | At 200 rows the oldest unlocked row drops silently, no message | low | OBSERVED s12 |

## Details

### 1. Correctness over time (all OBSERVED)
- Month totals, Dec 2025 to Nov 2026: app equals independent sum in all 12 months. Category and subcategory lines (22 to 25 per month) equal the sum with children rolled up. Refunds subtract, card-bill payments and income are excluded. Trash entries are excluded.
- Card "Owes" after 11 payments and about 25 refunds equals the independent figure on both cards. "Calendar month" card spend for November equals (20,611). Statement-cycle toggle exists.
- Limits: "over by" figures read right (Food and dining 9,568 against 8,000 gives "Over by 1,568"). The October "this month only" overall limit works.
- Net worth equals the sum of latest values minus the loan.
- The seed's own card-bill payments follow the same rule the app uses for Owes, so Owes proves arithmetic, not agreement with a real bank statement. Real statements add interest, fees, GST and cashback; because Owes is all-time with no "reset to statement", any difference stays forever (PREDICTED).

### 2. Recurring and reminders
- The app does not post anything by itself. A bill's entry exists only after Mark paid. The next due date lives on the reminder and only moves on a tap (CODE, confirmed s7).
- Missed rent (Sep, Oct, Nov): Due shows "80 days overdue", each tap pays one period and dates the entry on the old due date (Sep, Oct, Nov), so closed months change after the fact. No "catch up all" and no date or amount prompt. A fourth tap pays December early and dates it 24 Nov (today), counted in November spending.
- A tap on an overdue bill is the only fix. Notifications: only the next occurrence is scheduled; overdue ones are not re-notified (CODE). So one forgotten tap silences that bill until the person opens Due (PREDICTED on a phone; the logic is in `planNotifications`).
- EMI end: correct (see table). Home loan counts down 240, 239 ... 228 across the year.
- Quarterly and yearly advance correctly, including across a year boundary and with anchor day kept.
- Paused: resumes on the next future date; Bills screen shows it under "Not running".
- Auto-debit reality: an EMI or SIP that leaves the bank on its own still needs a tap to be recorded. If bank-message capture is on, the same debit can arrive in the Inbox; the app has a duplicate check for entries added by hand (dupes.ts), not run here.

### 3. Volume (all OBSERVED)
- 3,524 entries: boot 0.31 s, summary open 0.1 s, three month changes 0.2 s, Entries tab 0.15 s, search "a" (3,490 matches) 0.15 s.
- 17,300 entries (stress, about the same speed): same numbers. JSON 2.5 MB. Search 17,130 matches shows 200 and "Showing the first 200. Type more to narrow it down." Good.
- At 20,000: loads; Add expense refuses with a message; Mark paid does not (see table).
- Caps and what the person is told: entries 20,000 (message on add only); history 200 (silent); notes 500 (message on add, CODE); inbox 300 (message on the Inbox screen, "more messages are waiting on the phone", CODE); learned 200 and smsSeen 5,000 (silent, harmless). Restoring a file with more than 20,000 entries drops the extras with no message (CODE persistence.ts `break`).
- Export CSV: ranges This month / Last 3 months / This year / All = 241 / 836 / 3,202 / 3,518 rows; the files written had exactly those rows with correct header and signs. No financial-year range.

### 4. Tedium: the monthly routine for this household (counted)
| Job | Taps | Notes |
|---|---|---|
| Open Due, Mark paid x5 (rent, home EMI, SIP, electricity, phone) | 6 | each is one tap, with Undo |
| Fix electricity to the real bill | about 4 + typing | open entry, edit amount, save; every month |
| Card bill, per card: Mark paid + Add expense, Card bill, pick card, amount, Save | 8 + 5 digits | measured s16; 16 for two cards; amount not prefilled; Mark paid does not link to the payment |
| Quarterly or yearly bill | 1 | in its month |
| Review last month: Budget, More, Spending summary, Previous month | 4 | nothing is offered at month start |
| Salary: Add expense, Money in, amount, Save, twice | about 10 | cannot repeat |
| Portfolio: 8 holdings x (tap, value, Save) | about 22 | plus switching to Net worth |
| Bank messages to review | per message | depends on capture |
About 50 taps a month, 600 a year, nearly all of it things the app already knows.

### 5. Drift and clutter
- Categories: 25 listed always, including ones with no spend (School, Insurance). The "only for these months" option exists for seasonal ones. Add expense shows recent categories first, which keeps the picker short.
- Uncategorised keeps growing with UPI to people (Ramesh, Suresh). Bulk recategorise exists ("Select entries to change their category").
- Ended EMIs vanish (tidy but no record). Paused bills stay under "Not running".
- Cards: no closed state (see table).
- Notes: one long list; no archive for finished lists or old calcs; 7-day Trash. Done tasks have "Clear done".
- Portfolio: stale values are flagged and still counted in net worth, with a clear line saying so. Good.
- Trash: entries, cards and holdings purge after 7 days at launch (OBSERVED for cards).

### 6. Backup over time
- File 0.55 MB; at 20,000 entries about 3 MB (limit 25 MB). Round trip identical for every group checked. Not tested: Android file picker, native save.
- The only copy sits on the phone. `allowBackup="false"` also switches off Android's own backup. A lost or reset phone loses the year unless the person copied the file elsewhere. Nag: once per 14 days at launch, only after 30 days without a backup, shown as a toast that vanishes.

### 7. Screens at 360 px with the year of data (screenshots, all looked at)
- `budget-home.png`: month hero (Over budget by 64,606 in the first seed with a 90,000 limit), "6 to review", limit bar, "Needs attention" with three rows. Recent entries and "More in Budget" are below the first screen. Clean; nothing clipped. With a year of data the home still shows only the current month.
- `summary-nov.png`: Spending summary, month nav, filter, hero 1,54,606, comparison "7,566 less than 1 to 24 Oct (-39%)" and per-day average, categories with bars. Readable; long, 23 category rows.
- `dayview.png`: Day view, 3,996 for the day, per-card split, entries with chips. Fine.
- `notes.png`: Notes: search, List/Card, Trash (2), tag chip, Pinned (5), then Notes (24). Fine at 75 items but long.
- `due.png`: Due: 1,38,999 hero, This week 1, Later 8; rows wrap to three lines; Mark paid is a full button. Fine.
- `portfolio.png` (dots) and `portfolio-shown.png`: net worth in red with "Liabilities are larger than assets", split bars, stale banner. Fine.
- Also: `manage-cards.png`, `bills-*.png`, `due-missed.png`, `history.png`, `cap.png`, `holding.png`.

## Ideas that would make living with it easier (each tied to a finding)
1. A "Bills not recorded" line on Budget home and a count on the Due tab badge: "Rent 80 days overdue, not in your budget". (Forgotten Mark paid; silent under-count.)
2. Mark paid asks "same amount?" with the amount filled in and editable, and a date that defaults to the due date. (Variable bills; back-dated entries.)
3. Let a bill record itself on its due date when the person says it is an auto-debit (EMI, SIP, rent by standing order), with a daily quiet check. (About 6 taps a month; missed taps.)
4. Match a hand-typed entry to a bill: when Mark paid finds a same-amount entry within 3 days on the same account, link it instead of adding another. (Double rent.)
5. Mark paid on a card-bill reminder offers the payment entry, prefilled with what the card owes (or the statement-cycle total), one confirm. And an entry of type Card bill ticks the reminder. (16 taps for two cards; Due total misses card bills.)
6. Count card bills in "Amounts due in the next 30 days" using what the card owes. (Understated by 74,978.)
7. Repeating income ("Salary on the 1st"). Option to treat Investments, EMI principal as "saved", not spent, in the "Kept" line. (24 hand-typed entries; misleading Kept.)
8. A year view and a financial-year (Apr to Mar) option for the trend and for export; a one-line "Last month" recap when a new month starts. (Yearly view, 31 March.)
9. Spread lumpy bills: show "reserve 2,000 a month for insurance" and let the monthly limit include it. (March over budget.)
10. At the entry cap or at 15,000: say so on Budget home, and offer "Save entries before 2023 to a file and remove them". Make Mark paid refuse loudly at the cap. (Silent skip at 20,000.)
11. A "Closed" state for cards: hides it from pickers, keeps past entries linked. (Delete wipes history.)
12. Archive for finished lists and old calcs; a longer Trash than 7 days for notes, or a "Recently deleted" reminder. (Notes clutter.)
13. Show a bill's history: last paid, paid 11 of 12, total paid, and for an ended EMI the end date and total. (Write-only reminder history; ended EMI leaves no record.)
14. Portfolio: "Update all" one screen listing every holding with a box; offer to lower a loan balance by the EMI principal. Remember "show amounts" for the session. (22 taps; hidden every time.)
15. Backup: a share button (so the file can leave the phone), an automatic weekly file, and keep `lastBackupAt` correct after a restore. Count only live items in the restore confirm. (Single copy; stale nag after restore.)
16. History cap: a short line "Oldest calculations are removed after 200. Lock one to keep it." (Silent trimming.)

## What was not tested
- Anything on a phone: notifications and whether a missed Mark paid really goes quiet, the Android file save, share, reboot, battery, other time zones or a changed clock mid-year, the 9:00 am reminders.
- SMS capture over time (inbox only seeded, drain not run), duplicate matching between captured debits and Mark paid.
- Typing speed of the real keyboard; Add expense timing; undo after a long session.
- Bills dated on the 29th to 31st (anchor day logic is covered by unit tests, not re-run).
- Real bank statements against Owes; interest, fees, part payments.
- Disk and storage limits of Capacitor Preferences at 20,000 entries (browser localStorage was used here).

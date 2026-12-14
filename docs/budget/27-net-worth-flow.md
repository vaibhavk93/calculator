# Net worth: the use case, a review of what the app has, and the flow (Flow 11)

Written 2026-12-14, on the owner's instruction: create the Net worth flow from the use case, not only the look. Decided before this (D9): Net worth is reached by a small trend icon in the Budget header and opens as its own page with Back (`F10-1e`). Boards: `F11-*` on the canvas (replace `F10-1` to `F10-4`). Nothing in the app was changed. App facts ✅ read in `PortfolioScreen.tsx`, `lib/portfolio.ts`, `engine/investments/portfolio.ts`.

## 1. Who needs this, and what for

A person who already tracks spending in Calc and wants one honest number: "what am I worth, and is it going up?" Not a trader and not a bank app. Calc does not connect to any account, so every value is typed by the person.

| Job | How often | What "done" looks like |
|---|---|---|
| See the total and whether it grew | A few times a month | One glance: the number, and up or down since last month |
| Keep values current | Once a month, in one sitting | Every old value checked in under a minute, without opening each holding |
| Add something new | Rarely | Pick a kind, name it, give a value: under 30 seconds |
| Understand what it is made of | Occasionally | What I own versus what I owe, by kind |
| Fix a mistake or remove a holding | Rarely | One tap to fix, Remove with Undo |
| Keep it private | Whenever others can see the screen | One tap hides every amount |

The biggest risk to this feature is not the layout. It is that values go stale: a net worth built on five-month-old numbers is wrong and the person does not know. So the flow is built around one monthly routine: **see what is old, update it in one go**.

## 2. Review of what the app has today

| App has | Does it solve the need? | Verdict |
|---|---|---|
| Total in a big number, "You own / You owe" | Yes | Keep. **Add** "Up ₹62,000 since 13 Nov": the total alone does not say if it is going well |
| Stale banner: "3 of 5 values older than 30 days, includes values from 2 Oct" | Warns but gives no way to act | **Change**: one tile with the count and the oldest date, and the pinned button becomes "Update 3 old values" |
| "Split by kind": bars and a legend per kind | Duplicates the holdings list below, which also groups by kind with the same totals | **Remove the duplicate**: one list by kind (band with count and total), holdings under each band. The own/owe line at the top keeps the one-glance split |
| Last 6 months: bars, plus a "Leaves out X in Nov: no value" note per month | Useful. The note repeats for every month | Keep the bars, add the one-line change ("Up ₹2,52,000 since July"). Keep gap notes but show one line, not one per month |
| Holdings list, tap one to open a sheet | Right idea. The sheet mixes four jobs (value, date, kind, name, remove) | **Change** to a page led by the one thing people do: a new value. Name and kind move behind "Edit name or kind" |
| Add as a sheet with a 15-item kind picker | Too long to scan; sheets are not allowed for tasks | **Change**: a full page. **All 15 kinds are chips on the page itself**, grouped "I own" (Bank account, Fixed or recurring deposit, Stocks, Mutual funds, REITs and InvITs, Bonds, Sovereign gold bonds, Gold, Property, NPS, EPF, PPF, Other) and "I owe" (Loan, Card due). No extra picker screen; "Other" plus a free name covers anything not listed |
| Empty state "Nothing listed yet" and an Add button | Does not say what this is or that nothing is connected | **Change**: say what it is, that values are typed by hand, once a month is enough, and offer one-tap starters |
| Hide amounts (eye) | Yes | Keep. The 6-month bars are hidden with the amounts, as built |
| Remove with Undo | Yes | Keep. Shown as the Undo toast (6 seconds, countdown bar) |
| Two old kinds ("Stocks and mutual funds (old group)", "EPF, PPF, NPS (old group)") | Legacy, not for new entries | Never offered in the picker; existing holdings keep showing |
| Past values of one holding (up to 120 are stored) | Stored but not shown to the person | **Add** "Past values" on the holding page: shows the trend of one thing and lets a wrong value be found |

Unnecessary things removed: the duplicate split list, the per-month gap line repeated, the long "N of M values older than…" sentence next to a second "Includes values from" line, an Add button that competes with the monthly job, the kind and name fields on the daily "update" form.

## 3. The flow

```
Budget Home -- trend icon -> Net worth (F11-3)
   |                          |-- first time, nothing listed -> First visit (F11-1) -> Add (F11-2)
   |                          |-- "Update 3 old values" -> Update old values (F11-4) -> back, one "Saved" note
   |                          |-- a holding -> One holding (F11-5) -> back
   |                          |-- Add to portfolio (when nothing is old) -> Add (F11-2) -> back
   |                          |-- eye -> amounts hidden (F11-3b)
```

Every screen has one way in and a visible Back. At most three taps to anything. Add, Update and the holding page are full pages (owner's rule, no bottom sheets for tasks); inputs are the boxed field (D5).

| Board | Screen | What it must do |
|---|---|---|
| `F10-1e` | Budget Home | The way in: the trend icon beside search and the bell |
| `F11-1` | First visit | Explain, offer starters, one button "Add your first" |
| `F11-2`, `F11-2b` | Add to portfolio, and with errors | All kinds as chips first, grouped own and owe (the label of the amount follows the kind: "Value today" or "Amount you owe"), name, value, as-of date (today by default) |
| `F11-3` | Net worth | Total, change since last month, stale tile, 6 months, what you own and owe by kind |
| `F11-3b` | Amounts hidden | Every number replaced by dots, bars hidden |
| `F11-3c` | Owing more than owning | Negative total with the words "What you owe is more than what you own" in the warning colour, not red |
| `F11-3d` | After Remove | Bottom Undo toast with countdown; totals already recalculated |
| `F11-4` | Update old values | One page, each old holding with its last value filled in; change only what differs; one date; "Save 3 values" |
| `F11-3e` | After saving | Stale tile gone, new total and change, "Saved 3 values" toast (3 seconds), pinned button back to "Add to portfolio" |
| `F11-4b` | Could not save | A warning tile ("Your values are unchanged"), the blank row marked in words, "Try again"; nothing half-saved |
| `F11-5` | One holding | Current value and age, a field for the new value, three past values with "See all 6", edit name or kind, Remove |
| `F11-6` | Edit name or kind | All kinds as chips, the name; the past values stay when the kind changes |
| `F11-7` | Past values | Every stored value, newest first, tap one to correct or remove it |

## 4. Cases

| Case | Rule |
|---|---|
| No holdings | First visit page. No total, no chart |
| One holding | Total shown; chart hidden until two months have values |
| All values fresh | The stale tile is not shown; the pinned button is "Add to portfolio" |
| Some old (over 30 days) | Stale tile; pinned button "Update N old values". Old rows carry "updated 2 Oct · old" in the warning colour with the words |
| Owing more than owning | Negative total, shown with a minus and the plain sentence; no red |
| Hide amounts on | Amounts, change line and the 6-month bars hidden; counts stay |
| Add: name empty, amount empty or 0, date in the future or before 2000 | Inline messages in words with the warning icon; nothing saved. Amount 0 is refused with "Enter more than ₹0" (matches `validateHolding`) |
| Add: 100 holdings reached | "You have 100 things listed. Remove one to add another" (limit `MAX_HOLDINGS`) |
| Update: value unchanged | Allowed. It saves a new dated value, which resets the age (this is what "Same as before" does) |
| Update: same date already has a value | "This day already has a value. Saving replaces it" |
| Update: 120 values on one holding | The oldest value drops off; the person is not told (it is history only) |
| Save fails | "Couldn't save. Your values are unchanged" with Try again; nothing half-saved |
| Remove | Soft delete (`deletedAt`) with the Undo toast; the holding and its history return on Undo |
| Month with no value for a holding | That month leaves it out and says so once in a line under the chart |
| Large amounts | Indian grouping (18,42,000); the hero shrinks to fit (`FitHero`) |
| 200% font | Rows wrap to two lines; the footer button stays pinned |

## 5. Build items (added to `26-build-plan.md`, P6)

| # | Item |
|---|---|
| P6-5 | Net worth as a pushed page from the header icon; remove the Spending / Net worth switch and its unsaved view state |
| P6-6 | Change since last month (and since the first month shown) from `monthlySeries` |
| P6-7 | Stale tile and the monthly button; `Update old values` page with one store action that writes N dated values in one transaction |
| P6-8 | One list by kind (remove the duplicate split block); one gap line |
| P6-9 | Add and Update as full pages; all kinds as chips; Past values on the holding page |
| P6-10 | First visit page; Undo toast on Remove |

## 6. Ideas not drawn (decide later, none blocks the build)

- Card dues filled from the card bills Calc already knows ("You owe ₹4,000 on HDFC Regalia"): useful, but couples two features. Not drawn.
- A gentle monthly reminder "Update your net worth" (off by default, in Notifications under Bills). Not drawn.
- A goal line on the chart. Not drawn: nobody asked for it.

## 7. Wording and fields (2026-12-14, owner: keep it formal)

- The date is not a field on Add, Update old values or the holding page. It is one quiet line, "As of today, 14 Dec 2026", with a **Change** link that opens the date only when needed. Past dates still work (the app stores a date per value).
- Helper lines that only repeat the label are removed ("So you know which is which", "What it is worth now", "The day this value is from"). A hint stays only when it prevents a mistake ("Leave out interest still to come").

## Header cards and number format (2026-12-14, owner comment)

The two summary lines under the Net worth figure are now three small cards in a row: You own, You owe, Since <date> (green when up, red when down). Hidden shows dots in the same cards; the negative page shows two cards (You own, You owe in red) under the warning line.

Number format rule: money is always Indian grouping with the rupee sign (₹21,90,000). The hero figure and list rows show the full number. A card shows the full number while it fits on one line (up to ₹99,99,999); from one crore up, a card shows a short form (₹1.24 Cr, ₹21.9 L) and the full number is one tap away. Applies to any card or tile that shows money (also future Budget summary tiles). The existing money formatter in `src/lib` and the engine's `Dec` handle grouping; the short form is new work.

## 8. Design R1 (frozen 2026-12-14, canvas publish 21): what changed, what the build must follow

These supersede the sections above where they differ. Board history is in `canvas-changelog.md`, and the release is defined in `design-releases.md`.

| Topic | R1 rule | Replaces |
|---|---|---|
| Header | The total, then one line: "+₹62,000 since the last update, 12 Dec" (green up, red down). Below it, two columns split by a hairline: You own, You owe. No boxed cards. | The three header cards; "since last month" (P6-6) |
| Change since | Compared with the value before the **last update** (decision 10), not with last month | P6-6 |
| Old values | No stale tile or alert. Old rows say "updated 2 Oct · old" in the warning colour, and the footer button reads "Update N values" | The stale tile (P6-7 keeps the one-go Update page) |
| Card bills | A "Card bills" group under What you owe, filled automatically from Budget entries per card, with the row note "from Budget · match it to your statement". It is not added by hand (decision 8) | Section 6, "Card dues" idea, now decided |
| Add: own or owe | A small I own / I owe pill toggle first. The type chips below change with it (decision 9). Own: 13 types. Owe: Home loan, Car loan, Personal loan, Education loan, Gold loan, Owed to a person, Other. All owe types roll up into "Loans" | One mixed chip list, "Loan" |
| Edit | The toggle is locked to the original side, with a note. To move a holding between own and owe, remove it and add it again (past values never flip sign) | — |
| Negative total | Red minus total; no sentence under it. The chart draws a ₹0 line: bars above in the accent colour, bars below in red. Use the zero line whenever any month in view is ₹0 or less | The warning-colour sentence; bars rising for negative months |
| Went down | New board F11-3f: red change line, same layout. The chart has no caption | — |
| Chart caption | None on any board. Its meaning goes into the chart's screen-reader label | "Up ₹2,52,000 since July" captions |
| Words | "Net worth" everywhere (no "portfolio"); "type" (no "kind"). Titles: "Add to net worth", "Update values", "Edit name or type", "Remove from net worth". No text that repeats what the screen shows | Earlier wording |
| Update page | Intro: "Change what moved. The rest are saved as checked today." No "No change" line. Failure: "Couldn't save / Nothing was saved. Your entries are still here." | "Same as before", "Your values are unchanged" |

Open, decide before or during the build (defaults in brackets): the total stays green while above zero even when the change is red [keep]; Edit lock [keep locked]; past-value rows 40 px, not tappable on F11-5 [read-only].

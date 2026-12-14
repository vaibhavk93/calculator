# Gap analysis — Budget Tracker

What the requirement needs, what the build already does, and what must change. Labels:

| Label | Means |
|---|---|
| **PRESENT** | Exists and is usable as it is |
| **IMPROVE** | Exists but needs a change |
| **ADD** | Does not exist; must be built |
| **DECIDE** | Needs the owner's answer before anyone builds |

"Owner" is the layer that must change: **engine** (`src/lib/*`), **store** (`src/store/app.ts`),
**screens** (`src/features/budget/*`), **phone** (a device test), or **owner** (a decision).
Confidence: ✅ read in a source · ⚠️ inferred · ❓ not found.

## The picture in one table

| Layer | PRESENT | IMPROVE | ADD | DECIDE |
|---|---|---|---|---|
| Capture | 9 | 3 | 2 | 1 |
| Categorise | 7 | 2 | 1 | 2 |
| Payment identity | 8 | 2 | 0 | 2 |
| Summarise | 10 | 2 | 2 | 1 |
| Limits and alerts | 6 | 3 | 2 | 3 |
| Bills and reminders | 7 | 1 | 0 | 1 |
| Bank-message capture | 10 | 2 | 0 | 2 |
| Usage states and presentation | 1 | 2 | 4 | 1 |
| Measurement | 0 | 0 | 3 | 1 |
| Safety, abuse, privacy | 8 | 2 | 1 | 1 |
| Retention and export | 6 | 2 | 1 | 0 |
| **Total** | **72** | **21** | **16** | **15** |

Read that as: the feature is largely built. **The gap is not engine work — it is presentation,
proof and five owner decisions.** Only three of the 16 ADD rows touch `src/lib`.

---

## Layer 1 — Capture

| Need | Present today | IMPROVE | ADD | DECIDE | Owner | Conf. | Source |
|---|---|---|---|---|---|---|---|
| Amount + note in ≤ 2 extra taps | Add sheet, amount auto-focused, note pre-fills category/mode/card from the last entry with the same note | — | — | — | — | ✅ | `suggestFor`, `sheets.tsx:179` |
| Date defaults to today | Yes; Day view pre-dates to the day you opened | — | — | — | — | ✅ | `DayView.tsx:174` |
| Validation in words | Amount, date, category-month, card-fit all refuse with plain words; the button is never disabled | — | — | — | — | ✅ | `validateExpense` |
| Known amount bug | **B-23: `-500` reported as saving `+500`** | Confirm with a test run, then fix or close | — | — | engine | ❓ | `BUDGET-PLAN` J, `TEST-REPORT-budget` |
| Success feedback | None on a manual add; Inbox and Import both toast | Add the same one-line confirmation everywhere, or remove it from the other two | — | — | screens | ⚠️ | read in `sheets.tsx` |
| Warn when this entry crosses a limit | Nothing at save time | — | The one-line snack `BUDGET-PLAN` F asks for: once per crossing per month | Whether a snack is wanted at all, given "no nagging" | screens | ❓ | `BUDGET-PLAN` F |
| Quick add from outside the tab | Launcher shortcut, calculator result → "Add expense", Tip-and-split → "Save my share" | — | — | — | — | ✅ | `EVOLUTION-PLAN` Q9, `FEATURES` 33g |
| Home-screen widget | None | — | A 1x1 "Add expense" widget ⚠️ proposed, unproven | — | screens + Android | ⚠️ | no source; research found no tap-count evidence (doc 06 R1) |
| "Not now" on the bill guess | Remembered in a module-level `Set`, lost on reload | Persist it per bill title | — | — | store | ✅ | `sheets.tsx:74` |

## Layer 2 — Categorise

| Need | Present today | IMPROVE | ADD | DECIDE | Owner | Conf. | Source |
|---|---|---|---|---|---|---|---|
| Two levels, leaf stored | Yes, one field | — | — | — | — | ✅ | `BUDGET-PLAN` D3 |
| Pick, don't type | Five recent chips + a "More" picker with search above 8 options and inline "Add …" | — | — | — | — | ✅ | `sheets.tsx:349` |
| Rules and learning | 100 whole-word rules, newest wins; learned payees by counting | — | — | — | — | ✅ | `ruleFor`, `inbox.ts:114` |
| Month-limited categories | `months`, inherited by children | — | — | — | — | ✅ | `categoryMonths` |
| Delete a category | Hide, children hidden too, **no Undo** | Give it Undo, or write the exception into `CLAUDE.md` | — | D1: hide / move entries / make Uncategorised | store + owner | ✅ | `app.ts:1303` |
| Rename | No duplicate check in the store, only in the sheet | Move the check into the store | — | — | store | ⚠️ | `app.ts:1296` |
| Tags, or splitting one expense | Neither | — | Both, if wanted | D6 ("needs a critic first") | engine + store | ✅ | `THE-PLAN` D4, D6 |

## Layer 3 — Payment identity

| Need | Present today | IMPROVE | ADD | DECIDE | Owner | Conf. | Source |
|---|---|---|---|---|---|---|---|
| Mode + instrument, both optional | Yes, with fit rules; UPI-on-RuPay handled | — | — | — | — | ✅ | `instrumentFitsMode` |
| A mode change drops a card that no longer fits | Says which card was taken off and why | — | — | — | — | ✅ | asserted in `e2e/budget.test.mjs:640` |
| Card outstanding and utilisation | All-time outstanding; utilisation only with a credit limit | Offer outstanding **per statement cycle**, which is what a user pays | — | — | engine | ⚠️ | `cardOutstanding` |
| "What this card cost you" | Annual fee + entries whose category name matches `interest|fee|charge` | Make the cost categories explicit instead of name-matched | — | — | engine | ✅ | `cardCostIn:1285` |
| Delete a card | Soft delete, but strips `instrumentId` from every past entry; Undo cannot restore | Keep the link and hide the card | — | D5 | store + owner | ✅ | `app.ts:1436` |
| Card-rate / reward helper | The user's own reward note is stored but never read | — | — | Deferred until the owner types two cards' rates by hand | — | ✅ | `BUDGET-PLAN` E |
| Editing a card detaches its bill payment | **ST10 / B-04**, last seen open | Confirm with a test run, then fix | — | — | store | ❓ | `TEST-REPORT-budget` |

## Layer 4 — Summarise

| Need | Present today | IMPROVE | ADD | DECIDE | Owner | Conf. | Source |
|---|---|---|---|---|---|---|---|
| Total, average, versus last month, 6-month trend | All four, with same-days comparison | — | — | — | — | ✅ | `compareLastMonth` |
| By category, biggest five, paid with | All three, ranked, with numbers in text | — | — | — | — | ✅ | `summarise` |
| Day heatmap and Day view | Both; heatmap is one hue, labels carry date, amount, count | Two different "tap a day" behaviours exist on one screen (heatmap filters Entries; a day header opens Day view) — pick one | — | — | screens | ✅ | `Heatmap.tsx:32` vs `SpendSummary.tsx:337` |
| Statement-cycle view | Per card, entry's own date decides the cycle | — | — | — | — | ✅ | `cycleRange` |
| No pie, treemap or Sankey | Honoured: flat bars, grid, lists | — | — | — | — | ✅ | `BUDGET-PLAN` I |
| Month-end summary | None | — | A "last month in one screen" view | — | screens | ✅ | `THE-PLAN` D3 |
| Future months | `MonthNav` has no upper bound; a future month looks like an empty one | Mark a future month as future, or stop at this month | — | — | screens | ⚠️ | `SpendSummary.tsx:109` |
| Infographics beyond bars | Bars, grid, lists only | — | A month heatmap legend upgrade, a limit "you are here" scale, a weekly strip — all within the no-pie rule (doc 09) | Which, if any, earn their space | screens + owner | ⚠️ | `DESIGN-SYSTEM` 3 |

## Layer 5 — Limits and alerts

| Need | Present today | IMPROVE | ADD | DECIDE | Owner | Conf. | Source |
|---|---|---|---|---|---|---|---|
| Overall + per-category + per-subcategory limits | All three, with per-month overrides | — | — | — | — | ✅ | `effectiveLimit` |
| States in words | fine / close / reached / over, plus pace | — | — | D2: is 80% right? | engine + owner | ✅ | `limitState` |
| Needs attention | Max 3, worst first, **categories only** | Include the overall limit, or say in the UI that it is not included | — | — | engine | ✅ | `needsAttention:1153` |
| Over-limit bar | Stays grey while the words say over | Fix | — | D7: red, or no bar | screens + owner | ✅ | `EVOLUTION-PLAN` V7 |
| Pace | Current month only, only while money is left; the screen never says why it vanished | Say why ("no pace once you are over") | — | — | screens | ✅ | `paceLeft` |
| Limit crossed → tell me | Nothing | — | In-app snack (Layer 1), and a notification | Notifications are out for v1; keep them out? | screens + owner | ✅ | `THE-PLAN` D2, `BUDGET-PLAN` F |
| Rollover / envelopes | None, deliberately | — | — | — | — | ✅ | ruled out, `BUDGET-PLAN` I |

## Layer 6 — Bills and reminders

| Need | Present today | IMPROVE | ADD | DECIDE | Owner | Conf. | Source |
|---|---|---|---|---|---|---|---|
| One record owns card, reminder and entries | Yes | — | — | — | — | ✅ | `BUDGET-PLAN` J |
| Mark paid adds the entry, with Undo | Yes, once per bill per date | — | — | — | — | ✅ | `settleBill` |
| Pause / Resume / Stop | All three, Undo restores | — | — | — | — | ✅ | `app.ts` |
| Next due never looks overdue from back-dating | `rollForward` handles it | — | — | — | — | ✅ | `recurring.ts` |
| "Looks monthly" guess | 3+ same-note entries, 25–35 days apart, within 10% | Quarterly and yearly guesses | — | — | engine | ✅ | `recurring.ts:97` |
| Reminder survives a killed process | **Unproven after four rounds** | — | — | — | phone | ❓ | `TESTING` 4 |

## Layer 7 — Bank-message capture

| Need | Present today | IMPROVE | ADD | DECIDE | Owner | Conf. | Source |
|---|---|---|---|---|---|---|---|
| Off by default, letter senders only, encrypted queue, parser fails closed | All four | — | — | — | — | ✅ | `SMS-CAPTURE` |
| Review-first inbox with clubs and sections | Built, with Approve all suggested | — | — | — | — | ✅ | `InboxScreen.tsx` |
| Auto-add gate + circuit breaker | Nine conditions, 2-of-10 breaker | Cap the batch against `MAX_EXPENSES` (one batch can exceed it) | — | D8: turn it on | engine + owner | ⚠️ | `inbox.ts:203` |
| Own-money handling | FD, RD, sweep, self transfer, card bill; unsure = spend | — | — | D4: credits as income | engine + owner | ✅ | `ownMoney.ts` per `SMS-CAPTURE` |
| Review card UI asked for on 2026-11-25 (pills, swipe approve/dismiss, short vibration) | `reviewHints.ts` exists, **no UI** | Build it; research says swipe-dismiss must be reversible and buttons must still work | — | — | screens | ✅ | `SESSION-STATE` R43, `research/SMS-REVIEW-RESEARCH` s5 |
| Proof on a real bank message | **Never done end to end** | — | — | — | phone + owner | ❓ | `RESUME-HERE` s5 |

## Layer 8 — Usage states and presentation (the source prompt's "six stages")

The source prompt's lifecycle stages came from a server-side classifier. Here the only honest signal
is what is already on the phone. Four presentation states, derived on read, never stored, never shown
as a label ⚠️ — all of this layer is proposed by this run.

| Need | Present today | IMPROVE | ADD | DECIDE | Owner | Conf. | Source |
|---|---|---|---|---|---|---|---|
| Empty state | Home has a real one: "No spending yet" + six routes | Cut it to one action plus two routes; six choices on an empty screen is a menu, not a start | — | — | screens | ✅ | `BudgetScreen.tsx:129` |
| First-week state | Nothing distinguishes it | The hero means little at 3 entries; lead with the count and the next step instead | — | — | screens | ⚠️ | — |
| Settled state | The populated home | — | — | — | — | ✅ | — |
| Lapsed state (nothing logged for 14+ days) | Nothing; the month hero just reads low, which is **wrong by omission** | — | A quiet line that says the data is thin, not that spending fell | How many days is lapsed (14 proposed) | screens + owner | ⚠️ | research R1: lapsing is normal, not failure |
| A state engine | None | — | One pure function, `usageState(budget, today)`, in `src/lib/` with tests | — | engine | ⚠️ | — |
| Habit loop (cue → action → reward → investment) | Partly: the launcher shortcut is a cue, the reward is a clearer number | — | Name the loop explicitly per state in the designs (doc 09) | — | screens | ⚠️ | doc 06 R2 |

## Layer 9 — Measurement

| Need | Present today | IMPROVE | ADD | DECIDE | Owner | Conf. | Source |
|---|---|---|---|---|---|---|---|
| Any analytics | **None, by design** — no analytics anywhere, ever | — | — | — | — | ✅ | `THE-PLAN` 9 |
| Knowing whether a change helped | Nothing | — | A local, visible-to-the-user "your month in numbers" is the only honest substitute ⚠️ | Whether even an on-device counter is acceptable | owner | ⚠️ | — |
| Control groups / A-B | Impossible with one user and no analytics | — | — | — | — | ✅ | — |
| Proxy evidence | The owner's own QA copy and the e2e screenshots | Treat the owner's phone as the only test population, and say so in every claim | — | — | — | ⚠️ | — |

**This is the hardest gap in the whole document.** The source prompt assumed KPIs per stage. Here
there is no telemetry and there never will be, so no design in this folder can be claimed to work.
Every design decision must therefore be argued from a rule, a cited study, or the owner's judgement —
never from "data will tell us".

## Layer 10 — Safety, abuse, privacy

| Need | Present today | IMPROVE | ADD | DECIDE | Owner | Conf. | Source |
|---|---|---|---|---|---|---|---|
| Nothing leaves the phone | True inside Budget: no network call | — | — | — | — | ✅ | `EVOLUTION-PLAN` s10 |
| Card numbers | Only last 4; 5+ digits refused; 13+ digit runs in notes refused | — | — | — | — | ✅ | `validateInstrumentFields` |
| SMS privacy | Encrypted queue, no content logging (a test greps for `Log.*`), `allowBackup=false`, masked reader log | — | — | — | — | ✅ | `SMS-CAPTURE` |
| App lock, hide in recents | Built and phone-tested | — | — | — | — | ✅ | `SESSION-STATE` R42b |
| Backups | Plain JSON unless a passphrase is set | Say so where the user presses Export | — | — | screens | ✅ | `EVOLUTION-PLAN` Q3 |
| CCPA 2023 dark patterns | No nagging and no false urgency exist today | Keep reminder copy user-permitted and cue-bound; see the lab in doc 09 | A one-page copy rule in `UX-GUIDELINES` | Whether the guidelines bind a free offline app at all (legal ❓) | screens + owner | ⚠️ | doc 06 R4 |
| Formula injection in CSV | Guarded | — | — | — | — | ✅ | `FEATURES` 33f |

## Layer 11 — Retention and export

| Need | Present today | IMPROVE | ADD | DECIDE | Owner | Conf. | Source |
|---|---|---|---|---|---|---|---|
| Trash | 7 days, expenses, notes, holdings | — | — | — | — | ✅ | `app.ts:437` |
| Deleted categories, cards, bills | **Never purged**; they stay in the arrays for ever | Purge them once nothing references them | — | — | store | ✅ | read in `app.ts` |
| Inbox retention | Resolved pruned after 14 days, pending never | — | — | — | — | ✅ | `pruneInbox` |
| CSV export | BOM, RFC 4180, injection guard, four ranges | **Phone-unproven** | — | — | phone | ✅ | `FEATURES` 33f |
| Backup round trip | Tested, including a newer schema | — | — | — | — | ✅ | `EVOLUTION-PLAN` Q10 |
| Statement import | CSV built, PDF deferred | — | PDF, later | — | engine | ✅ | `SMS-CAPTURE` |

---

## The system model, checked against the evidence

`project/context.md` → System model made five claims. Verdict on each:

| Claim | Verdict |
|---|---|
| "Everything is on the phone; no server, no sync" | **Confirmed.** No network call exists in `src/features/budget` or `src/lib/budget.ts` ✅. |
| "`src/engine/` holds the maths" | **Challenged.** The *budget* maths lives in `src/lib/budget.ts`, not in `src/engine/`; the engine only supplies `Decimal` ✅. The layering rule is still honoured (lib may import engine), but a reader expecting loan-style purity in `engine/` will not find budget rules there. |
| "Pure functions over one `BudgetData`" | **Confirmed**, and stronger than claimed: totals are never stored and one function gates every spend total, enforced by `architecture.test.ts` ✅. |
| "Read through `sanitizeBudget` on every load" | **Confirmed**, and it actively repairs damaged data rather than rejecting it ✅. |
| "There is no user-level state" | **Confirmed**, and it is the real gap: the app knows the month, but it has no idea whether this user started yesterday or stopped three weeks ago. Layer 8 exists because of this ⚠️. |

## Five scenarios, step by step

**1 — A ₹1,200 grocery expense, typed by hand.**
Sheet opens, amount focused → note "Groceries" → `suggestFor` fills Food + the card used last time →
Add → `addExpense` validates, caps at 20,000, writes `BudgetData` → storage saves (9 ms at 20,000
entries) → home recomputes `summarise` → hero, Needs attention and the limit bar all move.
**Breaks:** no confirmation that it saved; if this entry just crossed 80%, nothing says so until the
user looks up at the panel.

**2 — A UPI payment from a RuPay credit card, ₹2,600.**
Mode UPI + instrument Tata Neo → `instrumentFitsMode` allows it only because the network is RuPay →
counted under **mode UPI** and **instrument Tata Neo** → the month hero includes it → the card view in
statement-cycle mode places it by its own date.
**Breaks:** nothing. This is the system's best-designed path.

**3 — The card bill is paid, ₹18,500.**
Kind = Card bill → category and mode cleared, a credit card required → `countsAsSpend` returns false →
the month total does **not** move → `cardOutstanding` drops by ₹18,500 → the entry is still listed.
**Breaks:** nothing in the maths. On screen, a ₹18,500 row that changes no total is only explained by
its own label, and the e2e test already checks it is excluded from "Biggest spends".

**4 — A bank message arrives while the app is closed.**
Receiver (on, letter sender) → AES-256-GCM queue → app opens → `drainQueue` → `planDrain` drops
non-payments, ignored cards and known fingerprints, merges twins, flags own money → `autoAddCheck`
needs nine conditions → either auto-added with Undo, or waiting in the inbox → save, **then**
acknowledge.
**Breaks:** three places. (a) The inbox full → the message stays queued, correct but invisible to the
user. (b) The batch can push past 20,000 entries. (c) **None of this has been proven on a real bank
message**, so every own-money rule is still synthetic.

**5 — The user stops logging for three weeks, then opens the app.**
Home computes this month → the hero reads low because nothing was entered → Needs attention is empty
→ the trend shows a dip → nothing anywhere says "this looks low because you stopped logging".
**Breaks:** this is the one scenario where the app is actively misleading. It is the whole case for
Layer 8, and the cheapest high-value change in this document.

## Verdict for the next release

**What it can carry with no engine change:** the whole of Layers 1–7 as they stand. Budget Tracker is
a finished feature with a presentation problem, not a half-built one.

**What needs small, contained extensions (a day or two each):** the over-limit bar (D7), "no pace
once you are over" in words, a future month marked as future, one tap-a-day behaviour instead of two,
a success line after a manual add, persisting the bill-guess dismissal, the overall limit in Needs
attention, and `usageState()` with its four states.

**What it cannot carry alone:** anything that needs proof. Auto-add on real messages, reminder
survival on a killed process, CSV export on a phone, and the whole of Layer 9 — these need the
owner's device and the owner's time, not code.

**The binding constraint** is not engineering capacity. It is **decision D3** (Money redesign, yes or
no). Until that is answered, every screen in this folder is drawn against a layout that may be
replaced, and the project's own notes say the polish batch is waiting on it ✅.

## Questions for engineering

| # | Question | Who | Why it matters |
|---|---|---|---|
| E1 | Is B-23 (`-500` → `+500`) open? | a test run | A wrong sign in a money field is the worst class of bug this app can have |
| E2 | Is ST10 (editing a card's holder detaches its bill payment) open? | a test run | Silently changes an owed amount |
| E3 | Should the auto-add batch check `MAX_EXPENSES` per item rather than per batch? | owner | Bounded, but it breaks a stated cap |
| E4 | Can `deleteInstrument` keep `instrumentId` and merely hide the card? | owner | Today Undo cannot restore history |
| E5 | Should deleted categories, cards and bills be purged once unreferenced? | owner | They accumulate for ever and are excluded from the live caps |
| E6 | Per-cycle card outstanding as well as all-time? | owner | All-time is not the number a user pays |
| E7 | Does a bill reminder fire after the process is killed? | a phone test | The only unproven promise the app makes out loud |

# Decisions, candidate numbers and action items

> **Update 2026-12-13 (owner decision D1):** the "close to limit" line is **75%**, and limit bars are four equal quarters (25, 50, 75, 100). Wherever this file says 80%, read 75%. The app's `CLOSE_AT` (0.8) changes with build item P4-1 in `26-build-plan.md`. The design boards already show the quarters and "75% used or more".


**There are no meetings on this project.** No Drive, Confluence, Jira, Granola or transcript source
exists for Calc, and no doc names a second attendee ❓. Phase 3 of the method is therefore served by
the dated decision entries inside the repo's own docs, read in the same shape: what changed, what was
decided, what is still a candidate, and who must act.

Labels: ✅ read in a named source · ⚠️ inferred · ❓ not found.

## A. What changed, by date

Each row is a dated entry in a doc, treated the way a meeting note would be. Newest wins.

| Date | Topic | Before | Now | Source |
|---|---|---|---|---|
| 2026-11-02 | Budget shape | One Budget screen holding everything | Lean home ("how am I doing?") + a separate Spend Summary ("where did it go?") | ✅ `BUDGET-PLAN` B |
| 2026-11-02 | Category depth | One flat list | Two levels; `categoryId` is the leaf, no second field | ✅ `BUDGET-PLAN` D2, D3 |
| 2026-11-02 | Payment | One field | Mode (route) + instrument (account), both optional | ✅ `BUDGET-PLAN` D1 |
| 2026-11-02 | Good/bad colour | Banned outright; sign and weight only | `positive` / `negative` allowed, never as the only signal | ✅ `DESIGN-SYSTEM` 3, owner's decision |
| 2026-11-02 | Section colour | Lists looked the same | Eight tints as **identity, never state** | ✅ `DESIGN-SYSTEM` 3 |
| 2026-11-03 | Refunds | Not tracked | An explicit `refund` flag, stored positive, subtracted from every total | ✅ `BUDGET-PLAN` J |
| 2026-11-03 | Bills | Offer to add the entry | **Auto-add** the entry on Mark paid, with Undo | ✅ `BUDGET-PLAN` J |
| 2026-11-03 | Statement cycle | Calendar month only | A per-card cycle view; the entry's own date decides the cycle | ✅ `BUDGET-PLAN` J |
| 2026-11-03 | SMS capture | **Ruled out** (breaks "nothing leaves the phone") | **Must-have**, owner override | ✅ `SMS-CAPTURE`, `THE-PLAN` 9 |
| 2026-11-04 | Net worth | Ruled out | "Yes, build it" — built smaller as Portfolio P1 | ✅ `THE-PLAN` 5 |
| 2026-11-04 | Screen hierarchy | Stacked tinted cards | Three tiers: the answer (bare), content (hairline rows), navigation (one quiet list). Budget home is the reference screen | ✅ `DESIGN-SYSTEM` 3 |
| 2026-11-05 | Portfolio scope | Categories, platform, folio, units, maturity, XIRR, CSV | Cut ~3x by a critic: name, kind, value history only | ✅ `THE-PLAN` Portfolio P1 |
| 2026-11-06 | Budget home navigation | Four tinted nav cards | One "More in Budget" sheet | ✅ `THE-PLAN` B11 |
| 2026-11-11 | SMS storage rule | "Message text is never stored" | An **encrypted queue** held until the app opens, over a critic's "build smaller" | ✅ `SMS-INBOX-PLAN` s7 |
| 2026-11-11 | Auto-add | — | Review-first is the default; auto-add needs two identical confirmations, never UPI to a person, always Undo, plus a circuit breaker. **Do not re-ask.** | ✅ `PROJECT-STATUS` s6 |
| 2026-11-25 | Release | Play Store work in progress | Personal use for now: privacy policy, Play SMS declaration and release **on hold** | ✅ `SESSION-STATE` Round 43 |
| 2026-11-25 | Storage split | Open question Q5 | Closed, no split: a 20,000-entry save measured 9 ms | ✅ `EVOLUTION-PLAN` Q5 |
| 2026-11-26 | Themes | Four accent colours | Three colour themes x dark/light; **Aurora is the default** | ✅ `DESIGN-SYSTEM` 3 |
| 2026-11-26 | Errors | Split three ways (`negative`, `warn`, `alert`) | One rule: `warn` + icon + words | ✅ `DESIGN-SYSTEM` 3 |

## B. Decisions only the owner can make

The source prompt's "What this means for Umang" has no counterpart here, so it becomes this list.
Nothing below should be built until it is answered.

| # | Decision | Why it is blocking | Source |
|---|---|---|---|
| D1 | Is "delete a category = hide and keep the name" right, or should it offer to move the entries, or make them Uncategorised? | Changes a built behaviour and the data a restore produces | ✅ `BUDGET-PLAN` D7, never answered |
| D2 | **Decided 2026-12-13: 75%.** Was: is the **80%** "close to the limit" line right? Spendee uses 75 / 90 / 100 | One constant, used on every limit row, and the code calls it a guess | ✅ `BUDGET-PLAN` H P4 |
| D3 | Adopt the **Money redesign** (Budget + Due merged into one "Money" tab, four tabs total) or keep five tabs? | Every design in this folder assumes the answer. The visual-polish batch is explicitly waiting on it | ✅ `SESSION-STATE` Round 43, `docs/design/money.md` |
| D4 | Can a bank **credit** become a "money in" entry? | Two docs disagree; it changes what capture offers | ✅ conflict Q4 in doc 03 |
| D5 | Should `deleteInstrument` keep stripping `instrumentId` from past entries? | Today Undo cannot restore the card. Silent history loss | ✅ `store/app.ts:1436` |
| D6 | Start the three "needs a critic first" items — tags, splitting one expense, "owed back"? | Each is a data-model change | ✅ `RESUME-HERE` s5 |
| D7 | Over-limit bar: colour it `negative`, or drop the bar when over? | Open defect V7; words and colour currently disagree | ✅ `EVOLUTION-PLAN` V7 |
| D8 | Turn **auto-add** on for the owner's own phone, after a week of watching suggestions? | The only way to prove the learning rules on real messages | ✅ `RESUME-HERE` s5 |
| D9 | Play Store: go or no-go, and therefore whether the SMS receiver ships at all | Plan B is a build with no receiver | ✅ `PLAY-SMS-POLICY` |

## C. Candidate numbers — nothing here is final

| Item | Candidates in the sources | Who decides | Status |
|---|---|---|---|
| "Close to the limit" | 80% (built) · 75 / 90 / 100 (Spendee) | owner | candidate ✅ `BUDGET-PLAN` H |
| "Needs attention" rows | 3 (built) | owner | built, unproven |
| Stale card-rate warning | 90 days ("a guess") | owner | candidate ✅ `BUDGET-PLAN` E |
| Auto-add confirmations | 2 identical (built) | owner | decided, do not re-ask ✅ |
| Circuit breaker | 2 bad of the last 10 (built) | owner | decided ✅ |
| Lapsed-user window | 14 days (proposed by this run) | owner | ⚠️ candidate, see doc 07 |
| Entry cap | 20,000 (built) | owner | settled by measurement ✅ Q5 |
| SMS queue | 500 messages / 30 days | owner | built ✅ |

## D. Action items

### D.1 Explicit — written in a doc as owed

| Owner | Action | By when | Source |
|---|---|---|---|
| Vaibhav | Rescan real bank messages and hand over the "Copy masked examples" block. Every FD, deposit and self-transfer rule is synthetic until then | before auto-add is trusted | ✅ `RESUME-HERE` s5 |
| Vaibhav | Watch suggestions for about a week, then decide on auto-add (D8) | after a week of real messages | ✅ `RESUME-HERE` s5 |
| Vaibhav | Move old portfolio holdings to exact kinds | open | ✅ `PROJECT-STATUS` s10 |
| Vaibhav | Play go/no-go, privacy-policy review, SMS declaration, hosted policy URL | on hold since 2026-11-25 | ✅ `SESSION-STATE` R43 |
| Vaibhav | Confirm the real Budget entry changed from Spending to "Transfer between own accounts" on 2026-11-02 | open | ✅ `THE-PLAN` 3c |
| Vaibhav | Pick the Money redesign or reject it (D3) — the polish batch is blocked on it | blocking | ✅ `SESSION-STATE` R43 |
| A session | Prove a bill reminder survives a killed process on a phone | open after four rounds | ✅ `TESTING` 4 |
| A session | Answer Q1 (B-23) and Q2 (ST10) with a test run | open | ✅ doc 03 |

### D.2 Implied — "confirm with owner" before acting

| Owner | Action | Why it is implied, not agreed |
|---|---|---|
| Vaibhav | Fix the stale headers in `BUDGET-PLAN`, `PORTFOLIO-PLAN`, `PRD` G, `MEMORY-LAYER` 4.6b and `CLAUDE.md` | Six docs now contradict the build (doc 02 → Conflicts). No doc says to fix them |
| Vaibhav | Move all test and build counts into `SESSION-STATE` only | `CLAUDE.md` already says counts live there; three docs break it |
| Vaibhav | Give `deleteCategory` and `deleteInstrument` Undo, or write the exception into `CLAUDE.md` | The rule says every delete is undoable; two deletes are not |
| Vaibhav | Add a success signal after a manual add | Only an inconsistency with Inbox and Import, not a stated requirement |
| Vaibhav | Build the "crossed 80% / 100%" one-line snack | `BUDGET-PLAN` F asks for it; nothing records it as cut |

### D.3 What this means for Vaibhav

1. **Answer D3 first.** Four of the nine owner decisions and most of the design work hang off whether
   Budget and Due merge into one Money tab. It is one question and it unblocks the most.
2. **Then D2 (the 80% line) and D7 (the over-limit bar).** Both are one-line changes that touch every
   limit row, and both are cheap to get wrong later.
3. **Hand over the masked message examples.** Until then, every claim about FD, sweep and
   self-transfer handling is synthetic, and auto-add cannot honestly be recommended.
4. **Accept that the next release is personal, not Play.** With the release on hold, the useful target
   is the QA copy on the phone, not the store, so the December-sized work in doc 10 assumes that.
5. **Leave the docs alone or fix them deliberately.** Six are stale. Picking which to fix is a
   15-minute decision; leaving them is how a future session builds the wrong thing.

### D.4 Questions to bring to the next working session

1. Money redesign: yes or no (D3)?
2. 80% or 75/90/100 (D2)?
3. Does the over-limit bar turn red, or disappear (D7)?
4. Credits as income entries: offer them, or stay silent (D4)?
5. Should a logging **streak** exist at all? The research found no controlled evidence that streaks
   help, and the design system's calm register argues against it (doc 06 R2) ⚠️.

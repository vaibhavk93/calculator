# Design research — Budget Tracker

Done with web search plus page fetches on 2026-12-08 (Claude Research was not used). Generic queries
only; no Calc-specific term was sent to any service.

**How to read the confidence column.** "High" means a peer-reviewed or official primary source that
was opened and read. "Medium" means a credible secondary source, or a primary source seen only
through a search summary. "Low" means vendor marketing or a design blog. A competitor's screen is
labelled **convention**, which is not evidence that the pattern works.

---

## R1 — Why manual expense tracking stops

| Finding | Source | Date | Supports | Implication for Calc | Conf. |
|---|---|---|---|---|---|
| Of 193 past self-trackers, 101 had tracked finances. Among those who answered why they stopped, **57.1% named the cost of collecting and integrating the data** — the top reason, far ahead of "learned enough" (14.3%), a life change (10.7%) and discomfort with what they saw (5.4%) | Epstein et al., *Beyond Abandonment to Next Steps*, CHI 2016 — [PMC5428074](https://pmc.ncbi.nlm.nih.gov/articles/PMC5428074) | May 2016 | Effort, not interest, ends manual tracking | The `PRD` P6 tap gate is the single most important requirement in the feature. Protect it over every new field | High (self-report, US MTurk sample, mean age 31.6) |
| After stopping, **17.9% reported "freedom from tracking", 8.9% guilt, 25% no lasting effect, and about 7% still applied what they had learned** | same | 2016 | A lapsed user is not a failed user, and guilt is a real minority outcome | **Never shame a gap in logging.** Describe thin data as thin data | High, small n (56) |
| Food-journaling research names logging effort, time and "negative nudges" as the barriers; a photo-based lightweight journal was tested with 27 people over 4–8 weeks | Cordeiro et al. (food journaling), [PMC4755274](https://pmc.ncbi.nlm.nih.gov/articles/PMC4755274) | 2015 | Lower-friction capture helps in an adjacent domain | Supports the SMS-capture path, by analogy only | Medium-low for finance |
| A study measuring **taps or seconds per expense entry**, or the effect of a widget or notification capture | — | — | — | **Not found.** Any claim that a widget raises logging is a hypothesis, and the widget row in doc 05 Layer 1 stays marked ⚠️ | ❓ |
| Published abandonment rates for manual expense trackers specifically | — | — | — | **Not found** | ❓ |

## R2 — Habit formation, goal gradient, and streaks

| Finding | Source | Date | Supports | Implication | Conf. |
|---|---|---|---|---|---|
| 96 volunteers repeating a daily action in a consistent context: automaticity rose on an asymptotic curve with the **biggest gains from the earliest repetitions**, about half had not reached high automaticity by day 84, and **missing a single opportunity did not materially harm formation** | Lally et al., *Eur. J. Soc. Psychol.*, DOI 10.1002/ejsp.674 | 2010 | Early repetitions matter most; one missed day is not a reset | Make the first week of logging as easy as possible. **A streak that resets to zero after one missed day contradicts this** | High for the quoted findings (the popular "66 days" figure was not confirmed and is not used here) |
| Implementation intentions ("if X, then I will Y") improved goal attainment with **d = .65 across 94 independent tests** | Gollwitzer & Sheeran, *Adv. Exp. Soc. Psych.* 38:69–119 | 2006 | A cue-bound reminder beats a vague one | A reminder should name the cue: "After dinner, add today's spends", not "Don't forget to log" | High (mostly health and academic goals) |
| Cafe-card and song-rating field studies: effort and purchases **accelerate near the reward**, engagement dips after the first reward, then rises toward the next | Kivetz, Urminsky & Zheng, *J. Marketing Research* 43:39–58 | 2006 | Visible progress toward a near goal raises effort | A limit bar is a goal gradient whether or not it is designed as one. Show "₹800 left", not only "92% used" | High (consumer reward programmes, not logging) |
| A car-wash loyalty card with **2 of 10 spaces pre-stamped** beat an 8-space card on completion | Nunes & Drèze, *J. Consumer Research* 32(4):504–512 | 2006 | A real head start helps | The honest version here: an empty month already has the starter categories and last month's trend, so the screen is never truly 0 of N. The exact 34%/19% figures were **not verified** and are not quoted | Medium |
| **Controlled evidence that streaks improve a habit or retention** | — | — | — | **Not found.** The widely-cited Duolingo figures appear only in secondary write-ups with no primary source | Low / ❓ |
| A deposit-loss mHealth study found loss-framed users deposited less rather than performing better | PubMed 34860130 (abstract only) | — | Caution on loss aversion | Do not build loss framing into a budgeting app | Low |

**The conclusion that matters.** The source prompt asked for three simultaneous streaks. The
evidence for streaks is absent, the evidence against harsh resets is good (Lally), and a **GMV-style
"spend more" streak would reward the user for working against their own budget**. Design position:
**one optional logging streak at most, with no reset shaming — and the default is no streak at all**
(owner question D.4-5 in doc 04).

## R3 — What users value at each usage stage

No published study was found on what budgeting-app users value at the empty state, at week three, or
after lapsing ❓. The closest evidence is R1's lapsing data. The table below is therefore **⚠️ a
design hypothesis built on R1 and R2**, not a finding, and it is labelled that way wherever it is used.

| State | What they plausibly value | What plausibly keeps them | What to avoid |
|---|---|---|---|
| **Empty** (no entries) | Proof this will take seconds, not an onboarding tour | One action, finished in under 10 seconds | Six routes on an empty screen (what the home does today); a tour before any value |
| **Starting** (1–20 entries, under a month) | That the numbers already mean something | The count and the next step, because a month hero is meaningless at 3 entries | Showing a ₹ hero and a 6-month trend built on four rows |
| **Running** (a month or more, a limit set) | Speed, and one honest answer to "am I fine?" | Pace and "₹X left", which is the goal gradient of R2 | Adding sections; the tap cost of R1 is still the binding constraint |
| **Lapsed** (nothing for 14+ days) | Not being told off; knowing the figure is thin | A plain statement that the data is incomplete, and a one-tap way back | Guilt copy (R1: 8.9% already feel it), and a low hero presented as a real fall in spending |

### Retention numbers: deliberately not used

Finance-app Day-30 retention was reported as **4.5%** (AppsFlyer via Business of Apps), **6.6% iOS /
3.1% Android** (Braze), and **17.6%** (Airship via eMarketer) — a spread of 3% to 17.6% with different
definitions, and CleverTap separately reports 45–50% of finance installs uninstalled in month one.
Budgeting-specific and India-specific figures were **not found** ❓. None of these is used to justify
any design here; they are recorded only so nobody re-researches them.

## R4 — India's dark-pattern rules (CCPA 2023)

**Source status, stated plainly:** the final *Guidelines for Prevention and Regulation of Dark
Patterns, 2023*, issued by the Central Consumer Protection Authority under section 18 of the Consumer
Protection Act 2019, were notified **30 Nov 2023** (some secondary sources say 1 Dec). A
government-hosted copy of the **final** text was not found; `consumeraffairs.nic.in` serves the
**September 2023 draft**, which lists 10 patterns. The final list of **13** comes from law-firm and
Big-Four summaries, which agree with each other ⚠️. Quote the gazette, not this file, before anything
is published.

| # | Pattern | Could a budgeting / reminder feature touch it? |
|---|---|---|
| 1 | False urgency | **Yes.** A countdown, or "your streak dies tonight" when nothing actually expires |
| 3 | Confirm shaming | **Yes.** "You missed 5 days", "Don't give up on your goals", or a shaming decline button |
| 4 | Forced action | **Yes.** Requiring SMS permission to use Budget at all |
| 6 | Interface interference | **Yes.** A dominant "Allow messages" with a hidden "Not now" |
| 10 | Nagging | **Yes, the likeliest one.** The final definition ties nagging to interruptions for commercial gain **unless the user specifically permitted them**, which is why a reminder the user set, at a time they chose, is the low-risk design |
| 11 | Trick questions | **Yes.** Double negatives in a capture opt-out |
| 2, 5, 7, 8, 9, 12, 13 | Basket sneaking, subscription trap, bait and switch, drip pricing, disguised ads, SaaS billing, rogue malware | Not relevant while the app is free, offline and sells nothing ✅ `THE-PLAN` 9 bans ads, paywalls and analytics |

**Not researched:** whether the guidelines bind a free app that sells nothing. That is a legal
question for the owner ❓.

## R5 — Accessibility for money screens

| Criterion | What it requires | Source | Where it bites here |
|---|---|---|---|
| **2.5.8 Target Size (Minimum)**, AA | At least 24x24 CSS px, with spacing exceptions | [W3C](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum) | Heatmap cells are the smallest targets in Budget |
| **2.5.5 Target Size (Enhanced)**, AAA | 44x44 CSS px | same page | The project's own 44px rule is **stricter than AA** — worth knowing, and worth keeping |
| **1.4.3 Contrast (Minimum)**, AA | 4.5:1 body text, 3:1 large text | [W3C](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum) | Already computed, not eyeballed, for all six theme/mode pairs in `theme.test.ts` |
| **1.4.11 Non-text Contrast**, AA | 3:1 for UI parts and meaningful graphics | [W3C](https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast) | Limit bars, the heatmap's levels, input borders, focus rings |
| **1.3.1 Info and Relationships**, A | Structure must be programmatic; data tables need real headers | [W3C](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships) | "By category" and "Limits" are tables of numbers rendered as rows |
| **4.1.3 Status Messages**, AA | Results, progress and errors announced without moving focus | [W3C](https://www.w3.org/WAI/WCAG22/Understanding/status-messages) | "Removed from your budget", Undo, and the proposed over-limit line |
| **2.3.3 Animation from Interactions**, **AAA** | Honour `prefers-reduced-motion` | [W3C](https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions) | Already honoured; note it is AAA, not AA, so claims must say so |
| Screen-reader reading of "₹1,23,456" and of minus signs | — | — | **No source found** ❓. This needs a TalkBack pass on a phone, not a citation |

## R6 — How other apps lay out a spend summary (convention, not evidence)

Every row below comes from vendor help pages, store listings or blogs. **No live product screen was
opened.**

| App | What the sources describe | Source type |
|---|---|---|
| YNAB | Reports under "Reflect": Spending Breakdown, Spending Trends, Income vs Expense (6 months on mobile), Net Worth with debts red and assets blue; CSV export on some reports | Vendor help |
| Monarch | Reports tab with Spending / Income / Cash Flow; Sankey, treemap, stacked trend bars, ranked breakdown; filters for time, category, merchant, account, tag, amount; **transfers and credit-card payments excluded from cash flow** | Vendor help |
| Money Manager | A calendar of daily totals, a category pie, weekly/monthly/yearly stats, budgets, account filters | Store listing and reviews |
| Walnut / axio | SMS tracking of bank, UPI, card and wallet alerts; weekly and monthly tracking with graphs | Vendor blog + a dated third-party blog |
| Paytm Spend Summary | A monthly summary in 8 fixed categories, month switching, tap a category for its payments | **Vendor marketing blog** |
| PhonePe | No official help page for a personal spend summary was found | ❓ |

**What repeats across all of them** (a convention worth matching, so the screen feels familiar): a
period switcher, a category breakdown, drill-down from a category to its transactions, and a trend
over months. Calc already has all four ✅.

**What Calc deliberately does not copy:** pie, treemap and Sankey. Monarch's exclusion of transfers
and card payments from cash flow is **independent confirmation that `countsAsSpend` is the right
rule**, arrived at separately.

## Hooks shortlist

Only hooks whose honest version is already true in Calc's rules. Each row names the need, the choice,
the evidence, how it could be tested, and how it could go wrong.

| Hook | Honest use here | Evidence | How to test | Watch |
|---|---|---|---|---|
| **Goal gradient** | "₹800 left of ₹15,000" and the pace line, which already exist | R2 Kivetz | Owner's judgement only; there is no telemetry (doc 05 Layer 9) | Never re-draw the limit to make progress look better |
| **Small steps** | "Amount and a note is enough" — literally true, everything else is optional | R1 | Count the taps on the owner's phone | Only true while the sheet stays optional-by-default |
| **Cue-bound reminder** | A reminder the user sets, phrased with the cue ("After dinner, add today's spends") | R2 Gollwitzer, d = .65 | Phone test of delivery first (doc 05 Layer 6) | Becomes CCPA **nagging** the moment it repeats after "not now" |
| **Endowed progress** | The month is never empty: starter categories, last month's trend, bills already known | R2 Nunes | — | The head start must be real, never a relabelled zero |
| **Journey preview** | "What this screen will show once you have a week of entries" in the Starting state | R2, R3 ⚠️ hypothesis | — | Never promise a number the app will not actually compute |
| **Celebration** | **Rejected.** `DESIGN-SYSTEM` 6 bans counting-up numbers and decorative motion; a confetti burst over a month's spending is tonally wrong in a money screen | — | — | — |
| **Peer proof** | **Impossible honestly.** There is no network and no other user, so any count would be invented, which R4 puts under false urgency / bait and switch | — | — | — |
| **Loss framing** | **Rejected.** R2's deposit-loss result plus R1's guilt finding | — | — | — |

## Discarded ideas, and why

| Idea (from the source prompt) | Why it is not used here |
|---|---|
| Coins, gold, vouchers, cashback, redeem paths, a coin-value chart | No currency exists in Calc and inventing one would be a reward economy nobody asked for |
| Scratch cards, confetti, card flips, count-up balances, a "Gold unlocked" moment | `DESIGN-SYSTEM` 6: motion is state, never decoration, and a counting number is a number you cannot read |
| Three simultaneous streaks, including a GMV streak | No evidence streaks work (R2); a spend-more streak is against the user's interest |
| FOMO and live peer counts | Would have to be fabricated (R4) |
| "Total at stake" and back-loaded bonuses | Need a reward pot; there is none |
| Tiers (Rising / Pro / Elite) | Shelved even in the source requirement, and meaningless for one person on one phone |
| A dark-pattern technique used in a shipping flow | Refused. The lab in doc 09 exists so these stay recognisable and out |
| Paytm blues on 50–70% of the screen | Replaced by Calc's own stricter rule: accent under 10%, neutral surfaces |

## Brand restraint, in measurable terms

Measured from `src/lib/theme.ts` and the rules in `DESIGN-SYSTEM.md`, not from a screenshot:

- **Surfaces are neutral or near-neutral.** Aurora dark is a deep navy at very low chroma
  (`#081020` page, `#10192A` card); Aurora light is a cool white (`#FAFCFE` page).
- **Accent is capped at under 10% of a screen** and marks interaction only — the `=` key, the one
  primary button, the current selection, the focus ring. On a Budget screen that is one button.
- **Exactly four colour meanings**, and a colour never carries two: act (accent), good or bad
  (`positive`/`negative`, never alone), overdue or destructive (`alert`), something to fix (`warn` +
  icon + words).
- **Section tints are identity, never state**, and are kept out of the red (345–25) and green
  (110–175) hue ranges so a tint can never read as good or bad. Text on a tint is 12:1 or better.
- **No shadows, gradients, blur, uppercase tracking or nested cards.** Grouping is a 1px hairline.
- Compared with the Paytm home page the source prompt points at, this is **more** restrained, not
  less: one accent rather than a brand-blue field, and no large coloured panels at all.

## Anti-slop rules in force

The `impeccable` skill is installed and is loaded in Phase 9 before the final screens. Its rules
overlap the project's own; where they differ, `DESIGN-SYSTEM.md` wins on colour and shape because it
is the binding project document. The checklist applied to every screen in this folder:

one dominant element per state · no uppercase eyebrow above every section · no identical card grids ·
no nested cards · no gradient text, side stripes, blur or useless shadows · radius 4 / 10 / 20 only ·
contrast 4.5:1 computed, not eyeballed · targets at least 44px · focus, hover and pressed states on
every control · `prefers-reduced-motion` honoured · real copy, Indian number format, every amount
labelled as a sample · headings that survive 390px and 200% font.

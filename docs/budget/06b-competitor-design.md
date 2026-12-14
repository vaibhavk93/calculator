# Competitor and craft research for the redesign

Second research round, done 2026-12-08 for the full redesign. Round 1 (`06-design-research.md`)
covered behaviour, regulation and accessibility; this round is about **what screens look like and how
numbers should be drawn**.

## The honest limitation, first

**No live competitor screen was opened.** App Store pages returned empty image placeholders, Play
Store pages returned a title or a 404, and no screenshot gallery was reachable. Everything in the
competitor table is **store-listing text, vendor help pages, vendor blogs or third-party reviews**.
Typography is unverified for every app, and the home-screen layout is unverified for Walnut/axio, Fi,
CRED, PhonePe, ET Money, INDmoney, Money View, Spendee and Money Manager.

So the competitor material is treated as **convention** — what a user will expect — and never as proof
that a pattern works. The **craft** findings below are different: those are primary sources, and they
are what the redesign actually leans on.

## A. What other apps do (convention, not evidence)

| App | What the sources say | Source type |
|---|---|---|
| **PocketGuard** | The home is a single number, "In My Pocket" — what is spendable today after bills and goals | review |
| **Monarch Money** | A customisable widget dashboard; **Flex** mode replaces per-category limits with one flexible-spending number; reports use Sankey, treemap, trend bars, ranked breakdown; **transfers and card payments are excluded from cash flow** | vendor help |
| **Copilot Money** | Dashboard leads with monthly spending; categories screen is a **ring card you swipe month by month**; draggable timeframe on Cash Flow; dark mode refreshed for "higher contrast and softer borders"; emoji per category | store listing, review |
| **YNAB** | Progress bars per category, **off by default on mobile**; bar colour names an action — grey nothing yet, yellow underfunded, **red "move money now"**, green funded | vendor help |
| **Goodbudget** | The home is the envelope list, each with a bar; green has money, red is over | review |
| **Actual Budget** | Numbers in columns, no bars; a "To Budget" figure that must reach zero | vendor docs |
| **Emma** | Interactive pie charts, cash-flow timeline; **"committed spending"** counts upcoming subscriptions against the budget before they are charged | store listing |
| **Jupiter** (India) | Spends tracking with a **pie/donut** that replaced earlier horizontal lines; tap a slice for that category's transactions | vendor community post |
| **Paytm** (India) | Spend Summary under Balance & History: month total, category breakdown, tap a category for its payments, month switching | vendor marketing blog |
| **Walnut / axio** (India) | Android only; reads transactional bank SMS for many banks; tags, notes, receipt photos | reviews |
| **CRED** (India) | Card statements analysed by category; a 2024 critique calls the animation-heavy flows premium but slow for quick tasks | reviews |
| **Fi Money** (India) | One review calls the home "daunting", with many options at once | review, 2022 |

**Near-universal** (so a user expects it, and Calc already has all four): a month switcher · a
category breakdown · tap a category to see its transactions · a trend over months.

**What separates the good from the mediocre**, as far as the sources allow: one dominant number or
picture (PocketGuard, Monarch Flex, Copilot) against many equal-weight items (Fi's "daunting" home);
and **colour states that name an action** (YNAB's red = move money) rather than decorative colour.

## B. Craft findings — these are primary sources, and they decided the design

| # | Finding | Source | What it changed |
|---|---|---|---|
| C1 | Position on a common scale is judged most accurately, then **length**, then angle, then area | Cleveland & McGill, *Science*, 1984 | Spent-against-limit is a **linear bar**. No ring, no dial, no donut. |
| C2 | The bullet graph was designed to replace gauges, which show little, take space and carry decoration | Stephen Few, *Information Dashboard Design*, 2006 | The home bar carries **spent, a pace mark and the limit on one track** |
| C3 | Pie and donut reading rests on arc length and angle; 51% of readers said they relied on arc length | Skau & Kosara, EuroVis 2016 | Confirms the project's existing ban on pie and treemap |
| C4 | A spending figure **framed as a comparison with the user's own past** cut discretionary spending about 15% in a field experiment, lasting about eight months | *Journal of Financial and Quantitative Analysis*, Oct 2025 | The home screen leads with **"₹9,900 less than the same 18 days of December"**, not a bare total. The single strongest reason for the redesign — and still a hypothesis for this app |
| C5 | Dark surfaces separate by **lightness steps, not shadows**; avoid pure black on large areas | Material 2 and 3 dark-theme guidance | Four fixed surface steps, no shadows — which Calc already did |
| C6 | Swipe actions need a single-pointer alternative | WCAG 2.2 SC 2.5.1 | Every swipe has a visible button |
| C7 | Status messages must be announced without moving focus | WCAG 2.2 SC 4.1.3 | "Saved" and limit crossings are live regions |
| C8 | Heatmap steps should differ in **lightness, not hue**, with a legend and a text label per cell | Visa design system; Roselli, 2018 | One hue, five lightness steps, a legend with real amounts, a label per day, and a list alternative |
| C9 | Tabular figures and right alignment are what let columns of money be scanned | type-foundry and Alberta government guidance | Every amount is Plex Mono, tabular, right-aligned in lists |
| C10 | A ledger is used for **finding** something, so "show earlier" beats infinite scroll | NN/g | Entries group by month with an explicit "show earlier" |
| C11 | An empty state should say what the screen will show, why it is empty, and give one action | NN/g, 2021 | The empty home is one sentence, one button, two quiet routes |
| C12 | Zero is a real value; do not print "—" or "n/a" for it | Basis design system | ₹0 for a category with no spend, "no data" only for genuinely unknown |

## C. The ten borrowable moves, and what was taken

| Move | From | Taken? |
|---|---|---|
| One number as the home | PocketGuard | **Yes**, but the number is paired with a comparison (C4) |
| One flexible total instead of many category limits | Monarch Flex | **Partly** — the overall limit leads; category limits stay for those who want them |
| Colour that names an action | YNAB | **Yes** — "over by ₹100" in words, red never alone |
| Swipe through months on the chart | Copilot | **No** — swipe-only navigation fails C6 without a visible control |
| Draggable timeframe | Copilot | **No** — a month switcher is enough, and dragging is a path gesture |
| Tap a slice to see its transactions | Jupiter, Paytm | **Yes**, but on a ranked row, not a slice |
| Show committed spend before it lands | Emma | **Noted, not built** — Calc knows its bills, so this is a real future option |
| Offer the data export | PhonePe | **Already built** (CSV with a BOM and an injection guard) |
| Icon per category instead of colour | Copilot | **Yes in principle** — names and icons, because eight category hues would collide with "good" and "bad" |
| Softer borders and higher contrast in dark mode | Copilot | **Yes** — hairlines, four surface steps, contrast computed not eyeballed |

## D. What the redesign is, in one paragraph

**Pace, not totals.** The Budget home answers "can I spend?" by putting three things on one linear
track — what you have spent, the pace you need to hold, and the limit — and by leading with a
comparison against the same days of last month rather than a bare figure. Everything that follows is
subordinate to that: the seven-day strip says whether today is unusual, "needs a look" names at most
two categories, and one accent-coloured button says what to do next. No ring, no pie, no dial, no
counting-up number, no celebration.

## E. What this research could not settle

- Whether ₹1.2L or ₹1,20,000 is read faster — **no study found**; the design uses full `en-IN`
  grouping and compacts nothing.
- Whether a ring is genuinely worse than a bar for a single budget figure — the evidence is
  **indirect** (pie and donut studies, plus the length-versus-angle ranking).
- Any eye-tracking or comprehension study of a spending-summary screen — **none found**.
- Minimum cell size for a mobile heatmap — **not found**; the design uses 30px cells with 4px gaps,
  above the WCAG 2.2 AA 24px floor but below the AAA 44px.
- Budgeting-specific retention figures — vendor numbers disagree by a factor of five, so none is used.

# Design System v2

> **Amendment 2026-12-14: the toggle (switch).** 52 × 32 px track inside a 44 px-tall row target, a 22 px thumb, and the state shown by shape as well as colour, with no "On" or "Off" text (owner: it is intuitive): a check mark in the thumb and a full-fill track when on, a smaller muted thumb on an empty track when off. On: `fill` track with a white thumb. Off: transparent track with a 2px `ink-3` border. The label and the switch are one control (`role="switch"`, `aria-checked`). Boards: `F10-9`, `F10-10`, `F10-11`.

> **Amendment 2026-12-13: motion for a toast in a list, and for list reflow.** (1) A toast shown inside a screen (not the bottom snackbar) is on screen **3 seconds** for a non-destructive notice, with a **progress bar on its lower border** that fills left to right over exactly those 3 seconds (3px, accent colour, `linear`). Destructive notices keep the 6-second Undo snackbar. (2) The toast **enters** over 160 ms (fade and slide, ease-out) and, when the time is up, **collapses**: its height, margins and opacity go to 0 over 240 to 300 ms with `ease-out`, and everything below it slides up as the height shrinks. Content below must never jump: animate the wrapper's `max-height` or `grid-template-rows`, and put the margins inside the wrapper so they collapse too. (3) The same collapse is used whenever a row or section is removed from a list (a bill nudge, a dismissed card, a paid bill). (4) `prefers-reduced-motion`: no movement; the toast just disappears after 3 seconds and the bar stays still at its half-way mark in the design boards. (5) A pressed toast action (Undo) stops the timer; releasing it restarts nothing, the notice stays until the action finishes. (6) **Floating buttons and a bottom toast:** when the Undo toast ("Added ₹1,200 · Undo", 6 seconds, with the same countdown bar) rises above the tab bar, the floating Add expense and Limit buttons rise with it by the toast's height plus a 12px gap, and drop back the moment it leaves. They move together with the toast, in the same 240 to 320 ms, using `transform` only (never `top` or `bottom`, which would jump). The toast enters sliding up 16px while fading in and leaves the same way. Reference boards: `F1-4-First-Expense-Saved` and `F2-12-Saved` (both play in a loop). Reference board: canvas `F3-16-Home-Nudge-Moved` (plays in a loop). The app's `SnackBar.tsx` is a bottom bar of 6 seconds without a bar (R1-11, 2026-12-15, matching `UX-GUIDELINES.md`); build item P1-5 adds a `Toast` with a countdown and the reflow.

> **Amendment 2026-12-13: a row or toast inside a list screen never touches the band next to it.** Any slim row placed between a header block and a list (a bill nudge, an Undo toast, a banner) has 12px above and 12px below it, 18px on the sides, and its own 1px `line` border with `var(--r-md)` corners. It never sits flush against a day heading, a section band or the header block. Boards: `F3-15`, `F3-16`, `F7-5f`, `F6-7b`.


> **Amendment 2026-12-13 (owner decision D5): inputs are boxed.** A text box, amount box and picker trigger is a box: 1px `ink-3` border, `var(--r-md)` corners, `surface` fill, 44px or taller. An invalid field's border is `warn`, 2px, with the warning icon and words as before. Wherever this file says an input has an underline (about lines 112, 505 to 507, 557), read the boxed border. The underline stays only for the chosen option of a segmented control. Build item P1-3 in `docs/budget/26-build-plan.md`. Option board: canvas `V3-Input-Variants`.

**Status:** v2.0 — replaces the colour and type sections of `UX-GUIDELINES.md`
**Why there's a v2:** v1 was generic. This document says exactly why, and what
replaced it.

---

## 1. What Was Wrong With v1

An honest post-mortem, because the same mistakes recur if they aren't named.

| # | The tell | What I did | Why it reads as machine-made |
|---|---|---|---|
| 1 | **Uppercase tracked eyebrows** | `TAPE · HDFC CARD`, `PINNED`, `THIS MONTH`, `ALL CATEGORIES` — a tiny all-caps letter-spaced label above *every* section | This is the single most saturated AI layout reflex. One deliberate kicker is a voice. An eyebrow on every section is grammar, applied without thought. |
| 2 | **Identical card grids** | Saved was card, card, card — same radius, same border, same padding, same internal structure | Repetition without hierarchy. Nothing earns attention because everything looks equally important. |
| 3 | **Cards as the default answer** | Every grouping became a bordered rounded box. The EMI screen had a card *inside* a card. | Nested cards are always wrong. A card is a strong affordance spent on nothing. |
| 4 | **Category-reflex colour** | Teal on white | If you can guess the palette from the category alone, it's the first reflex. "Calculator app" → teal/blue Material is exactly that guess. |
| 5 | **Radius and spacing soup** | 11, 12, 13, 14, 15, 16, 17, 18, 19px radii; near-identical padding everywhere | No rhythm. Real systems have few, deliberate values. |
| 6 | **One font, one weight, no contrast** | Inter at 400/500/600 throughout, numbers and words treated identically | The numbers are the entire content of a calculator. They were styled like labels. |

**The fix is not to be weird.** For product UI, familiarity is a feature and the
failure mode is strangeness without purpose. The fix is **craft and restraint**:
fewer decisions, each one actually made.

---

## 2. The Scene

Before colour, one concrete sentence about who uses this and where:

> *A senior PM in Bengaluru, phone in one hand at 11pm at his desk working out
> whether to prepay a home loan — and again at 7:40am in bed, checking what's
> due this week. Low ambient light both times. One thumb. Real money at stake.
> He wants calm precision, not encouragement.*

**That sentence forces dark.** Not "dark because tools look cool dark" — dark
because both real usage moments are in low light, held close to the face.
Light theme exists and is complete, but dark is the default.

### Category-reflex check

| Altitude | The obvious answer | Ours |
|---|---|---|
| **First-order** — guessable from "calculator app"? | White, Material, teal or blue | ❌ Rejected — that was v1 |
| **Second-order** — guessable from "calculator, but not Material-light"? | Terminal green on black, or neo-brutalism | ❌ Also rejected |

Our accent is a **citron-olive at hue 113°**. Terminal green sits around 145°
at full chroma. These are not the same colour and do not read the same: 113°
reads as brass, patina, an instrument's active indicator. The surface is a
true neutral at **chroma exactly 0** — no hidden warm or cool tint.

---

## 3. Colour

**Strategy: Restrained** — the product default. Neutral surfaces, **one accent,
used on under 10% of any screen.**

**Amendment, 2026-12-09 — the accent field (Budget home only).** One screen may spend the accent as a
*field*: a single full-bleed block at the top of Budget's home, carrying the one figure that answers
"can I spend?", at up to a fifth of the screen. The field is a **deeper tone** of the accent
(`--accent-field`), never the accent itself, so the accent stays the only colour meaning "you can act on
this" — the brightest thing inside the field is still a control. One field per screen, and nowhere but
Budget home. Every other screen holds at under 10%. `--accent-field` is owed a value per theme in
`src/lib/theme.ts`. All six are now chosen and measured: Aurora `#10596A` dark / `#056190` light, Graphite
`#515908` / `#434602`, Marigold `#804407` / `#6E3702`. White on each clears 6.7:1 and the quiet label on it
clears 5.2:1; the three dark values sit at 2.4–2.6:1 against their page, deliberately matched to each other so
the themes feel like one app. A field is a surface, not a control, so 3:1 does not bind it. Why: the restrained strategy produced
a correct screen that felt like a spreadsheet. See `docs/budget/13-direction-reset.md`.

Authored in OKLCH; hex is the compiled output. Every value lives in `src/lib/theme.ts`; the tables here are a guide.

### Three colour themes (2026-11-26)

The accent picker (Citron, Sky, Violet, Amber) became three **colour themes**, each in dark and light, chosen in
Settings > Appearance with a small live preview of each. Dark / Light / Follow phone stays beside them.
**Colours only:** fonts, radii (4 / 10 / 20) and layout are the same in every theme; per-theme fonts or radii are a
later, separate decision (`docs/design/themes.md`).

| Theme | Dark | Light | Accent (fill / as text) |
|---|---|---|---|
| **Graphite** | true-neutral greys, ground `#0A0A0A` | white `#FFFFFF` | citron `#D4DB40` / olive `#585B02` in light |
| **Marigold** | kohl-brown `#120D09`, cream text | cream `#FEFAF1` | marigold `#FFAD51` / brown `#844203` in light |
| **Aurora** (default) | deep navy `#081020` | cool white `#FAFCFE` | ice-cyan `#59E4F3`; deep-sea blue `#056190` fill with white ink in light |

- **A fresh install opens in Aurora.** Someone who had picked an accent keeps the look it maps to: Citron and Violet
  become Graphite, Amber becomes Marigold, Sky becomes Aurora (`sanitizeSettings`, so old backups restore the same way).
  They see a one-time note at launch saying so (`settings.themeNote`, cleared once it has been on screen).
- **Token names did not change meaning** when the themes canvas was brought in. The canvas's `themes.css` uses other
  names; they are mapped onto the app's:

| App token | Means | Canvas name |
|---|---|---|
| `accent` | Accent as **text or an icon** (4.5:1 on every ground) | `--accent-text` |
| `accent-fill` | Accent as a **fill**: `=`, the primary button, a switched-on toggle | `--accent` |
| `accent-ink` | Text or an icon **on** the fill | `--accent-ink` |
| `accent-dim` | A quiet accent border: a selected chip, a paid mark (3:1) | (none; app's own) |
| `key-digit-pressed` / `key-op-pressed` | A pressed key / a pressed row or link (the raised step) | `--pressed` / `--raised` |
| `alert` | Destructive actions (Clear key, Delete) and "overdue, act now". The same red as `negative` | (none; app's own) |
| `warn` | **Errors**, always with the warning icon and words (below) | `--warn`, darker in light |

### Errors: warn, an icon and words

> **An error is not a money fact.** Errors use `warn` + a warning icon + plain words. `negative` is only for money
> that is bad for you (over the limit, a penalty, a loss). The required `*` is the one exception: it is always `negative` (red), the owner's rule of 2026-12-09; the word "required" is still available to a screen reader, so colour is not the only signal.

Decided 2026-11-26 from the design QA (`docs/design/QA-2026-11-26.md`, section 1), which found errors split three ways
(`negative`, `warn`, `alert`). One CSS rule (`global.css`, "Errors") gives every error line the same look: `.ffield__error`
(every form and sheet), `.tool__error` (a calculator), `.tape__error` (lists, To-do), `.note[data-tone=error]` and
`.display__note[data-tone=error]` (the calculator's own line, Backup). The icon is a CSS mask, so it takes the text colour,
scales with the text and is skipped by screen readers. An invalid field's underline is `warn` too.

In light mode `warn` is a dark brown (`#6B4200`; `#5E4A00` in Marigold, whose accent is brown), not the canvas's mid
amber: a mid amber and a mid red sit at the same lightness on white (1.01:1), so without hue an error and a bad amount
looked the same. `warn` against `negative` is now 1.5:1 or more in every theme and mode, asserted in `theme.test.ts`.

### Light mode is not a recolour

Inverting hex values produces a bad light theme. Two things change structurally:

| Element | Dark | Light | Why |
|---|---|---|---|
| **Digit keys** | `key-digit` (the `raised` step) — lighter than the ground | `key-digit` — *darker* than the ground | In both modes the digits sit forward of the surface. Elevation reverses direction (asserted per theme). |
| **Operator keys** | `surface` — recedes | **No fill at all**, `ink-2` text | On a light ground, any fill would push operators forward. Removing it is what makes them recede. |
| **`=` key** | `accent-fill` | `accent-fill` | Graphite and Marigold keep (nearly) the same bright fill in both modes. Aurora's fill goes from ice-cyan to deep-sea blue with white ink: the only theme whose fill is itself 3:1 on a light ground |
| **Accent for text/icons** | the bright accent | a dark one (olive, brown, deep-sea blue) | A bright accent fails contrast as text on a light ground. Fills keep the bright value; text uses the dark one (`accent`). |
| **Undo bar** | `raised` | `raised` | Needs separation from the ground in both directions |

**The principle:** elevation is a *relationship*, not a colour. Something
"raised" moves away from the ground — lighter on dark, darker on light. Shadows
are used in neither theme.

### Verified contrast

Every pair computed, not eyeballed, for **all six theme x mode combinations**, in `src/lib/theme.test.ts`. It fails below
4.5:1 for text and 3:1 for a UI part; when a pair fails, the palette is fixed, never the test.

| Pair | Needs |
|---|---|
| `ink`, `ink-2`, `ink-3` on `bg`, `surface`, `raised`, `sheet` and on every section tint | 4.5 |
| `accent` (as text) on every ground and every tint | 4.5 |
| `accent-ink` on `accent-fill` (`=`, the primary button) | 4.5 |
| `positive`, `negative`, `warn`, `alert` on every ground; `warn` and `alert` on every tint (errors sit in input cards) | 4.5 |
| Key labels on keys, pressed or not; `ink-3` and `negative` on a pressed row | 4.5 |
| A control's border (`ink-3`) and `accent-dim` on every ground and tint | 3 |
| `positive` vs `negative`, and `warn` vs `negative`, against each other (told apart without hue) | 1.4 |

Bringing the canvas palettes in, the test caught four pairs and the palette was nudged: dark `negative` on the cyan tint
(4.39 to 4.46, now 4.65 or more) and `accent-dim` on a dark tint (2.99, now 3.25 or more).

### The rule that keeps it clean

> **Accent means "you can act on this." It never means "this is good."**

In a finance app, green naturally reads as *gains* — which would collide with
an accent that is also greenish. So the accent is reserved strictly for
**interaction**: the `=` key, the current selection, focus rings.

### Colour that means good or bad

**Changed 2026-11-02, by the owner's decision.** This section replaces an
earlier rule that banned good/bad colour outright and carried meaning through
sign and weight alone. The owner found results hard to read at a glance and
asked for red and green. The rule is changed here rather than worked around.

> **`positive` and `negative` mean "this is good / bad for you." They are the
> only colours allowed to carry that meaning, and they are never the only
> signal.**

Each theme sets its own `positive` and `negative` (for example Graphite: `#5DC47E` / `#EA6660` dark, `#0C4D26` /
`#C52C2A` light). Both clear 4.5:1 on every ground in all six combinations, asserted in `theme.test.ts`. The light green is *much* darker than it first looks on
purpose: a mid green and a mid red land at nearly the same lightness on white,
so hue would have been the only thing separating them. The test that caught
this asserts the pair are at least 1.4:1 against **each other**, which is what
makes them survive greyscale and red-green colour blindness.

Three constraints keep this from becoming decoration:

1. **Only where good and bad are unambiguous.** Money you save, a penalty you
   owe, the cheaper of two options. A number that is merely large, or merely a
   fact ("Total interest"), has **no tone**. A tie has no tone either.
2. **Never colour alone.** Roughly 1 in 12 men cannot separate red from green.
   Every toned value also carries the meaning in words for a screen reader, and
   signed amounts keep their `+` or `−`. Remove the colour and the result must
   still be fully readable.
3. **`negative` and `alert` share a hue on purpose.** `alert` means "overdue, act
   now" or a destructive action; `negative` means "this number is against you". They
   never appear on the same row. **Errors are neither:** they use `warn`, an icon and
   words (see "Errors" above).

Everything that is *not* good or bad still earns its emphasis through
typography and position, exactly as before.

### Section colours (which part is this)

**Added 2026-11-02, by the owner's request**: lists looked the same, so two
sections were hard to tell apart. Research on grouped lists (Apple's "inset
grouped" style, used by Notes and Reminders) points the same way: one
continuous background wrapped around each section, from its heading down
through its rows.

The app now has **four colour meanings, and a colour never carries two**:

| Meaning | Colour | Where |
|---|---|---|
| You can act on this | `accent` | `=`, selected chips, focus, pinned pin |
| Good or bad for you | `positive`, `negative` | A result value, with a sign or a word |
| Overdue, act now; destructive | `alert` | The Overdue heading, Delete, the Clear key |
| Something to fix | `warn` + icon + words | A field error, a calculator's "Can't divide by zero" |
| **Which section this is** | **`--tint-1` to `--tint-8`** | An input card, headings, the small dot on a row |

A tint is **identity, never state**. It never means good, bad, tappable or
selected.

**Where a tint may appear:** the small dot on a Tools home row (a group, a
recently used tool, a search result); a group page's header title; a
calculator's *input* card and its heading; the Notes and Due section cards.
Tools home no longer uses tinted tiles: its eight groups are one hairline list.

**Where it may not:** the **Result card**, the sticky answer bar, any button,
or behind or beside a number that carries `positive` or `negative`. The Result
stays a plain `surface` card so a number's colour keeps its meaning. Overdue is
a plain card with an `alert` heading, not a tint.

| # | Used for | Dark | Light |
|---|---|---|---|
| 1 | Math and numbers (indigo) | `#201933` | `#E7E1F9` |
| 2 | Money and shopping (cyan) | `#192F33` | `#E1F5F9` |
| 3 | Units and travel (amber); Notes: calculations | `#322B1B` | `#F9F2E2` |
| 4 | Dates and health (plum); Notes: pinned | `#321B2B` | `#F9E2F2` |
| 5 | Loans and EMI (blue); Notes: lists; Due: this week | `#182435` | `#E0EBFA` |
| 6 | Savings and investing (violet) | `#2C1A32` | `#F3E1F9` |
| 7 | Tax and salary (slate) | `#23262A` | `#E5ECF5` |
| 8 | Business metrics (sand); Due: later | `#2B2722` | `#F6EFE5` |

(Exact values live in `src/lib/theme.ts`, one set per colour theme and mode; this table shows the original order and hues.)

Constraints, all asserted in `theme.test.ts`:

1. **Hues stay out of red (345 to 25) and green (110 to 175)**, and in Graphite out of citron (55 to 80). A tint can never
   be mistaken for bad or good. Tax and Business are near-neutral on purpose.
2. **Text passes.** `ink` on a tint is 12:1 or better; a heading in `tintInk` on its own tint is 6.4:1 or better (4.5 needed).
3. **Never colour alone.** Every section has a title and a count, so the colour only helps; remove it and the structure stays.
4. **One level of card.** A section card holds rows, not cards. Result and schedule rows are plain rows, never nested cards.

### Three tiers on a screen

**Added 2026-11-04**, after the owner named Budget, Notes, Due and Tools as "bulky" and "a lot of list,
a lot of card" next to a calculator that already reads clearly. The calculator earns that clarity from a
hierarchy it never breaks: the number is huge and bare, the expression is quiet, the keys are uniform.
The rest of the app had flattened that hierarchy — stacking 5 to 7 tinted cards of equal visual weight,
so nothing on the page told the eye where to look first.

A screen's content is one of three tiers. Decide the tier before deciding the container:

| Tier | What it is | How it looks |
|---|---|---|
| **1 — The answer** | The one number or fact the screen exists to show (Budget's "Spent this month", a calculator's result) | Large, Plex Mono, **no card, no tint, no border** |
| **2 — Content** | Entries, rows, results that belong to this screen right now (a list of expenses, "Needs attention") | Hairline-separated rows (`.group` / `.row`, or a content-specific row class). **No tint** |
| **3 — Actions and navigation** | Links to somewhere else, or quiet post-result actions (Copy, Share, "see all") | Quiet: icon with a word, or a single collapsed `.navrow` list. Never the same weight as tier 1 |

**This refines, it does not replace, "Where a tint may appear" above.** A tint still marks a calculator's
input card, which is a single destination you chose to open, so one tinted card for it is correct. What
changes is a **root tab's home screen** (Budget, Tools, and Notes and Due, see `docs/THE-PLAN.md`): several
*navigation links to other screens*, stacked as separate tinted cards or tiles, read as equally important
destinations when they are not. Collapse them into one tier-3 list instead. Tools home does this: the eight
groups are `.group` + `.navrow` rows (small tint `.dot`, name, count in mono, chevron), the same pattern as
Budget's "More in Budget". A group page keeps its tinted header title and its dot, nothing more.

**Worked example — Budget home**, the reference screen this was first applied to:

```
BEFORE: 7 stacked tinted cards, equal weight      AFTER: three tiers, one screen
┌─────────────────────────┐                       Spent this month
│ Summary (tint 3)        │                       ₹42,310                    <- tier 1, bare
└─────────────────────────┘                       [ Add expense ]
┌─────────────────────────┐
│ Needs attention (tint 4)│                        Needs attention
└─────────────────────────┘                        Food  Over by ₹500        <- tier 2, hairline
┌─────────────────────────┐                        Recent
│ Spending summary (t 5)  │                        ₹500  Food · 2 Nov        <- tier 2, hairline
└─────────────────────────┘
┌─────────────────────────┐                        More in Budget
│ Recent (tint 4)         │                        Spending summary      >   <- tier 3, one
└─────────────────────────┘                        Bills and subscriptions > list, quiet
┌─────────────────────────┐                        Add from bank messages >
│ Bills (tint 7)          │                        Categories and cards  >
└─────────────────────────┘
┌─────────────────────────┐
│ Add from messages (t 7) │
└─────────────────────────┘
┌─────────────────────────┐
│ Categories, cards (t 7) │
└─────────────────────────┘
```

Four separate navigation cards (Spending summary, Bills, Add from bank messages, Categories and cards)
became one `.group` of `.navrow.tap-row` rows — the exact pattern `ManageScreen.tsx` already used for its
own sub-navigation, reused rather than invented. "Needs attention" and "Recent" kept their row-level
content (`.budget__row`, `.budget__entry`) but lost their tinted wrapper; a `.group > .budget__row:last-child`
rule closes the list with a hairline the same way `.group > .row:last-child` always has.

---

## 4. Typography

**IBM Plex Sans + IBM Plex Mono.** One superfamily, two registers. The contrast
axis is proportional vs monospace — a real axis, not two similar sans-serifs
competing. Plex was drawn for technical contexts, which is what this is.

### The rule

> **Mono for numbers you *read*. Sans for numbers you *press*, and for all words.**

| Context | Family | Why |
|---|---|---|
| The result display | **Plex Mono** | Digits don't shift width as the number changes |
| Amounts in ledgers and tables | **Plex Mono** | Columns align — the whole point of tabular figures |
| Keypad digits | **Plex Sans** | They're controls, not data. Sans reads as a key cap. |
| Labels, titles, body, buttons | **Plex Sans** | — |

A fixed rem scale, ratio ~1.2. Not `clamp()` — fluid type doesn't serve product
UI at consistent phone DPI.

**One exception, the tab labels** (2026-11-26): `min(0.6875rem, (20cqw - 2px) / 4.5)`. They follow the system font
size until their tab is full, then stop growing, because a tab is a fifth of the bar and cannot get wider. At 200% the
plain rem size cut "Calculate" to "Calcu…" on every phone width. The tab's name is also its accessible name.

| Step | Size / weight | Use |
|---|---|---|
| `display` | 44–52 / 300, mono | The live result |
| `amount` | 17–20 / 500, mono | Ledger amounts, EMI figures |
| `expression` | 15 / 400, mono, `ink-3` | The expression above the result |
| `title` | 19 / 600, sans | Screen titles |
| `section` | 16 / 600, sans, `ink` | Section headings inside a screen (2026-12-09) |
| `body` | 15 / 400, sans | Rows, content |
| `label` | 13 / 400, sans, `ink-2` | Field labels, meta — **sentence case, normal tracking** |

**Banned outright:** `text-transform: uppercase` combined with positive
`letter-spacing` on small text. That is the v1 eyebrow. A section that needs no name gets none,
because position usually says what it is.

**Amendment, 2026-12-09 — a section heading is a heading.** This used to read "if a section needs naming, it
gets a sentence-case line in `ink-2` at 13px". That produced headings **smaller and quieter than the rows
underneath them**, so the only thing carrying the heading was its weight, and sections stopped reading as
sections (owner, on the Budget boards). A named section now takes the `section` step — **16 / 600 in `ink`**,
with about 17px of space above it — so it wins on size, weight and contrast, not on weight alone.

**Group with space, not with rules** (2026-12-09, owner, replacing the conditional-hairline rule above). A list
has **no rules between its rows at all**. Rows take 13px of vertical padding, a section heading takes 28px above
it, and the boundary is carried by rhythm — a 15px name over a 12px `ink-3` line, with any amount in a
right-aligned column. The only hairline left on a screen is above the tab bar, which is a real edge between the
app and the system.

Three approaches were built and compared on canvas board **U9** (space only / one container per group / a rule
between sections). Space won because **whitespace does not accumulate**: twenty rows is twenty rows of air, where
containers become one tall enclosure and section rules creep back toward where we started. On the settled home
this took **nine lines to one**, across 85 boards.

The condition: this works only while a row has two lines of content. **If the copy ever becomes single-line, the
rule comes back** — the rhythm is what is doing the separating.

On the colour: `--line` is already the quietest value the contrast rules allow — **1.56:1** on the dark ground,
**1.33:1** on the light. It cannot be made subtler without becoming invisible in light. When a screen feels
over-ruled the answer is **fewer lines, not fainter ones**.

---

## 5. Layout

### Hairlines, not boxes

The primary grouping device is a **1px rule in `line`**, not a bordered card.

| Surface | v1 (wrong) | v2 |
|---|---|---|
| Saved | Identical rounded cards in a stack | **A ledger** — full-bleed rows, hairline rules, amounts right-aligned in mono. It's a financial record; it should look like one. |
| Reminders | Identical rounded cards | **An agenda** — date in a left gutter, hairline rules, content right |
| Tools | 3×2 identical tiles + identical rows | A short favourites row, then a **dense ruled list** |
| Keypad | Keys inside a white card with a shadow | Keys directly on the ground. No container. |

Cards survive in exactly one place: the **EMI result**, where one figure genuinely
is the subject of the screen and deserves a distinct plane. **Nested cards never.**

**Amendment, 2026-12-09 — stat tiles.** A second place: a row of **stat tiles**, three across, one figure
each, hairline border, radius 10. Three unrelated numbers side by side cannot be grouped by a horizontal
rule, which is the one job hairlines cannot do. A tile holds a label and a number and nothing else — no
bar, no rows, no chevron, no second tile. **Nested cards never**, still.

**Amendment, 2026-12-09 (second) — a tile may carry a control, and when a tile grid beats rows.** A tile may hold a
label, a sub-line of four words or fewer, and **one** of: a number, or a control. Never a bar, a chevron, a second
control or a nested tile. Chosen by the owner over the row list it replaced on Budget's first-run screen.

Use a tile grid instead of rows only when **all** of these hold:

- the items are **parallel and unordered** — a sequence is a numbered list, never a grid;
- there are **exactly four (2×2) or two**. Three is either a cramped three-across or an orphan, and at 390px a
  third-width tile wraps a four-word label onto three lines;
- **no item carries an amount.** Amounts live in rows so the figures align in a column — that is the whole point of
  tabular figures, and a grid destroys it;
- each label fits on one line at the default size.

Otherwise: rows and hairlines, as above. Checked at 390px; **not yet checked at 200% font**, where a half-width tile
is the first thing that will break — which is why the row version of a converted screen is kept rather than deleted.


### Few, deliberate values

| Property | Allowed values |
|---|---|
| Radius | **4** (chips, small marks) · **10** (keys) · **20** (sheets). Nothing else. |
| Spacing | 4 · 8 · 12 · 16 · 24 · 32 · 48 |
| Border | 1px, `line`. Never 2px+ as a coloured accent. |
| Elevation | Surface lightness only. **No shadows in dark mode.** |

### Landscape

Applies when `orientation: landscape` and height ≤ 520px: a phone on its side (about 360px
tall). Keyed on height, so a desktop window or tablet keeps the tall single column.

| Element | Portrait | Landscape |
|---|---|---|
| Navigation | Bottom tab bar | Left rail, `max(72px, 3.4rem)` wide so labels survive 200% font |
| Calculator | One column | Two panes: display + utilities, and the keypad full height on the right |
| Panels (scientific, memory) | Above the keypad | Under the utilities. Buttons 44px tall; memory is 3 × 2 |
| History | Bottom sheet, 78% high | Full-height side panel from the right, ≤ 440px wide |
| Undo bar | Above the tab bar | Under the history panel |
| Settings | Full width | Centred column, ≤ 640px |

Insets: the rail and panels respect `safe-area-inset-left/right` for notches.
Verified at 800×360 and 640×360, dark and light, at 200% font, and by rotating live.

### Rhythm

Density varies deliberately: the display area is generous and quiet, the
keypad is tight and active, ledger rows are medium. Uniform padding everywhere
is what made v1 feel flat.

---

## 6. Motion

150–250ms. **State only, never decoration.**

| Interaction | Treatment |
|---|---|
| Key press | Background steps `raised` → `line`, 90ms, ease-out |
| Result change | Opacity crossfade, 140ms. No counting-up animation — a number that animates is a number you can't read yet. |
| Screen push | Slide 16px + fade, 220ms, ease-out-quart |
| Sheet | Translate up, 240ms |
| Row delete | Height collapse + fade, 200ms |

Every one has a `prefers-reduced-motion` alternative — crossfade or instant.
Reveals enhance an already-visible default; content is never gated behind a
transition that might not fire.

---

## 7. Component States

Every interactive element ships all seven: default, hover, **focus-visible**,
active, disabled, loading, error. Half-built components are a product ban.

- Focus ring: 2px `accent`, 2px offset. Visible on keyboard, not on touch.
- Disabled: `ink-3` text, no background change, no opacity trick.
- Loading: skeleton rows in `surface`. **Never a spinner** — and never anything
  at all for pure arithmetic, which is instant.

---

## 8. Review Checklist

A screen ships only if every line passes:

- [ ] No uppercase + letter-spaced small text anywhere
- [ ] No two adjacent elements with the same card treatment doing different jobs
- [ ] No nested cards — a stat tile holds a label and a number, nothing else (section 5)
- [ ] Radius is 4, 10 or 20 — nothing else
- [ ] Accent covers under 10% of the screen and marks only interaction — unless this is Budget home's one accent field (section 3)
- [ ] Every number the user reads is Plex Mono, tabular
- [ ] Contrast verified by computation, not by eye
- [ ] Exactly one primary action
- [ ] Works at 360dp, in both themes, at 200% font size
- [ ] All primary actions in the bottom 60%
- [ ] Could a user fluent in Linear/Raycast/Stripe sit down and trust this?


---

## 9. Controls: hierarchy and borders

*Added 2026-11-02 after the owner used the app on a phone. Operators looked inert next to filled digits.*

Three treatments say three different things. Never mix them.

| Role | Treatment | Examples |
|---|---|---|
| A value you enter | Filled `key-digit` ground, no border | 0 to 9, 00, . |
| Something that acts on values | No fill, **1px `ink-3` border**, `ink-2` text | + − × ÷, ( ), %, C, Paste, Copy, Undo, chips, steppers |
| The one primary action | `accent-fill` ground, `accent-ink` text | =, Done, Add |
| Destructive | `alert` text | C, Delete |
| A quiet text action in a bar | `accent` text, no border | Save, Update, To list, Remind me on a list |

**Border colour.** A control's border and an input's underline use `ink-3`: measured 5.2:1 on the dark ground and 6.6:1 on
light. `line` is only 1.3:1, which is right for a separator and too faint for a control (WCAG non-text contrast asks for 3:1).
`line` is for separators only. A disabled control keeps `line` for its border and `ink-3` for its text. An input's underline
turns `accent` on focus.

**Pressed state.** Every pressable thing visibly responds: keys darken to `key-digit-pressed` and scale to 0.96 over 90ms;
rows darken to `key-digit-pressed`. State is never carried by colour alone: add a tick, a weight change or words.

**Size.** At least 44px in one direction. A function key may be 36px high if it is at least 62px wide.

## 10. Rows and lists

| Kind | Layout |
|---|---|
| Drill-down row (Tools home) | 56px. Name left. A small count (`ink-3`, mono) and a chevron right. Hairline below. No description at this level |
| Detail row (inside a group) | Title, and at most one dim line of 7 words or fewer |
| Ledger row (Notes, Due) | Title, one summary line, then tags and due state on one dim line. Amount right, mono |
| Search | One compact field, 8px under the status bar. While it has text, show a flat list with the group name dimmed on the right |
| Checkbox line | A 48px hit area around a 22px box (`accent-color`). A done line dims to `ink-3`. No strikethrough, so the amount stays readable |
| Progress header | Left: "N of M done · ₹X left" in `ink-2`. Right: the collected amount, large, mono. Under it: "collected of ₹Y" |
| Empty state | A title, one sentence, one button (UX 5.4) |

Grouping stays by hairline, not by box (section 5). No nested cards.

## 11. Forms (the calculator screens)

| Rule | Detail |
|---|---|
| Label | Above the field, `ink-2`, 0.8125rem, 5 words or fewer, sentence case |
| Value | Plex Mono. 16px side gutters, 16px between fields |
| Unit | Beside the value in `ink-3`: ₹ before, % and years after |
| Amounts | Digits group as you type using the Indian or international setting. Rupee fields show the amount in words under the field ("50 lakh"). The stored value stays plain digits |
| Hint | Shown only while the field is focused or when it caused an error. 12 words or fewer. Only if it prevents a wrong number |
| Choices | 2 or 3 short options: a segmented control with an underline on the chosen one. 4 or more: the phone's own dropdown |
| Rare fields | Under a closed "More options" line. At most 5 fields show by default. The line opens by itself if a hidden field differs from its default, and stays open once opened |
| The answer | A sticky bar under the header always shows the main result while you edit. The full list sits below the form |
| Defaults | Realistic, and they give a real result. A hidden example value says it is an example |
| Dates | The phone's native date input |

## 12. Chips, steppers, checkboxes and sheets

| Component | Spec |
|---|---|
| Chip | 44px high, 1px `ink-3` border, radius `r-md`, 0.875rem. Selected: `accent` text, `accent-dim` border, `aria-pressed`. Result chips appear after "=" only |
| Stepper | "−  value  +" in one bordered group. 48px buttons, mono value, a button is disabled at its limit |
| Bottom sheet | Grab handle, title left, the primary action right ("Done", "Add"). Content scrolls. One sheet at a time. Closes on scrim tap, Escape or the back button |
| Sticky answer bar | Label left (it wraps), value right (mono, never wraps), an optional quiet text action at the far right |
| Money value | Never breaks across lines. The label wraps instead |

## 13. Review checklist: additions

- [ ] Operators and utilities are bordered with `ink-3`, digits filled, one accent action
- [ ] Every control's border and every input underline is `ink-3`, never `line`
- [ ] Every pressable has a visible pressed state
- [ ] No money value wraps
- [ ] Hints show on focus only, and are 12 words or fewer
- [ ] No more than 5 fields show by default
- [ ] A screen with a "back" registers `useBackHandler`
- [ ] Checked at 360px, in both themes, and at 200% font size

---

## 14. Page anatomy: header, information, edit, result, keep and share

*Added 2026-11-02 after a full audit of every page. Six hand-built headers had drifted apart (icon sizes, the label on
Delete, a different style for the main action), and results, edits and sharing were mixed together. Every full screen now
has the same parts in the same order. Code: `ScreenHeader`, `KeepAndShare`, and the sections in `ToolScreen`.
Revised later the same day (0.5.0): Keep and share is now an icon row with no heading, and the floating answer is a bottom button.*

```
 +----------------------------------------------+
 |  <  Title (wraps, never cut off)   [icon] Save|   1. PAGE HEADER
 +----------------------------------------------+
 |  What you are working out                    |
 |  +----------------------------------------+  |   2. EDIT       tinted card
 |  |  Loan amount        Rate        Term   |  |
 |  +----------------------------------------+  |
 |  Result                                      |
 |  +----------------------------------------+  |   3. RESULT     plain card, never tinted
 |  |  Monthly EMI                 ₹43,391   |  |
 |  |  note, chart, table, how it works      |  |
 |  +----------------------------------------+  |
 |  [Copy] [Share] [List] [Remind]   Copied.    |   4. KEEP AND SHARE   one slim icon row, no heading
 +----------------------------------------------+
 |  [ Monthly EMI  ₹43,391 ]                    |   floating answer: bordered button, bottom edge
 +----------------------------------------------+
   The answer button shows only while the Result is scrolled out of sight. Tap it to scroll to the Result.
```

### 14.1 Page header

One component, `ScreenHeader`, for every full screen. A test fails if any other file draws `screen__bar`.

| Part | Rule |
|---|---|
| **Back** | First, always, a 44px icon button labelled "Back". It also answers the Android back button (`useBackHandler`) |
| **Title** | One `h1`, 1rem, weight 500. It **wraps** at a large font and is never truncated. Only a list's name is an editable title |
| **Icon actions** | Quiet icon buttons, at most two, after the title. Delete is a trash icon labelled "Delete <name>" (never plain "Delete") |
| **Primary action** | At most **one**, the rightmost: accent text, no border. "Save", "Update" (after saving), "Empty Trash". Disabled while there is nothing to save |
| **Nothing else** | No subtitle, no description, no help icon, no second text action. Information lives in the page, not the bar |
| **Section colour** | A group page tints its title. A calculator's header stays neutral |
| **Height** | At least 52px; it grows with a wrapped title |

### 14.2 Information on the page

Every piece of explanation has one home, in order of how much room it takes:

| Kind | Where | Rule |
|---|---|---|
| **Hint** | Under its field, **only while the field has focus** (or has the error) | 12 words or fewer. Only if it prevents a wrong number |
| **Error** | Under the form, `.tool__error`: `warn` + the warning icon + words (section 3, never `alert` or `negative`), `role="status"` | Says what to do. Never "Invalid input". The Result is hidden while there is an error |
| **Note** | The last line of the Result card | At most 2 sentences. Keeps every disclaimer ("Estimate for FY2026-27. Verify with a CA", "as of <date>", "example rate") |
| **How this is worked out** | A disclosure at the foot of the Result | Keeps a visible arrow. Amounts are grouped (₹50,00,000) so they read |
| **Section heading** | Above each card | Says what the card is: "What you are working out", "Result", "Keep and share" |

There is no page-level intro text. The title and the blurb in the list already said what this is.

### 14.3 Edit section

| Rule | Detail |
|---|---|
| A **tinted card** under the heading "What you are working out" | The section colour of its group. It is the only tinted part of a calculator |
| Field | Label above (5 words or fewer), value in mono, unit beside it, digits grouped as typed, "50 lakh" beneath rupee fields |
| Order | The 3 to 5 fields that decide the answer, then "More options" for the rest |
| Choices | 2 to 3 short options as a segmented control (it **wraps** at a large font); more as the phone's own dropdown |
| Controls | At least 44px high. A switch has a 56 by 44 tap area around its track |

### 14.4 Result section

| Rule | Detail |
|---|---|
| A **plain `surface` card**, heading "Result" | **Never tinted**, so a number's colour keeps its meaning (good, bad) |
| The main answer | First row, largest. One per page |
| Rows | Label left, value right in mono. A value that does not fit **drops under its label**. Money never breaks; words wrap |
| Tables | Two columns: label and value rows. Three or more: one block per row (heading, then labelled values). **Nothing scrolls sideways**, at any font size |
| Chart | Only where it shows something the numbers cannot (a proportion, a trend). The numbers stay readable |
| The floating answer | A **bordered button at the bottom edge** (not a sticky heading with an underline at the top). It shows the main answer **only while the Result is scrolled out of sight**. Tapping it scrolls to the Result. It takes no room in the layout, and never duplicates an answer you can already see. Tables have no sticky header either |

### 14.5 Keep and share section

What to do with a finished answer. **One slim row of four icon buttons, with no heading and no card around it.**
Each button is at least 44px, has a visible border (`ink-3`) and an accessible name. The status text sits beside the icons.

| Button (icon) | Name | Does | Shown |
|---|---|---|---|
| Copy | **Copy** | Copies the whole story as text. Follows the Copy setting (see UX 22) | Always |
| Share | **Share** | Opens the phone's share sheet with the same text (copies, and says so, where there is none) | Always |
| List | **Add to a list** | Adds the amount to a list, as one line or several | Money answers only |
| Bell | **Remind me** | Saves the calculator with a reminder | Always |
| *Save* | | *Lives in the page header, not here: it is the page's one main action* | |

The text is built by `buildShareText`: the title, what was typed ("Loan amount: ₹50,00,000 · Rate: 8.5%"), the answers,
the note, and "Worked out in Calc". A bare number means nothing in a chat. Feedback is one line beside the icons
("Copied. Paste it anywhere."), cleared after about two seconds. An icon-only button must never rely on the icon alone:
its name is read by screen readers.

### 14.5a Pills (`.chip`) and touch area

A pill is **32px tall to look at** and has a **44px touch area**, made with a `::before` pseudo-element that extends
the hit box above and below. Do not make the pill itself 44px, and do not shrink the touch area to match. Neighbouring
pills must not overlap their touch areas by more than the gap between them.

### 14.5b Settings sections (and other sheets made of groups)

Settings is a stack of **tinted cards**, one per section, each with a heading: Appearance (1), Numbers (2), Behaviour (3),
Reminders (4), Your data (5), About (6). The tints come from the section colours (DS "Section colours") and follow the same
rules: never red, green or the accent. The Save sheet follows the same pattern: four tinted cards (Title, Tags, Note,
Reminder, where the reminder has a switch). History is one card per calculation: name, expression, "= answer", and the edit
and delete icons in their own column. No nested cards: a card holds rows, not other cards.

### 14.6 Checklist: a page is done when

- [ ] Its header is `ScreenHeader`, with at most one primary action
- [ ] It shows no answer twice at the same time
- [ ] Nothing scrolls sideways, at normal size **and at 200% font**
- [ ] Every control is at least 44px and has a name
- [ ] Only the Edit card is tinted; the Result card is plain (Settings and the Save sheet are the exception: their cards are all tinted, 14.5b)
- [ ] Pills have a 44px touch area; Keep and share is the icon row with names for screen readers
- [ ] Information is where 14.2 says, and a hint appears only on focus
- [ ] The scripted audit (`e2e/audit-harness.js`) reports nothing


---

## 15. Pill groups and the floating action (2026-12-09)

*Added while designing Budget's add flow. Five questions used to be two fields and a shrug; these are the rules that
stop the replacement becoming a wall of forty buttons. Drawn on the canvas board **U3 — the pill system**.*

### 15.1 A pill group

A pill is **a choice you can see before you make it**. That is the only reason to prefer it to a picker, and the
reason it stops being right past about twelve options.

| State | Treatment |
|---|---|
| Choose | 1px `ink-3` border, `ink-2` text — the control border of section 9 |
| Chosen | 2px `accent-dim` border on a `surface` ground, `ink` text, 500 weight. **Never an accent fill**: a filled pill reads as "the one thing to press", which is the primary button's job |
| Out of reach | `line` border, `ink-3` text, **not in the tab order** and not announced as a button |
| Create | **Dashed** `accent-dim` border, `accent` text, a leading `+`. Dashed because it makes something that is not there; accent because accent means you can act on it |

- 38px tall inside a 44px row, 13px label, 7px gaps. The **row** carries the 44px touch area, the pill is its visible part.
- Ordered by how often the user picks them, never alphabetically; stable within a session so a pill never moves
  under a thumb. **The app never asks someone to choose or arrange them** (2026-12-09, owner): each use adds 1
  to a score that halves every 30 days, so a change in behaviour reorders the pills on its own. Ties break by
  most recent use; a new one sits first for 7 days; the ranking only moves a pill, never hides or deletes it.
  Day one uses a fixed default set, because there is nothing yet to learn from. Canvas board U7.
- Past twelve: the top eight, a `More…` pill, and **always** the Create pill. Create is never hidden behind "more" —
  it is what people need when the list has failed them, which is exactly when the list is longest.
- Each group is a labelled set; each pill a button with `aria-pressed`. Create is a plain button, never pressed,
  named for what it makes ("New category"), not "plus".
- At 200% font, pills become one per row and wrap. Nothing truncates.

### 15.2 Choosing never leaves the page; creating always does (2026-12-09)

Owner's decision, replacing the step-by-step cascade this section used to describe.

**Every choice for one record lives on one page**, in the order the record is built: the amount, what it was, the
category, its sub-category, how it was paid, which instrument, which day. No steps, no wizard, no summary screen.
The only transition is dismissing the keyboard, which reveals the rest of the page rather than navigating anywhere.

**Creating a new option opens a sheet of its own** — a new category, a new card, a new payment method, an EMI
schedule. That is the dividing line: picking from what exists stays put, making something new gets a surface.

Two consequences worth keeping:

- **A question answered elsewhere is not asked here.** Credit versus debit was a step until the instrument list
  carried it ("Tata Neo · credit"), because the card's type was given when the card was added. Look for these
  before adding a step.
- **An option that is really a capability becomes a chip that opens a sheet**, not a step: `Over months…` in the
  instrument row.

### 15.3 A floating action

Budget's home may carry one floating `Add expense`: accent fill, `accent-edge` border, radius 20, 48px tall, bottom
right, above the tab bar. **Shadows stay banned.** A floating control is lifted by its own opaque ground and its 1px
edge, and the column reserves **66px of flexible space below its last row** so the button can never cover anything.
Reserved space is the honest substitute for a shadow. One per screen, and only where the screen's one action is used
many times a day.

### 15.4 An accent-filled control always takes `--accent-edge`

`--accent-fill` against a light page is **1.50:1** in Graphite and **1.84:1** in Marigold — a primary button with no
visible outline. `--accent-edge` exists for exactly this and is 7.21:1 and 7.30:1. Every accent-filled control takes
its 1px border from `--accent-edge`, never from `--accent-fill`. In the four themes where the two values are equal it
costs nothing.

### 15.5 Helper text on a screen (2026-12-09)

Counted on the Budget boards before this rule existed: **127 paragraphs of 12px grey text across 79 screens,
3,059 words, averaging 24 words each.** None of it was read, and most of it was design reasoning printed onto the
product (owner, on the canvas).

- **One helper line per screen, fifteen words at most**, and only where it stops a wrong number or a wrong reading.
- It takes the **`label` step, 13px** — not the 12px `meta` step. A line worth keeping is worth being readable.
- Nothing a control, pill, chip or heading already says gets said again in prose.
- Reasoning goes in `docs/` or on a canvas board made for it, never on a screen.

Applied to the 55 final Budget boards the same day: 2,118 words to 303, an 86% cut.

### 15.6 Large text (2026-12-09)

Measured for the first time by re-rendering every Budget board with all type doubled, which is what a 200% system
setting does to rem-based sizes.

- **A row of tiles wraps.** Three fixed columns clipped by up to 160px on 12 screens: `repeat(3, 1fr)` cannot hold
  a six-figure amount at double size. Use a wrapping flex row (`flex: 1 1 auto` on each tile), so three become two
  lines when the text needs it and nothing changes at the default size.
- **A flex row of buttons wraps, and a button never shrinks below its own label.** `.grow` sets `min-width: 0`, so
  a button in a flex row is squeezed narrower than its word and the word is cut. Buttons in a row take
  `min-width: max-content` and the row takes `flex-wrap: wrap`.
- A screen getting taller at 200% is correct and needs no fix; a screen getting **wider** than the viewport is the
  fault to hunt.

Result after these two rules: 51 final boards at 200%, nothing clipping sideways.

### 15.7 Text entry, and the one place the app draws its own keys (2026-12-09)

Three owner decisions on Budget's add sheet, taken together.

- **Adding an expense is a sheet over Budget, never a page.** The home stays visible and dimmed above it. The sheet
  sizes itself to the space above the keyboard; it is never drawn behind it. Out by swipe-down, by tapping the
  dimmed home, or by the X. The system back is not required.
- **An ordinary input uses the phone's keyboard** (`inputmode="numeric"` for money). Draw it in the system's own
  neutral greys in any mock-up, never in a theme's colours: that surface is not ours. This retires the older note
  that the app supplied its own keypad "so the sheet never hides behind the system one" — the sheet sizing solves
  that. **The calculator screens keep their own keypad**, because there the keys are the product.

  **The keyboard follows the field, and so does the row above it** (2026-12-09): a numeric field gets the phone's
  numeric pad and the `+ − × ÷` accessory row; a text field gets the letters keyboard and **no accessory row**,
  because operators belong to a number, not to a name.

  **Drawing it:** in any mock-up the system keyboard carries its toolbar strip, a fourth column with backspace and
  a return key in the system's own accent, and the gesture bar. A bare 3x4 grid of digits is a calculator keypad,
  not a keyboard, and reviewers will read it as one (owner, on the canvas).

  **In light, the phone's keyboard is the phone's light keyboard** (2026-12-09): white keys on a pale grey bed,
  never recoloured to the theme. A system surface that follows our tokens lies about whose it is and stops matching
  every other app on the phone. Our accessory row sits above it in our colours, so the seam is visible and
  deliberate. **A sheet over a scrimmed page is not an elevation exception:** light's "a raised surface is darker
  than the page" governs resting surfaces such as cards and tiles. Modality is carried by the scrim, softer in
  light (`rgba(17,27,40,.38)`) than in dark (`.55`) — the same opacity over a pale ground reads as a dirty wash,
  not depth.
- **A rule is not a screen.** The operator row is present only while a numeric field has focus and absent for a text
  field. That is stated here and not drawn as a board: a board that differs from another only in its keyboard
  duplicates it. Draw a state when it changes the layout, not when it changes the chrome.

  **An amount field accepts arithmetic, in the field itself** (2026-12-09, owner). `+ − × ÷` sit in an accessory
  row between the field and the keyboard, always present while the field has focus, with the one in use taking the
  chosen-pill treatment.

  - **One field, nothing beside or under it.** The working and the total are the same line, `450 + 320 + 95 =
    865`: the working in `ink-2` at regular weight, the `=` in `ink-3`, the total in `ink` at medium weight. There is
    no separate result row.
  - **The field scrolls horizontally and opens scrolled to the total**, so the number that matters is always the one
    in view. Scroll left to read the working. It is a one-line field that never wraps, and the first characters
    clipping at the left edge is the affordance that tells you it scrolls.
  - **Only the total is kept.** On Done the field collapses to the plain total and the working is discarded: it is
    not stored and cannot be reopened. This replaces an earlier rule that stored the result but let you tap it to
    see the working again. The calculation is scaffolding for getting one number; the entry holds the number.
  - **Left to right, no precedence** — owner's decision. `450 + 320 x 2` is 1,540, not 1,090. A field this size
    cannot show precedence, and a silently different answer is worse than a simpler rule; the total shown at the
    right end of the field is what makes it safe, because the number is visible before it is saved.
  - Two decimals, stated when rounding happens; evaluated with the engine's `Decimal`, never a JavaScript number.
  - Implementation note: a plain `<input>` cannot style the working and the total differently. This is a
    single-line editable region with `role="textbox"` and `inputmode="numeric"`, scrolled to its end on open. Its
    accessible name reads the whole expression ("450 plus 320 plus 95 equals 865").

### 15.8 Every page in both themes, and drawn at full height (2026-12-09)

Owner's decisions on the Budget boards.

- **A page is not designed until it exists in both themes.** Produce the light twin by substituting the theme's
  token values into the dark board, never by redrawing: a stray raw hex then fails the substitution, which makes
  the twin a check on the dark board as well as a deliverable. Lay the canvas out as two rows per flow, dark above
  light, in the same left-to-right order.
- **Draw a page at its true height, never clipped to the viewport**, and mark where the first screen ends with a
  dashed line and a plain label. A board cropped at 844px hides exactly the part a reviewer needs to see. Where the
  page is taller than the viewport and is not a sheet, pin the tab bar at the fold, where the phone keeps it.
- **Lay a canvas out from measured heights, never a fixed pitch** (2026-12-09). A fixed row pitch is only correct
  while every board is the same height; the first board drawn at full height overlaps its light twin and the next
  heading. Position each row from its tallest board, keep at least 190px between a subtext line and the boards
  under it (a subtext can wrap to three lines), and check for overlaps geometrically before publishing.
- Measured on the 45 final Budget pages: **only two run past one screen**, so the fold marker is rare by design. If
  it starts appearing everywhere, the pages have got too long, not the rule too strict.

### 15.10 A toast is transient; a note is not (2026-12-09)

Found by the owner asking what a box on the saved screen was for. The same boxed style had been used for two
unrelated things: 2 transient undo confirmations and 5 permanent notes. A box that sometimes disappears and
sometimes does not teaches people to ignore it.

- **A transient confirmation is a floating toast.** It sits above the tab bar, out of the page flow, with the
  floating action lifted clear of it. It carries one control (Undo), a short text of the *new* information only
  ("Added ₹1,200"; never the figure the page already shows), and a thin countdown bar along its bottom edge so it
  reads as temporary even on a still frame. It lasts ten seconds and does not return.
- **Permanent information is a plain helper line, never a box** (see 15.5: one line, fifteen words at most).
- **Do not leave a note on a page that describes a toast.** A line such as "Undo stays for ten seconds" outlives
  the toast in the real app and becomes wrong.
- The one remaining boxed block is a **quoted bank message**, which is content being reviewed, not a message from
  the app.

### 15.9 When there are a lot of them (2026-12-09)

- **Model the account, not the app it was paid from.** Five UPI apps drawing on four bank accounts is four pills,
  not five. Whose money it was is the account, and that is what the bill, the balance and the comparison run on.
- Per group, show as many pills as fit two rows at 390px with the longest real label — about **three instruments**
  (bank, nickname, last four) or **five categories** — then a count, then create. **Create is never behind the
  count.**
- **The ranking only ever moves a pill.** Nothing is hidden, archived or deleted by use, and cash can never be
  ranked away.
- Two instruments of the same bank are told apart by nickname and last four. If a label must be shortened,
  **truncate the nickname, never the digits**: the digits disambiguate, the nickname reminds.

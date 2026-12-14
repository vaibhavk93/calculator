# Brand and tokens — Budget Tracker designs

The single source of truth is `src/lib/theme.ts` (compiled from OKLCH) and `docs/DESIGN-SYSTEM.md`.
This file only records what the designs in this folder use, so a reader does not have to open the code.

## Themes

Three colour themes x dark and light = six combinations, all asserted in `src/lib/theme.test.ts`.
**Aurora is the default for a fresh install.** The source prompt's "Paytm Day / Paytm Night" becomes
**Aurora light / Aurora dark**; no new palette was invented.

| Token | Aurora dark | Aurora light | Means |
|---|---|---|---|
| `bg` | `#081020` | `#FAFCFE` | the page |
| `surface` | `#10192A` | `#F0F5FB` | a card |
| `raised` | `#192334` | `#E9EEF5` | forward of the page |
| `sheet` | `#141D2D` | `#FFFFFF` | a bottom sheet |
| `line` | `#2C3648` | `#DADEE5` | separators only (about 1.3:1) |
| `ink` / `ink-2` / `ink-3` | `#F0F5FE` / `#B8BEC8` / `#999FA8` | `#111B28` / `#4A5666` / `#5B6777` | text; `ink-3` is also a control border |
| `accent` | `#59E4F3` | `#045E8C` | accent as text or an icon (4.5:1) |
| `accent-fill` | `#59E4F3` | `#056190` | accent as a fill |
| `accent-ink` | `#001E2B` | `#FFFFFF` | text on the fill |
| `accent-dim` | `#1F7E91` | `#045E8C` | a quiet accent border (3:1) |
| `positive` / `negative` | `#5AC576` / `#EA6660` | `#024D24` / `#C52B30` | good / bad for you |
| `warn` | `#F2B966` | `#6B4200` | errors, always with an icon and words |
| `alert` | `#EA6660` | `#C52B30` | overdue, act now; destructive |
| `tint-2` / `tint-ink-2` | `#152A2F` / `#B2D1D9` | `#E7F2F5` / `#314D54` | money and shopping section identity |
| `tint-5` / `tint-ink-5` | `#102743` / `#A8CEFF` | `#EBF1F9` / `#3B495B` | loans; Due "this week" |

## Colour budget

The design system's rule is stricter than the source prompt's "50–70% brand colour":
**accent covers under 10% of any screen and marks only interaction.** Surfaces are neutral.
There are exactly four colour meanings and a colour never carries two:

1. you can act on this → `accent`
2. good or bad for you → `positive` / `negative`, never alone, always with a sign or a word
3. overdue or destructive → `alert`
4. something to fix → `warn` + icon + words

A tint is **identity, never state**, and never sits behind a number carrying `positive`/`negative`.

## Type

IBM Plex Sans + IBM Plex Mono. **Mono for numbers you read, sans for numbers you press and all words.**
Headings L1 1.25rem/600, L2 1rem/600, L3 0.875rem/600 `ink-2`, body 0.9375rem/400, field label
0.8125rem/400 `ink-2`. No uppercase with positive letter-spacing anywhere.

## Radii, spacing, motion

Radius 4 / 10 / 20 or 0. Spacing 4 · 8 · 12 · 16 · 24 · 32 · 48. Border 1px. No shadows, no gradients.
Motion 150–250 ms, state only: key press 90 ms, result crossfade 140 ms, screen push 220 ms, sheet
240 ms, row delete 200 ms. **No counting-up numbers** — the design system says a number that animates
is a number you cannot read yet. Every motion has a `prefers-reduced-motion` alternative.

## Reference screens

`docs/design-reference/screens/` holds the earlier canvas pass as self-contained 390x844 HTML
(`BudgetHome`, `SpendingSummary`, `MoreInBudget`, `BillsAndSubscriptions`, `CategoriesAndCards`,
`AddFromMessages`, plus `*Light`). Those files use the older citron palette and an invented
`positive`; the designs in this folder use the real Aurora tokens above instead.

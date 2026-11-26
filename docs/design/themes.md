# Calc redesign: themes and visual language

Canvas: https://claude.ai/artifact/BYCbJPrWJFneF2q7wiStvj (private until the owner shares it)
Status (2026-11-26): done. FINAL `themes.css` was written to the shared redesign path (2026-11-25, about 23:59 local) and to
the canvas as `project/themes.css`. Scripts and raw output are in `<scratchpad>/redesign/themes/`: `palettes.mjs`,
`emit-css.mjs`, `check-final.mjs`, `rupee-check.py`, `contrast-final.json`, `contrast-report.txt`, `fontcheck/rupee.json`.

## The three themes

| Key | Name | One line | Fonts (all OFL, all have ₹) | Radii |
|---|---|---|---|---|
| a | Graphite | Today's Calc refined: true-neutral greys, a citron accent | IBM Plex Sans, IBM Plex Mono | 4/10/20 |
| b | Marigold | A warm Indian evening: kohl-brown, cream text, a marigold accent | Mukta, Anek Latin (titles), Chivo Mono | 4/12/22 (proposed) |
| c (app default) | Aurora | Deep navy with an ice-cyan accent; a deep-sea blue accent by day | Manrope, Geist Mono | 6/12/24 (proposed) |

## In the app (2026-11-26)

Built in `src/lib/theme.ts`: Graphite, Marigold and Aurora, dark and light, **colours only** (fonts and radii 4/10/20 are
unchanged; per-theme fonts and radii are a later, separate decision). **Aurora is the default for a fresh install.** The
canvas tokens are mapped onto the app's own names, not dropped in (the QA's blocker): app `--accent` = canvas
`--accent-text`, `--accent-fill` = canvas `--accent`, `--key-digit-pressed` = `--pressed`, plus the app's own
`--accent-dim`, `--alert` (= negative) and `--warn`. Changed from the canvas: light `--warn` is darker (`#6B4200`,
Marigold `#5E4A00`) so an error differs from `--negative` without hue; dark `--negative` is a touch lighter in all three
and dark `--accent-dim` was set per theme, so every pair passes on every section tint. `src/lib/theme.test.ts` checks
every pair the app uses in all six combinations. Settings > Appearance: three rows with a small live preview, Dark /
Light / Follow phone, Undo after a change. Old accents migrate (Citron, Violet -> Graphite; Amber -> Marigold; Sky ->
Aurora) with a one-time note at launch. Details: `docs/DESIGN-SYSTEM.md` section 3.

## Artboards

| Page | Artboards (canvas URL + anchor) |
|---|---|
| Overview | `#artboard-Main` |
| Ten explorations | `#artboard-Explore-01-Graphite` to `#artboard-Explore-10-Neel` |
| The chosen three | `#artboard-Scoring`, `#artboard-Chosen-Matrix`, `#artboard-ThemeComposite` |
| Components | `#artboard-Components`, `#artboard-Components-Matrix` (all six) |
| Icons, illustration, type, motion | `#artboard-Icons`, `#artboard-Illustrations`, `#artboard-Typography`, `#artboard-Motion` |
| Settings > Appearance | `#artboard-Appearance` (you can use it), `#artboard-Appearance-States`, `#artboard-Appearance-200` |
| QA | `#artboard-QA` |

## Decisions

- There are ten explorations: Graphite, Marigold, Aurora Navy, Tamra (copper), Paper and Ink, Mono Volt, Lavender Calm,
  High Contrast, Nordic Frost, and Neel and Haldi. All ten pass contrast. The three were chosen for feel, fit, and how
  different they are from each other.
- Contrast: each combination checks 76 pairs. On the FINAL file, 456 of 456 pass (text needs 4.5:1, UI parts need 3:1).
- Colour meaning: in all six combinations, the accent is at least 30 degrees of hue and 0.06 of OKLCH lightness away from
  positive and from negative. Positive against negative is at least 1.54:1.
- New variables (nothing renamed): `--accent-edge`, `--pressed`, `--accent-pressed`, `--warn-soft`, `--info-soft`,
  `--fs-*`, `--fw-*`, `--lh-*`, `--ease-out`, `--ease-in`, `--num-features`. When the phone's "remove animations" setting
  is on, the durations become 0. Theme selectors are now `[data-theme="a|b|c"]`.
- The accent picker (Citron, Sky, Violet, Amber) folds into the themes: Citron becomes Graphite, Amber becomes Marigold,
  Sky becomes Aurora, and Violet becomes Graphite. A one-time note explains this on first open.
- Appearance screen: three live preview cards, each shown in the current mode, then Dark / Light / Follow phone. Undo
  appears after a change.
- Fonts dropped for having no ₹: JetBrains Mono, DM Mono, Roboto Mono, Red Hat Mono, Spline Sans Mono, Martian Mono,
  Azeret Mono, Atkinson Hyperlegible Mono, Sora, Outfit, Onest, Instrument Sans.

## Rule changes proposed

1. Radii per theme (b 4/12/22, c 6/12/24) instead of 4/10/20 everywhere. These are on in the FINAL file; set them back
   if the owner says no.
2. `--shadow-1` for sheets in light mode only (`0 -8px 24px`, ink at 10%). It is off (`none`) in the FINAL file.
3. Remove the accent picker; the theme sets the accent.
4. Bundle each theme's fonts in the app (about 250 KB more).

## Open questions for the owner

1. Which second theme would you use: Marigold, Aurora, or both?
2. Violet users move to Graphite. Is that fine, or keep a Lavender theme?
3. Add an "Increase contrast" switch that works on any theme?
4. Do you approve radii per theme and the sheet shadow?

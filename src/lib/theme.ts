/**
 * The only file in the app allowed to contain raw colour values.
 * Everything else reads CSS variables, so a theme change is one function call and a stray hex in a component is a bug
 * (see architecture.test.ts).
 *
 * Three colour themes, each in dark and light (2026-11-26, from the themes canvas, docs/design/themes.md):
 *   Graphite  today's Calc refined: true-neutral greys, a citron accent.
 *   Marigold  warm kohl-brown and cream, a marigold accent.
 *   Aurora    deep navy with an ice-cyan accent; by day a deep-sea blue accent. The default for a fresh install.
 * Colours only: fonts and radii are the same in every theme (a later, separate decision).
 *
 * The canvas file (themes.css) names its tokens differently. They are mapped onto the app's own names here, so no
 * stylesheet changes meaning:
 *   app --accent       = canvas --accent-text   accent used as TEXT or an icon (4.5:1 on every ground)
 *   app --accent-fill  = canvas --accent        the fill of the "=" key, the primary button, a switched-on toggle
 *   app --accent-ink   = canvas --accent-ink    text or an icon ON the fill
 *   app --accent-dim   = a quiet accent for the border of a selected chip (3:1 on the ground)
 *   app --key-digit-pressed = canvas --pressed; app --key-op-pressed = the raised step (rows and links while pressed)
 *   app --alert        = negative's red: destructive actions and "overdue, act now"
 *   app --warn         = errors (with an icon and words). Light values are darker than the canvas so that, without hue,
 *                        an error still looks different from a bad amount in --negative.
 *
 * Accent means "you can act on this". `positive` and `negative` mean "this is good / bad for you" and are the ONLY
 * colours allowed to carry that meaning (owner's decision, 2026-11-02; see docs/DESIGN-SYSTEM.md "Colour that means good
 * or bad"). They are never used alone: the value also carries a sign or a word, because roughly 1 in 12 men cannot
 * separate red from green. An error is not a money fact: it uses `warn`, an icon and words (DESIGN-SYSTEM.md section 3).
 *
 * Section tints (`tint`, `tintInk`) say "which part of the app is this". They are identity, never state: they never mean
 * good, bad, tappable or selected. Eight, in a fixed order, one per group of calculators (see
 * src/features/tools/groups.ts). They colour navigation and input areas only: never the Result section, the answer bar,
 * or anything beside a number that carries positive/negative.
 *
 * Every pair the app uses is computed in src/lib/theme.test.ts for all six theme x mode combinations.
 */

export type ThemePreference = 'dark' | 'light' | 'system'
export type ResolvedTheme = 'dark' | 'light'
export type ThemeName = 'graphite' | 'marigold' | 'aurora'
/** The accent picker that the themes replaced (stored in settings before 2026-11-26). Read only to migrate. */
export type LegacyAccent = 'citron' | 'sky' | 'violet' | 'amber'

export interface Palette {
  bg: string
  surface: string
  raised: string
  sheet: string
  /** Separators only (about 1.3:1). A control's border is `ink3`. */
  line: string
  ink: string
  ink2: string
  ink3: string
  /** Accent as text or an icon on any ground. */
  accent: string
  /** Accent as a fill (the "=" key, the primary button, a switched-on toggle). */
  accentFill: string
  /** Text or an icon on `accentFill`. */
  accentInk: string
  /** A quiet accent border (a selected chip, a paid mark). 3:1 on the ground. */
  accentDim: string
  /** The 1px edge of an accent-filled control. Where the fill alone is under 3:1 on the page (the light Graphite and Marigold themes) it is the darker accent; elsewhere it is the fill itself, so nothing shows. 3:1 on the page. */
  accentEdge: string
  /** Destructive actions and "overdue": the same red as `negative`, one red in the app. */
  alert: string
  /** Errors, always with an icon and words. Told apart from `negative` by lightness, not only by hue. */
  warn: string
  /** "This is good for you." Never used without a sign or a word beside it. */
  positive: string
  /** "This is bad for you." */
  negative: string
  keyDigit: string
  keyDigitPressed: string
  keyOp: string
  keyOpPressed: string
  scrim: string
  /** Eight section backgrounds, a faint wash of one hue. Text on them is `ink`. */
  tint: string[]
  /** The same eight hues, as heading text and small marks on their own `tint`. */
  tintInk: string[]
}

export interface ThemeDef {
  label: string
  /** One plain line per mode, shown under the name in Settings. */
  blurb: Record<ResolvedTheme, string>
  dark: Palette
  light: Palette
}

export const THEMES: Record<ThemeName, ThemeDef> = {
  graphite: {
    label: 'Graphite',
    blurb: { dark: 'Neutral greys, citron accent', light: 'Neutral greys, olive accent' },
    dark: {
      bg: '#0A0A0A',
      surface: '#131313',
      raised: '#1C1C1C',
      sheet: '#161616',
      line: '#2E2E2E',
      ink: '#F5F5F5',
      ink2: '#B7B7B7',
      ink3: '#929292',
      accent: '#D4DB40',
      accentFill: '#D4DB40',
      accentInk: '#171802',
      accentDim: '#767B28',
      accentEdge: '#D4DB40',
      alert: '#EA6660',
      warn: '#EFB062',
      positive: '#5DC47E',
      negative: '#EA6660',
      keyDigit: '#1C1C1C',
      keyDigitPressed: '#2A2A2A',
      keyOp: '#131313',
      keyOpPressed: '#1C1C1C',
      scrim: 'rgba(0, 0, 0, 0.62)',
      // Math, money, units, life, loans, savings, tax, business.
      tint: ['#24233E', '#022C34', '#2A261D', '#351D30', '#15273E', '#2E1F39', '#21272E', '#2E251A'],
      tintInk: ['#C4C4FF', '#76DBF3', '#D4CAB1', '#F4B2E5', '#A8CEFF', '#DFB9FC', '#BCCDDE', '#DEC6AB'],
    },
    light: {
      bg: '#FFFFFF',
      surface: '#F7F7F7',
      raised: '#F0F0F0',
      sheet: '#FFFFFF',
      line: '#DEDEDE',
      ink: '#161616',
      ink2: '#525252',
      ink3: '#636363',
      accent: '#585B02',
      accentFill: '#D4DB40',
      accentInk: '#171802',
      accentDim: '#585B02',
      accentEdge: '#585B02',
      alert: '#C52C2A',
      warn: '#6B4200',
      positive: '#0C4D26',
      negative: '#C52C2A',
      keyDigit: '#F0F0F0',
      keyDigitPressed: '#DFDFDF',
      // On white, any fill would push operators *forward*; no fill is what makes them recede.
      keyOp: 'transparent',
      keyOpPressed: '#F0F0F0',
      scrim: 'rgba(22, 22, 22, 0.42)',
      tint: ['#EEEEFF', '#DBF6FD', '#F3F0E8', '#FEE9F8', '#E7F1FE', '#F6EBFF', '#ECF1F6', '#F6EFE7'],
      tintInk: ['#433E7B', '#02515F', '#504732', '#67305D', '#1D487C', '#58366F', '#3C4958', '#57432C'],
    },
  },
  marigold: {
    label: 'Marigold',
    blurb: { dark: 'Warm browns, marigold accent', light: 'Warm cream, marigold accent' },
    dark: {
      bg: '#120D09',
      surface: '#1A1511',
      raised: '#241E1A',
      sheet: '#1E1814',
      line: '#352F2A',
      ink: '#F8F0EA',
      ink2: '#C4BCB6',
      ink3: '#A19A94',
      accent: '#FFAD51',
      accentFill: '#FFAD51',
      accentInk: '#251304',
      accentDim: '#A36C26',
      accentEdge: '#FFAD51',
      alert: '#EE6266',
      warn: '#E8D266',
      positive: '#5DC47E',
      negative: '#EE6266',
      keyDigit: '#241E1A',
      keyDigitPressed: '#322C28',
      keyOp: '#1A1511',
      keyOpPressed: '#241E1A',
      scrim: 'rgba(0, 0, 0, 0.62)',
      tint: ['#24223F', '#002C35', '#2B261B', '#361C31', '#132740', '#2E1E3A', '#20272F', '#2D251B'],
      tintInk: ['#C4C4FF', '#76DBF3', '#D4CAB1', '#F4B2E5', '#A8CEFF', '#DFB9FC', '#BCCDDE', '#DAC7B3'],
    },
    light: {
      bg: '#FEFAF1',
      surface: '#F6F2EA',
      raised: '#EFEBE2',
      sheet: '#FFFBF4',
      line: '#DEDAD2',
      ink: '#1E1A13',
      ink2: '#565249',
      ink3: '#67635A',
      accent: '#844203',
      accentFill: '#FFA844',
      accentInk: '#251304',
      accentDim: '#844203',
      accentEdge: '#844203',
      alert: '#C92035',
      warn: '#5E4A00',
      positive: '#0C4D26',
      negative: '#C92035',
      keyDigit: '#EFEBE2',
      keyDigitPressed: '#DEDAD2',
      keyOp: 'transparent',
      keyOpPressed: '#EFEBE2',
      scrim: 'rgba(30, 26, 19, 0.42)',
      tint: ['#EEEFFE', '#D9F6FE', '#F4F0E7', '#FFE8F9', '#E7F1FE', '#F6EBFF', '#EBF1F8', '#F6EFE7'],
      tintInk: ['#433E7B', '#02515F', '#504732', '#67305D', '#1D487C', '#58366F', '#3C4958', '#544533'],
    },
  },
  aurora: {
    label: 'Aurora',
    blurb: { dark: 'Deep navy, ice-cyan accent', light: 'Cool greys, deep-sea blue accent' },
    dark: {
      bg: '#081020',
      surface: '#10192A',
      raised: '#192334',
      sheet: '#141D2D',
      line: '#2C3648',
      ink: '#F0F5FE',
      ink2: '#B8BEC8',
      ink3: '#999FA8',
      accent: '#59E4F3',
      accentFill: '#59E4F3',
      accentInk: '#001E2B',
      accentDim: '#1F7E91',
      accentEdge: '#59E4F3',
      alert: '#EA6660',
      warn: '#F2B966',
      positive: '#5AC576',
      negative: '#EA6660',
      keyDigit: '#192334',
      keyDigitPressed: '#283244',
      keyOp: '#10192A',
      keyOpPressed: '#192334',
      scrim: 'rgba(0, 0, 0, 0.62)',
      tint: ['#242143', '#152A2F', '#312401', '#381A32', '#102743', '#2F1D3C', '#1D2833', '#312414'],
      tintInk: ['#C4C4FF', '#B2D1D9', '#E6C77C', '#F4B2E5', '#A8CEFF', '#DFB9FC', '#BCCDDE', '#DEC6AB'],
    },
    light: {
      bg: '#FAFCFE',
      surface: '#F0F5FB',
      raised: '#E9EEF5',
      sheet: '#FFFFFF',
      line: '#DADEE5',
      ink: '#111B28',
      ink2: '#4A5666',
      ink3: '#5B6777',
      accent: '#045E8C',
      accentFill: '#056190',
      accentInk: '#FFFFFF',
      accentDim: '#045E8C',
      accentEdge: '#056190',
      alert: '#C52B30',
      warn: '#6B4200',
      positive: '#024D24',
      negative: '#C52B30',
      keyDigit: '#E9EEF5',
      keyDigitPressed: '#D9DEE4',
      keyOp: 'transparent',
      keyOpPressed: '#E9EEF5',
      scrim: 'rgba(17, 27, 40, 0.42)',
      tint: ['#EEEEFF', '#E7F2F5', '#F9EFD8', '#FFE9F9', '#EBF1F9', '#F6EBFF', '#EBF1F7', '#F7EFE5'],
      tintInk: ['#433E7B', '#314D54', '#5A4403', '#67305D', '#3B495B', '#58366F', '#3C4958', '#57432C'],
    },
  },
}

export const THEME_NAMES = Object.keys(THEMES) as ThemeName[]
/** A fresh install. Existing users keep the look their old accent maps to (LEGACY_ACCENTS). */
export const DEFAULT_COLOR_THEME: ThemeName = 'aurora'
export const DEFAULT_THEME: ThemePreference = 'dark'

/** The old accent picker, folded into the themes: each stored accent opens as the theme closest to it. */
export const LEGACY_ACCENTS: Record<LegacyAccent, { label: string; theme: ThemeName }> = {
  citron: { label: 'Citron', theme: 'graphite' },
  sky: { label: 'Sky', theme: 'aurora' },
  violet: { label: 'Violet', theme: 'graphite' },
  amber: { label: 'Amber', theme: 'marigold' },
}
export const LEGACY_ACCENT_NAMES = Object.keys(LEGACY_ACCENTS) as LegacyAccent[]

/** The one-time note for someone who had picked an accent before themes arrived. Plain words, says where to change it. */
export function themeNoteText(old: LegacyAccent): string {
  const { label, theme } = LEGACY_ACCENTS[old]
  return `Colour themes are here: your ${label} accent is now the ${THEMES[theme].label} theme. Change it in Settings, Appearance.`
}

export function resolveTheme(pref: ThemePreference, systemPrefersDark: boolean): ResolvedTheme {
  if (pref === 'system') return systemPrefersDark ? 'dark' : 'light'
  return pref
}

export function palette(mode: ResolvedTheme, name: ThemeName): Palette {
  return THEMES[name][mode]
}

export function buildCssVars(mode: ResolvedTheme, name: ThemeName): Record<string, string> {
  const p = palette(mode, name)
  return {
    '--bg': p.bg,
    '--surface': p.surface,
    '--raised': p.raised,
    '--line': p.line,
    '--ink': p.ink,
    '--ink-2': p.ink2,
    '--ink-3': p.ink3,
    '--alert': p.alert,
    '--warn': p.warn,
    '--positive': p.positive,
    '--negative': p.negative,
    '--key-digit': p.keyDigit,
    '--key-digit-pressed': p.keyDigitPressed,
    '--key-op': p.keyOp,
    '--key-op-pressed': p.keyOpPressed,
    '--sheet': p.sheet,
    '--scrim': p.scrim,
    ...Object.fromEntries(p.tint.map((c, i) => [`--tint-${i + 1}`, c])),
    ...Object.fromEntries(p.tintInk.map((c, i) => [`--tint-${i + 1}-ink`, c])),
    '--accent': p.accent,
    '--accent-fill': p.accentFill,
    '--accent-ink': p.accentInk,
    '--accent-dim': p.accentDim,
    '--accent-edge': p.accentEdge,
  }
}

/**
 * The few colours a theme's small preview card in Settings needs, as `--pv-*` variables set on that card only. The card
 * is drawn in the CURRENT mode, so it shows exactly what choosing it would look like.
 */
export function previewVars(mode: ResolvedTheme, name: ThemeName): Record<string, string> {
  const p = palette(mode, name)
  return {
    '--pv-bg': p.bg,
    '--pv-key': p.keyDigit,
    '--pv-ink': p.ink,
    '--pv-ink-2': p.ink2,
    '--pv-line': p.ink3,
    '--pv-fill': p.accentFill,
    '--pv-fill-ink': p.accentInk,
    '--pv-accent': p.accent,
  }
}

export function systemPrefersDark(win: Pick<Window, 'matchMedia'> | undefined = globalThis.window): boolean {
  try {
    return win?.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true
  } catch {
    return true
  }
}

/** Applies the theme to the document. Safe to call repeatedly. */
/**
 * Where applyTheme leaves the saved theme's grounds for index.html's inline first-paint script, which runs before the app has
 * read its settings (bootStore is async on the phone). Without it every cold start painted the default theme's ground and
 * then jumped to the saved one. Browser storage, not the app's own (KeyValueStorage): that script must read it synchronously.
 * It holds only colours and the Dark / Light / Follow phone choice; losing it costs one default-coloured first frame.
 */
export const FIRST_PAINT_KEY = 'vkcalc.firstPaint'

function rememberFirstPaint(pref: ThemePreference, name: ThemeName): void {
  try {
    globalThis.localStorage?.setItem(FIRST_PAINT_KEY, JSON.stringify({ pref, dark: palette('dark', name).bg, light: palette('light', name).bg }))
  } catch {
    // Storage refused (private window, full, blocked): the next start paints the default ground for a moment. Nothing else.
  }
}

export function applyTheme(
  pref: ThemePreference,
  name: ThemeName,
  doc: Document = document,
  systemDark: boolean = systemPrefersDark(),
  headerColor: HeaderColor = DEFAULT_HEADER_COLOR,
): ResolvedTheme {
  const resolved = resolveTheme(pref, systemDark)
  const root = doc.documentElement
  const p = palette(resolved, name)
  for (const [k, v] of Object.entries(buildCssVars(resolved, name))) root.style.setProperty(k, v)
  // The coloured header block on Budget Home and Summary (R2-5): --header, --header-ink, --header-ink-2.
  for (const [k, v] of Object.entries(headerVars(resolved, name, headerColor))) root.style.setProperty(k, v)
  // The same block while the month is over its limit (F3-6): --header-over, --header-over-ink-2.
  for (const [k, v] of Object.entries(headerOverVars(resolved))) root.style.setProperty(k, v)
  root.dataset.theme = resolved
  root.dataset.palette = name
  root.style.colorScheme = resolved
  // index.html paints a ground before any script runs; this replaces it, so overscroll never shows the wrong colour.
  root.style.backgroundColor = p.bg
  doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', p.bg)
  rememberFirstPaint(pref, name)
  return resolved
}

/** WCAG relative-luminance contrast ratio between two #RRGGBB colours. */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r = 0, g = 0, bl = 0] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [x, y] = [lum(a), lum(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

// ---------------------------------------------------------------- header colour (P1-1b, boards F9-7 and F9-8; R1-11)

/** The seven header colours offered on F9-8. Plum and Burgundy are not offered. Text on every one is white (HEADER_INK). */
export const HEADER_COLORS = {
  inkBlue: { label: 'Ink blue', fill: '#0F3D66' },
  midnight: { label: 'Midnight', fill: '#0B2A4A' },
  slateBlue: { label: 'Slate blue', fill: '#34495E' },
  graphiteGrey: { label: 'Graphite grey', fill: '#1E2A3B' },
  indigo: { label: 'Indigo', fill: '#2B3480' },
  pineGreen: { label: 'Pine green', fill: '#14473F' },
  emerald: { label: 'Emerald', fill: '#0B6B5E' },
} as const
export type HeaderColorId = keyof typeof HEADER_COLORS
export type HeaderColor = 'theme' | HeaderColorId
/** Order of the tiles on F9-8: Theme default first. */
export const HEADER_CHOICES: readonly HeaderColor[] = ['theme', 'inkBlue', 'midnight', 'slateBlue', 'graphiteGrey', 'indigo', 'pineGreen', 'emerald']
export const DEFAULT_HEADER_COLOR: HeaderColor = 'theme'
export const isHeaderColor = (v: unknown): v is HeaderColor => typeof v === 'string' && (HEADER_CHOICES as readonly string[]).includes(v)

/** "Theme default" per theme and mode. Graphite and Marigold: P1-1's calmer pair. Aurora: what the boards draw (F3-1 dark, F3-1 light; C10). */
export const HEADER_DEFAULT: Record<ThemeName, Record<ResolvedTheme, string>> = {
  graphite: { dark: '#0F3D66', light: '#14395F' },
  marigold: { dark: '#4E2F12', light: '#4A2D12' },
  aurora: { dark: '#10596A', light: '#056190' },
}

/** Text on the header is always white. */
export const HEADER_INK = '#FFFFFF'

/** The header block's fill for this mode, theme and choice. A chosen colour is the same in dark and light (F9-8 shows one swatch). */
export function headerFill(mode: ResolvedTheme, theme: ThemeName, choice: HeaderColor): string {
  return choice === 'theme' ? HEADER_DEFAULT[theme][mode] : HEADER_COLORS[choice].fill
}

/** The quieter label under the white figure: the fill mixed 80% toward white (the boards' rule). #RRGGBB in, #RRGGBB out. */
export function headerLabel(fill: string): string {
  const mix = (i: number) => {
    const v = parseInt(fill.slice(i, i + 2), 16)
    return Math.round(v + (255 - v) * 0.8).toString(16).padStart(2, '0').toUpperCase()
  }
  return `#${mix(1)}${mix(3)}${mix(5)}`
}

/** CSS variables for the header block. applyTheme sets them on the root; the `.hdrblock` rules in global.css read them. */
export function headerVars(mode: ResolvedTheme, theme: ThemeName, choice: HeaderColor): { '--header': string; '--header-ink': string; '--header-ink-2': string } {
  const fill = headerFill(mode, theme, choice)
  return { '--header': fill, '--header-ink': HEADER_INK, '--header-ink-2': headerLabel(fill) }
}

/** The header block's fill while the month is over its limit (F3-6, dark and light). The words say it too; the red is a second signal. */
export const HEADER_OVER: Record<ResolvedTheme, string> = { dark: '#8B2F2B', light: '#A32024' }
/** Its quieter label colour (the boards' pink-white). */
export const HEADER_OVER_INK_2 = '#FFE3E1'

/** CSS variables for the over-the-limit header block. White figures sit on it at 4.5:1 or better (theme.test.ts). */
export function headerOverVars(mode: ResolvedTheme): { '--header-over': string; '--header-over-ink-2': string } {
  return { '--header-over': HEADER_OVER[mode], '--header-over-ink-2': HEADER_OVER_INK_2 }
}

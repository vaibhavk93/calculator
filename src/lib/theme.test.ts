// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_HEADER_COLOR,
  HEADER_CHOICES,
  HEADER_COLORS,
  HEADER_DEFAULT,
  HEADER_INK,
  headerFill,
  headerLabel,
  headerVars,
  headerOverVars,
  HEADER_OVER,
  HEADER_OVER_INK_2,
  isHeaderColor,
  type HeaderColorId,
  DEFAULT_COLOR_THEME,
  LEGACY_ACCENTS,
  LEGACY_ACCENT_NAMES,
  THEMES,
  THEME_NAMES,
  applyTheme,
  buildCssVars,
  contrastRatio,
  palette,
  previewVars,
  resolveTheme,
  themeNoteText,
  type Palette,
  type ResolvedTheme,
} from './theme'

const MODES: ResolvedTheme[] = ['dark', 'light']
const TEXT = 4.5
const UI = 3
const COMBOS = THEME_NAMES.flatMap((name) => MODES.map((mode) => ({ name, mode, p: palette(mode, name) })))

/** The four grounds text sits on: the page, recessed panels, raised rows and keys, and sheets. */
const grounds = (p: Palette) => ({ bg: p.bg, surface: p.surface, raised: p.raised, sheet: p.sheet })

/**
 * WCAG contrast of every pair the app really paints, for all six theme x mode combinations (docs/DESIGN-SYSTEM.md
 * section 3). Text needs 4.5:1, a control's border or another UI part 3:1. When a pair fails, fix the palette in
 * theme.ts, never this test.
 */
describe('contrast: every theme x mode, the pairs the app uses', () => {
  for (const { name, mode, p } of COMBOS) {
    const at = `${name} ${mode}`

    it(`${at}: ink, ink-2 and ink-3 are readable on bg, surface, raised and sheet`, () => {
      for (const [g, ground] of Object.entries(grounds(p)))
        for (const [t, ink] of Object.entries({ ink: p.ink, ink2: p.ink2, ink3: p.ink3 }))
          expect(contrastRatio(ink, ground), `${t} on ${g}`).toBeGreaterThanOrEqual(TEXT)
    })

    it(`${at}: accent text and icons are readable on every ground`, () => {
      for (const [g, ground] of Object.entries(grounds(p))) expect(contrastRatio(p.accent, ground), `accent on ${g}`).toBeGreaterThanOrEqual(TEXT)
    })

    it(`${at}: the label on the accent fill ("=", the primary button) is readable`, () => {
      expect(contrastRatio(p.accentInk, p.accentFill)).toBeGreaterThanOrEqual(TEXT)
    })

    it(`${at}: positive, negative, warn (errors) and alert are readable on every ground`, () => {
      for (const [g, ground] of Object.entries(grounds(p)))
        for (const [t, c] of Object.entries({ positive: p.positive, negative: p.negative, warn: p.warn, alert: p.alert }))
          expect(contrastRatio(c, ground), `${t} on ${g}`).toBeGreaterThanOrEqual(TEXT)
    })

    it(`${at}: a control's border (ink-3) and the selected-chip border (accent-dim) are visible on every ground (3:1)`, () => {
      for (const [g, ground] of Object.entries(grounds(p))) {
        expect(contrastRatio(p.ink3, ground), `control border on ${g}`).toBeGreaterThanOrEqual(UI)
        expect(contrastRatio(p.accentDim, ground), `accent-dim on ${g}`).toBeGreaterThanOrEqual(UI)
      }
    })

    it(`${at}: the edge of an accent-filled control (accent-edge) is visible on the page (3:1)`, () => {
      expect(contrastRatio(p.accentEdge, p.bg), 'accent-edge on the page').toBeGreaterThanOrEqual(UI)
    })

    it(`${at}: key labels stay readable on their keys, pressed or not`, () => {
      // Operator keys are transparent in light mode, so they sit on the ground.
      const opGround = p.keyOp === 'transparent' ? p.bg : p.keyOp
      expect(contrastRatio(p.ink, p.keyDigit), 'ink on digit key').toBeGreaterThanOrEqual(TEXT)
      expect(contrastRatio(p.ink, p.keyDigitPressed), 'ink on pressed digit key').toBeGreaterThanOrEqual(TEXT)
      expect(contrastRatio(p.ink2, opGround), 'ink-2 on operator key').toBeGreaterThanOrEqual(TEXT)
      expect(contrastRatio(p.ink2, p.keyOpPressed), 'ink-2 on a pressed operator key or row').toBeGreaterThanOrEqual(TEXT)
      expect(contrastRatio(p.ink3, p.keyOpPressed), 'ink-3 on a pressed row').toBeGreaterThanOrEqual(TEXT)
      expect(contrastRatio(p.alert, opGround), 'alert on the Clear key').toBeGreaterThanOrEqual(TEXT)
      expect(contrastRatio(p.negative, p.keyOpPressed), 'negative on a pressed row').toBeGreaterThanOrEqual(TEXT)
    })

    it(`${at}: positive and negative are told apart by more than hue alone`, () => {
      // A red/green pair that also differs in lightness survives red-green colour blindness and a greyscale print.
      expect(contrastRatio(p.positive, p.negative)).toBeGreaterThanOrEqual(1.4)
    })

    it(`${at}: an error (warn) is told apart from a bad amount (negative) by more than hue alone`, () => {
      // DESIGN-SYSTEM.md section 3: "Close to the limit" (warn) can sit beside "Over by" (negative).
      expect(contrastRatio(p.warn, p.negative)).toBeGreaterThanOrEqual(1.4)
    })

    it(`${at}: one red in the app: alert is negative's red`, () => {
      expect(p.alert).toBe(p.negative)
    })
  }
})

describe('section tints (identity colours, never state)', () => {
  for (const { name, mode, p } of COMBOS) {
    const at = `${name} ${mode}`
    it(`${at}: eight tints, each with ink, ink-2, ink-3, its own heading ink, the accent and errors readable on it`, () => {
      expect(p.tint).toHaveLength(8)
      expect(p.tintInk).toHaveLength(8)
      p.tint.forEach((tint, i) => {
        expect(contrastRatio(p.ink, tint), `ink on tint ${i + 1}`).toBeGreaterThanOrEqual(7)
        expect(contrastRatio(p.ink2, tint), `ink-2 on tint ${i + 1}`).toBeGreaterThanOrEqual(TEXT)
        expect(contrastRatio(p.ink3, tint), `ink-3 (hints) on tint ${i + 1}`).toBeGreaterThanOrEqual(TEXT)
        expect(contrastRatio(p.tintInk[i]!, tint), `tintInk on tint ${i + 1}`).toBeGreaterThanOrEqual(TEXT)
        expect(contrastRatio(p.accent, tint), `accent on tint ${i + 1}`).toBeGreaterThanOrEqual(TEXT)
        expect(contrastRatio(p.warn, tint), `warn (field errors) on tint ${i + 1}`).toBeGreaterThanOrEqual(TEXT)
        expect(contrastRatio(p.alert, tint), `alert on tint ${i + 1}`).toBeGreaterThanOrEqual(TEXT)
        expect(contrastRatio(p.accentDim, tint), `accent-dim (chip border) on tint ${i + 1}`).toBeGreaterThanOrEqual(UI)
      })
    })
    it(`${at}: every tint is a visibly different card from the ground, and from each other`, () => {
      p.tint.forEach((bg) => expect(contrastRatio(bg, p.bg)).toBeGreaterThanOrEqual(1.08))
      expect(new Set(p.tint).size).toBe(8)
    })
    it(`${at}: exposes --tint-1..8 and --tint-1-ink..8-ink as CSS variables`, () => {
      const vars = buildCssVars(mode, name)
      for (let i = 1; i <= 8; i++) {
        expect(vars[`--tint-${i}`]).toBe(p.tint[i - 1])
        expect(vars[`--tint-${i}-ink`]).toBe(p.tintInk[i - 1])
      }
    })
    it(`${at}: no saturated tint sits in the red or green hue ranges, so none can read as bad or good`, () => {
      p.tint.concat(p.tintInk).forEach((c) => {
        const { h, s } = hue(c)
        if (s < 0.15) return // near-neutral: carries no hue meaning
        expect(h < 25 || h > 345, `${c} is red-ish (hue ${Math.round(h)})`).toBe(false)
        expect(h >= 110 && h <= 175, `${c} is green-ish (hue ${Math.round(h)})`).toBe(false)
        if (name === 'graphite') expect(h >= 55 && h <= 80, `${c} is citron-ish (hue ${Math.round(h)})`).toBe(false)
      })
    })
  }
})

function hue(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  if (d === 0) return { h: 0, s: 0 }
  const l = (max + min) / 2
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return { h: (h * 60 + 360) % 360, s }
}

describe('the three themes', () => {
  it('are Graphite, Marigold and Aurora, and Aurora is the default for a fresh install', () => {
    expect(THEME_NAMES).toEqual(['graphite', 'marigold', 'aurora'])
    expect(THEME_NAMES.map((n) => THEMES[n].label)).toEqual(['Graphite', 'Marigold', 'Aurora'])
    expect(DEFAULT_COLOR_THEME).toBe('aurora')
  })

  it('are three different looks, in both modes', () => {
    for (const mode of MODES) {
      expect(new Set(THEME_NAMES.map((n) => palette(mode, n).bg)).size).toBe(3)
      expect(new Set(THEME_NAMES.map((n) => palette(mode, n).accentFill)).size).toBe(3)
    }
  })

  it('Graphite keeps neutral greys with no hidden tint', () => {
    for (const mode of MODES) {
      const p = palette(mode, 'graphite')
      for (const hex of [p.bg, p.surface, p.raised, p.line, p.ink, p.ink2, p.ink3]) {
        const [r, g, b] = [1, 3, 5].map((i) => hex.slice(i, i + 2))
        expect(r, hex).toBe(g)
        expect(g, hex).toBe(b)
      }
    }
  })

  it('every old accent maps to a theme: Citron and Violet to Graphite, Amber to Marigold, Sky to Aurora', () => {
    expect(Object.fromEntries(LEGACY_ACCENT_NAMES.map((a) => [a, LEGACY_ACCENTS[a].theme]))).toEqual({ citron: 'graphite', sky: 'aurora', violet: 'graphite', amber: 'marigold' })
  })

  it('the one-time note names the old accent and the theme it became, in plain words', () => {
    expect(themeNoteText('sky')).toContain('your Sky accent is now the Aurora theme')
    expect(themeNoteText('violet')).toContain('Graphite')
    expect(themeNoteText('citron')).toMatch(/Settings/)
  })

  it('a preview card carries the colours of its own theme in the current mode', () => {
    const v = previewVars('light', 'aurora')
    expect(v['--pv-bg']).toBe(THEMES.aurora.light.bg)
    expect(v['--pv-fill']).toBe(THEMES.aurora.light.accentFill)
    expect(previewVars('dark', 'marigold')['--pv-bg']).toBe(THEMES.marigold.dark.bg)
  })
})

describe('elevation reverses direction between modes', () => {
  // Digit keys sit forward of the ground. Forward is lighter on dark, darker on light.
  for (const name of THEME_NAMES) {
    it(`${name}: digit keys are lighter than the ground on dark, darker on light, and light operator keys carry no fill`, () => {
      expect(contrastRatio(THEMES[name].dark.keyDigit, '#000000') > contrastRatio(THEMES[name].dark.bg, '#000000')).toBe(true)
      expect(contrastRatio(THEMES[name].light.keyDigit, '#FFFFFF') > contrastRatio(THEMES[name].light.bg, '#FFFFFF')).toBe(true)
      expect(THEMES[name].light.keyOp).toBe('transparent')
    })
  }
})

describe('resolveTheme', () => {
  it('passes explicit choices through', () => {
    expect(resolveTheme('dark', false)).toBe('dark')
    expect(resolveTheme('light', true)).toBe('light')
  })
  it('follows the system when asked', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })
})

describe('applyTheme', () => {
  it('writes every token to the document and records the resolved mode and the theme', () => {
    const resolved = applyTheme('light', 'aurora', document, true)
    expect(resolved).toBe('light')
    const root = document.documentElement
    expect(root.dataset.theme).toBe('light')
    expect(root.dataset.palette).toBe('aurora')
    expect(root.style.getPropertyValue('--bg')).toBe(THEMES.aurora.light.bg)
    expect(root.style.getPropertyValue('--accent-fill')).toBe(THEMES.aurora.light.accentFill)
    expect(root.style.getPropertyValue('--accent')).toBe(THEMES.aurora.light.accent)
    expect(root.style.getPropertyValue('--warn')).toBe(THEMES.aurora.light.warn)
  })
  it('"system" follows the OS preference', () => {
    expect(applyTheme('system', 'graphite', document, true)).toBe('dark')
    expect(document.documentElement.style.getPropertyValue('--bg')).toBe(THEMES.graphite.dark.bg)
    expect(applyTheme('system', 'graphite', document, false)).toBe('light')
  })
  it('updates the browser chrome colour (the status bar on Android) to the theme ground', () => {
    document.head.innerHTML = '<meta name="theme-color" content="#000000">'
    applyTheme('dark', 'marigold', document, true)
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(THEMES.marigold.dark.bg)
  })
  it('is safe to call repeatedly', () => {
    for (let i = 0; i < 5; i++) applyTheme('dark', 'graphite', document, true)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})

describe('header colour (P1-1b, F9-7, F9-8; R1-11)', () => {
  const modes = ['dark', 'light'] as const
  const all = () => THEME_NAMES.flatMap((t) => modes.flatMap((m) => HEADER_CHOICES.map((c) => ({ t, m, c, fill: headerFill(m, t, c) }))))

  it('Theme default plus the seven colours in F9-8 order; no Plum, Burgundy, old teal or old olive (test 1)', () => {
    expect([...HEADER_CHOICES]).toEqual(['theme', 'inkBlue', 'midnight', 'slateBlue', 'graphiteGrey', 'indigo', 'pineGreen', 'emerald'])
    expect(HEADER_CHOICES.slice(1).map((c) => HEADER_COLORS[c as HeaderColorId].label)).toEqual(['Ink blue', 'Midnight', 'Slate blue', 'Graphite grey', 'Indigo', 'Pine green', 'Emerald'])
    const fills = Object.values(HEADER_COLORS).map((c) => c.fill.toUpperCase())
    for (const banned of ['#4A2C5E', '#6A1F32', '#515908']) expect(fills).not.toContain(banned)
    expect(DEFAULT_HEADER_COLOR).toBe('theme')
    expect(isHeaderColor('emerald')).toBe(true)
    for (const junk of ['plum', 'burgundy', '', 3, null, {}]) expect(isHeaderColor(junk)).toBe(false)
  })

  it('white is 4.5:1 or better on all 48 fills (test 2)', () => {
    const pairs = all()
    expect(pairs).toHaveLength(48)
    for (const p of pairs) expect(contrastRatio(HEADER_INK, p.fill), `${p.t} ${p.m} ${p.c}`).toBeGreaterThanOrEqual(4.5)
  })

  it('the derived label is 4.5:1 or better on its fill for all 48 (test 3)', () => {
    for (const p of all()) expect(contrastRatio(headerLabel(p.fill), p.fill), `${p.t} ${p.m} ${p.c}`).toBeGreaterThanOrEqual(4.5)
    expect(headerLabel('#0B6B5E')).toBe('#CEE1DF')
    // Emerald's label is the lowest: F9-7 says "4.7:1 or better".
    expect(contrastRatio(headerLabel('#0B6B5E'), '#0B6B5E')).toBeGreaterThanOrEqual(4.7)
  })

  it('Theme default follows the theme and mode; a chosen colour is the same in dark and light (test 4)', () => {
    for (const t of THEME_NAMES) for (const m of modes) expect(headerFill(m, t, 'theme')).toBe(HEADER_DEFAULT[t][m])
    for (const c of HEADER_CHOICES.slice(1)) for (const t of THEME_NAMES) expect(headerFill('dark', t, c)).toBe(headerFill('light', t, c))
  })

  it('headerVars gives exactly three variables; buildCssVars is unchanged (test 5)', () => {
    expect(headerVars('dark', 'aurora', 'emerald')).toEqual({ '--header': '#0B6B5E', '--header-ink': '#FFFFFF', '--header-ink-2': '#CEE1DF' })
    for (const t of THEME_NAMES) for (const m of modes) expect(Object.keys(buildCssVars(m, t)).some((k) => k.startsWith('--header'))).toBe(false)
  })

  it('every fill is #RRGGBB (test 6)', () => {
    for (const p of all()) expect(p.fill).toMatch(/^#[0-9A-Fa-f]{6}$/)
  })
})

describe('over-the-limit header (F3-6)', () => {
  it('white and the pink label read at 4.5:1 on the red, dark and light', () => {
    for (const m of ['dark', 'light'] as const) {
      expect(contrastRatio('#FFFFFF', HEADER_OVER[m]), m).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(HEADER_OVER_INK_2, HEADER_OVER[m]), m).toBeGreaterThanOrEqual(4.5)
      expect(headerOverVars(m)).toEqual({ '--header-over': HEADER_OVER[m], '--header-over-ink-2': HEADER_OVER_INK_2 })
    }
    expect(HEADER_INK).toBe('#FFFFFF')
  })
})

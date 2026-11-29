/**
 * Rules that keep the codebase honest, checked by machine.
 *
 *   1. Layering: engine <- lib <- store <- components <- features.
 *      The engine is pure TypeScript with no idea a UI exists; that is what makes
 *      the verified math portable to another framework, platform or product.
 *   2. Design system: the bans from docs/DESIGN-SYSTEM.md, as tests.
 *
 * `npm run build` runs this file first, so a violation fails the build.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { DEFAULT_COLOR_THEME, THEMES, THEME_NAMES, contrastRatio } from './lib/theme'

const SRC = resolve(dirname(fileURLToPath(import.meta.url)))

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? walk(full) : [full]
  })
}

const ALL = walk(SRC)
const isTest = (f: string) => /\.test\.tsx?$/.test(f)
const rel = (f: string) => relative(SRC, f).split(sep).join('/')
const read = (f: string) => readFileSync(f, 'utf8')

/** Drops comments so a word in a comment can't trip a rule. */
function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

function importsOf(file: string): string[] {
  const code = stripComments(read(file))
  const out: string[] = []
  for (const m of code.matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)['"]([^'"]+)['"]/g)) out.push(m[1]!)
  return out
}

// ---------------------------------------------------------------- layering

type Layer = 'engine' | 'lib' | 'store' | 'components' | 'features'
const ALLOWED: Record<Layer, Layer[]> = {
  engine: ['engine'],
  lib: ['engine', 'lib'],
  store: ['engine', 'lib', 'store'],
  components: ['engine', 'lib', 'store', 'components'],
  features: ['engine', 'lib', 'store', 'components', 'features'],
}
const layerOf = (file: string): Layer | null => {
  const top = rel(file).split('/')[0]
  return top && top in ALLOWED ? (top as Layer) : null
}
const THIRD_PARTY_OK: Record<Layer, string[]> = {
  engine: ['decimal.js'],
  lib: ['decimal.js', 'loglevel', '@capacitor/core', '@capacitor/preferences', '@capacitor/local-notifications', '@capacitor/clipboard', '@capacitor/app', '@capacitor/status-bar', '@capacitor/share'],
  store: ['zustand', 'zustand/vanilla', 'decimal.js'],
  components: ['react', 'react-dom', 'zustand', 'react/jsx-runtime'],
  features: ['react', 'react-dom', 'zustand', 'react/jsx-runtime'],
}

describe('layering', () => {
  const layered = ALL.filter((f) => /\.tsx?$/.test(f) && layerOf(f))

  it('finds the source files it is meant to police', () => {
    expect(layered.length).toBeGreaterThan(10)
  })

  for (const file of layered) {
    const layer = layerOf(file)!
    it(`${rel(file)} only imports what ${layer} may`, () => {
      for (const spec of importsOf(file)) {
        if (spec.startsWith('.')) {
          const target = layerOf(resolve(dirname(file), spec) + '.ts') ?? layerOf(resolve(dirname(file), spec, 'index.ts'))
          // Relative paths that leave src/ entirely (e.g. fonts) are not layered code.
          if (!target) continue
          expect(ALLOWED[layer], `${rel(file)} imports "${spec}" (layer: ${target})`).toContain(target)
        } else if (/\.(css|woff2?)$/.test(spec)) {
          continue
        } else {
          // The test runner is allowed in test files only, never in shipped source.
          const allowed = isTest(file) ? [...THIRD_PARTY_OK[layer], 'vitest'] : THIRD_PARTY_OK[layer]
          const ok = allowed.some((p) => spec === p || spec.startsWith(p + '/'))
          expect(ok, `${rel(file)} imports "${spec}", not allowed in ${layer}`).toBe(true)
        }
      }
    })
  }

  it('the engine never touches the browser', () => {
    for (const file of ALL.filter((f) => layerOf(f) === 'engine' && !isTest(f))) {
      const code = stripComments(read(file))
      for (const banned of ['window', 'document', 'localStorage', 'navigator', 'fetch', 'setTimeout']) {
        expect(new RegExp(`\\b${banned}\\b`).test(code), `${rel(file)} uses ${banned}`).toBe(false)
      }
    }
  })
})

// ------------------------------------------------------------ design system

const STYLED = ALL.filter((f) => /\.(tsx?|css)$/.test(f) && !isTest(f) && rel(f) !== 'architecture.test.ts')
const CODE_FOR_DESIGN = (f: string) => stripComments(read(f))

describe('design system (docs/DESIGN-SYSTEM.md)', () => {
  it('has styled files to check', () => {
    // Guards against this suite silently passing because nothing was scanned.
    expect(STYLED.length).toBeGreaterThan(5)
  })

  it('raw colours live only in lib/theme.ts', () => {
    const offenders: string[] = []
    for (const f of STYLED) {
      if (rel(f) === 'lib/theme.ts') continue
      const hits = CODE_FOR_DESIGN(f).match(/#[0-9a-fA-F]{3,8}\b(?![\w-])/g)
      if (hits) offenders.push(`${rel(f)}: ${hits.slice(0, 3).join(', ')}`)
    }
    expect(offenders).toEqual([])
  })

  it('the only raw colours outside lib/theme.ts are index.html\'s first paint, and they are the default theme\'s grounds', () => {
    // index.html must paint a ground before any script runs (no white flash on a cold start), so it cannot read the theme.
    // Its colours are allowed here on one condition: they are exactly the default theme's dark and light grounds, so a
    // fresh install never flashes another colour, and changing the default theme fails this test until index.html follows.
    const html = read(join(SRC, '..', 'index.html'))
    const hexes = [...html.matchAll(/#[0-9A-Fa-f]{6}\b/g)].map((m) => m[0].toUpperCase())
    const grounds = [THEMES[DEFAULT_COLOR_THEME].dark.bg, THEMES[DEFAULT_COLOR_THEME].light.bg].map((h) => h.toUpperCase())
    expect(hexes.length).toBeGreaterThan(0)
    for (const h of hexes) expect(grounds, h).toContain(h)
    expect(html).toContain(`name="theme-color" content="${THEMES[DEFAULT_COLOR_THEME].dark.bg}"`)
  })

  it('the Android launch screen ground is a neutral near-black that sits next to every theme\'s dark ground', () => {
    // The system splash is drawn before any app code, so it cannot know the saved theme. It used to be the default theme's
    // navy, so everyone on Graphite or Marigold (every upgraded install) saw navy, then a jump to black or brown on each
    // launch. A neutral (no hue) ground within 1.1:1 of every theme's dark ground reads as the same dark for all of them.
    const xml = read(join(SRC, '..', 'android', 'app', 'src', 'main', 'res', 'values', 'splash.xml'))
    const hex = /<color name="splash_background">(#[0-9A-Fa-f]{6})<\/color>/.exec(xml)?.[1]
    expect(hex, 'splash_background').toBeDefined()
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex!.slice(i, i + 2), 16))
    expect([g, b], `${hex} has a hue`).toEqual([r, r])
    for (const name of THEME_NAMES) expect(contrastRatio(hex!, THEMES[name].dark.bg), `${hex} against ${name}`).toBeLessThanOrEqual(1.1)
    const styles = read(join(SRC, '..', 'android', 'app', 'src', 'main', 'res', 'values', 'styles.xml'))
    expect(styles).toContain('<item name="windowSplashScreenBackground">@color/splash_background</item>')
  })

  it('dates are formatted for India (DATE_LOCALE), never with the phone locale', () => {
    // Owner decision 2026-11-04: Indian first. See src/lib/dateLocale.ts.
    const bad = ALL.filter((f) => /\.tsx?$/.test(f) && !isTest(f)).filter((f) => /DateTimeFormat\(undefined|toLocale(Date|Time)?String\(\s*\)/.test(stripComments(read(f))))
    expect(bad.map(rel)).toEqual([])
  })

  it('border-radius is only 0 or one of the three tokens (4 / 10 / 20)', () => {
    const bad: string[] = []
    const token = /^(0|var\(--r-(?:sm|md|lg)\))$/
    for (const f of STYLED) {
      const code = CODE_FOR_DESIGN(f)
      const values = [
        ...[...code.matchAll(/border-radius\s*:\s*([^;}\n]+)/g)].map((m) => m[1]!),
        ...[...code.matchAll(/borderRadius\s*:\s*['"`]([^'"`]+)['"`]/g)].map((m) => m[1]!),
      ]
      for (const v of values) {
        const parts = v.trim().replace(/\s*!important/, '').split(/\s+(?![^(]*\))/)
        if (!parts.every((p) => token.test(p))) bad.push(`${rel(f)}: ${v.trim()}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('no uppercase tracked eyebrows', () => {
    const bad = STYLED.filter((f) => /text-transform\s*:\s*uppercase|textTransform\s*:\s*['"`]uppercase/.test(CODE_FOR_DESIGN(f)))
    expect(bad.map(rel)).toEqual([])
  })

  it('letter-spacing is never positive', () => {
    const bad: string[] = []
    for (const f of STYLED) {
      for (const m of CODE_FOR_DESIGN(f).matchAll(/letter-spacing\s*:\s*(-?[\d.]+)/g)) {
        if (parseFloat(m[1]!) > 0) bad.push(`${rel(f)}: ${m[0]}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('no shadows, no gradients, no glass', () => {
    const bad: string[] = []
    for (const f of STYLED) {
      const code = CODE_FOR_DESIGN(f)
      if (/box-shadow\s*:\s*(?!none)/.test(code)) bad.push(`${rel(f)}: box-shadow`)
      if (/(?:linear|radial|conic)-gradient/.test(code)) bad.push(`${rel(f)}: gradient`)
      if (/backdrop-filter/.test(code)) bad.push(`${rel(f)}: backdrop-filter`)
    }
    expect(bad).toEqual([])
  })

  it('every full-screen header is the shared ScreenHeader (docs/DESIGN-SYSTEM.md, Page anatomy)', () => {
    const own = ALL.filter((f) => /\.tsx$/.test(f) && !isTest(f) && rel(f) !== 'components/ScreenHeader.tsx' && /screen__bar/.test(read(f)))
    expect(own.map(rel)).toEqual([])
  })

  it('no native <select>: use PickerSelect (docs/FORMS-AND-SHEETS.md)', () => {
    const bad = ALL.filter((f) => /\.tsx$/.test(f) && !isTest(f) && /<select[\s>]/.test(stripComments(read(f)))).map(rel)
    expect(bad).toEqual([])
  })

  it('the Paste and Copy keys never shrink below their word (they touched their edges at 200% font)', () => {
    expect(CSS.map((f) => CODE_FOR_DESIGN(f)).join('')).toMatch(/\.util__btn\s*\{[^}]*min-width:\s*max-content/)
    expect(CSS.map((f) => CODE_FOR_DESIGN(f)).join('')).toMatch(/\.util__btn\s*\{[^}]*padding:\s*0 var\(--s-3\)/)
  })

  it('no coloured side-stripe borders', () => {
    const bad: string[] = []
    for (const f of STYLED) {
      for (const m of CODE_FOR_DESIGN(f).matchAll(/border-(?:left|right)\s*:\s*(\d+)px/g)) {
        if (parseInt(m[1]!, 10) > 1) bad.push(`${rel(f)}: ${m[0]}`)
      }
    }
    expect(bad).toEqual([])
  })

  // Errors: warn + a warning icon + words, one CSS rule (DESIGN-SYSTEM.md section 3). A new error class styled with alert or
  // negative, or left out of the icon rule, would bring back the three-way split the rule removed.
  const CSS = STYLED.filter((f) => f.endsWith('.css'))
  const rules = (f: string) => [...CODE_FOR_DESIGN(f).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1]!.trim(), body: m[2]! }))
  /** An error line's own selector: a class ending in `error`, or data-tone='error'. Not a state on some other element. */
  const ERROR_LINE = /\.[\w-]*(?:__|-)error\b|\[data-tone=['"]?error['"]?\]/

  it('every error line is coloured warn, and every error class gets the warning icon', () => {
    const iconRule = CSS.flatMap(rules).find((r) => /mask:\s*var\(--icon-warn\)/.test(r.body))
    expect(iconRule, 'the one CSS rule that draws the warning icon').toBeDefined()
    const withIcon = iconRule!.sel.split(',').map((x) => x.trim().replace(/::before$/, ''))
    const bad: string[] = []
    for (const f of CSS) {
      for (const { sel, body } of rules(f)) {
        for (const one of sel.split(',').map((x) => x.trim())) {
          const m = ERROR_LINE.exec(one)
          if (!m || one.endsWith('::before')) continue
          const colour = /(?:^|;|\s)color\s*:\s*([^;]+)/.exec(body)?.[1]?.trim()
          if (colour && colour !== 'var(--warn)') bad.push(`${rel(f)}: ${one} is ${colour}`)
          if (!withIcon.some((w) => w.includes(m[0]))) bad.push(`${rel(f)}: ${one} has no warning icon`)
        }
      }
    }
    expect(bad).toEqual([])
  })

  it('the docs give errors one colour: warn, never alert or negative', () => {
    // DESIGN-SYSTEM 14.2 (the per-calculator recipe) once still said "alert colour" after section 3 changed.
    const DOCS = ['docs/DESIGN-SYSTEM.md', 'docs/FORMS-AND-SHEETS.md', 'docs/UX-GUIDELINES.md', 'docs/FEATURES.md', 'CLAUDE.md']
    const bad: string[] = []
    for (const d of DOCS) {
      read(join(SRC, '..', d)).split('\n').forEach((line, i) => {
        if (/\b(?:errors?|invalid)\b/i.test(line) && /`?\b(?:alert|negative|red)\b`?[- ]colou?r/i.test(line)) bad.push(`${d}:${i + 1}: ${line.trim().slice(0, 90)}`)
      })
    }
    expect(bad).toEqual([])
  })
})

// ---------------------------------------------------------------- budget totals (docs/BUDGET-PLAN.md, money in)

describe('spend totals go through countsAsSpend (lib/budget.ts)', () => {
  const SRC_FILES = ALL.filter((f) => /\.tsx?$/.test(f) && !isTest(f))

  // A new total that skips only `settlement` would count money that came in as spending. Ask the helper instead.
  it('nothing outside lib/budget.ts filters entries with `!x.settlement`', () => {
    const bad: string[] = []
    for (const f of SRC_FILES) {
      if (rel(f) === 'lib/budget.ts') continue
      for (const m of stripComments(read(f)).matchAll(/!\s*[\w.?]+\.settlement\b(?!\s*[=!]==)/g)) bad.push(`${rel(f)}: ${m[0]}`)
    }
    expect(bad).toEqual([])
  })

  // Reading the `income` flag is for deciding what an entry IS (sheet, list row, CSV, saving, loading), not for totals.
  const MAY_READ_INCOME = ['lib/budget.ts', 'lib/csv.ts', 'lib/smsParse.ts', 'store/app.ts', 'store/persistence.ts', 'features/budget/sheets.tsx', 'features/budget/SpendSummary.tsx']
  it("only the known files read an entry's `.income` flag", () => {
    const bad = SRC_FILES.filter((f) => /\be\.income\b|\bexpense\??\.income\b|\bx\.income\b|\bd\.income\b/.test(stripComments(read(f))) && !MAY_READ_INCOME.includes(rel(f)))
    expect(bad.map(rel)).toEqual([])
  })
})

// ---------------------------------------------------------------- modules on/off (docs/THE-PLAN.md, Phase 7)

describe('"Show in the app" switches are read through lib/modules.ts only', () => {
  // A screen that read `settings.modules` itself would hide a tab in one place and forget another.
  // Only the helper, the store (sanitiser, defaults, types) and the tests may mention the field.
  it('no component, feature or App.tsx reads `.modules` or `modules:` directly', () => {
    const screens = ALL.filter((f) => /\.tsx?$/.test(f) && !isTest(f) && (['components', 'features'].includes(rel(f).split('/')[0]!) || rel(f) === 'App.tsx'))
    const bad = screens.filter((f) => /\.modules\b|\bmodules\s*:/.test(stripComments(read(f))))
    expect(bad.map(rel)).toEqual([])
  })
})

// ---------------------------------------------------------------- SMS privacy (docs/SMS-INBOX-PLAN.md section 7)

describe('no message body or sender reaches a log or the console', () => {
  const SHIPPED = ALL.filter((f) => /\.tsx?$/.test(f) && !isTest(f) && rel(f) !== 'architecture.test.ts')
  // Words inside a quoted string are not data, but what is inside a template's ${...} is.
  const NO_STRINGS = (code: string) =>
    code
      .replace(/`(?:\\.|[^`\\])*`/g, (t) => [...t.matchAll(/\$\{([^}]*)\}/g)].map((m) => m[1]).join(' '))
      .replace(/(['"])(?:\\.|(?!\1)[^\\])*\1/g, '""')
  const CALL = /\b(?:console|logger|log|[a-z]*[lL]ogger)\s*\.\s*(?:log|debug|info|warn|error|trace|dir|table)\s*\(/g
  // What would carry a message: its body or sender, or a whole message object.
  const RISKY = /\b(?:body|sender|address|receivedAt|msgs?|messages?|queued|drained|sms\w*|inbox\w*)\b/i

  /** Every `console.x(...)` / `logger.x(...)` call in `code`, with its argument text (balanced brackets, strings blanked). */
  function logCalls(code: string): string[] {
    const clean = NO_STRINGS(code)
    const out: string[] = []
    for (const m of clean.matchAll(CALL)) {
      let depth = 1
      let i = m.index! + m[0].length
      const start = i
      for (; i < clean.length && depth > 0; i++) {
        if (clean[i] === '(') depth++
        else if (clean[i] === ')') depth--
      }
      out.push(clean.slice(start, i - 1))
    }
    return out
  }

  it('the detector sees a call that logs a body, a sender or a message (so this test cannot pass by finding nothing)', () => {
    expect(logCalls('console.log(m.body)').some((a) => RISKY.test(a))).toBe(true)
    expect(logCalls("logger.debug('got one', { sender: m.sender })").some((a) => RISKY.test(a))).toBe(true)
    expect(logCalls('console.warn(`bad ${message}`)').some((a) => RISKY.test(a))).toBe(true)
    expect(logCalls("console.log('hello')").some((a) => RISKY.test(a))).toBe(false)
  })

  it('no file under src (tests aside) passes a body, sender or message to the logger or console', () => {
    const bad: string[] = []
    for (const f of SHIPPED) for (const args of logCalls(stripComments(read(f)))) if (RISKY.test(args)) bad.push(`${rel(f)}: (${args.trim().slice(0, 60)})`)
    expect(bad).toEqual([])
  })

  it('files that handle messages (queue, parser, inbox, scan) do not log at all', () => {
    const HANDLES = /from\s+['"][^'"]*(?:smsQueue|smsParse|\/sms|\/inbox|maskText|smsRuntime)['"]/
    const bad = SHIPPED.filter((f) => HANDLES.test(stripComments(read(f))) || /^lib\/(?:smsQueue|smsParse|sms|inbox|maskText)/.test(rel(f))).filter((f) => logCalls(stripComments(read(f))).length > 0 || /from\s+['"][^'"]*logger['"]/.test(stripComments(read(f))))
    expect(bad.map(rel)).toEqual([])
  })
})

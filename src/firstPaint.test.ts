// @vitest-environment jsdom
// Here, not in lib/theme.test.ts: it reads index.html from disk, and lib tests may not import node:fs (architecture.test.ts).
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { FIRST_PAINT_KEY, THEMES, THEME_NAMES, applyTheme } from './lib/theme'

/**
 * A cold start paints index.html before the app has read its settings (bootStore is async on the phone). Its ground must be
 * the saved theme's, not the default's: someone on Graphite or Marigold otherwise sees navy, then a jump to their own ground,
 * on every launch. applyTheme leaves the resolved grounds in localStorage; a tiny inline script in index.html reads them.
 * This runs the real script from index.html against what applyTheme wrote.
 */
describe('first paint follows the saved theme (index.html)', () => {
  const html = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8')
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n')
  const firstPaint = (systemDark: boolean) => {
    const root = document.documentElement
    root.removeAttribute('style')
    root.dataset.theme = 'dark'
    document.head.innerHTML = '<meta name="theme-color" content="#000000">'
    const mm = window.matchMedia
    window.matchMedia = ((q: string) => ({ matches: q.includes('dark') ? systemDark : !systemDark })) as unknown as typeof window.matchMedia
    try {
      new Function(inline)()
    } finally {
      window.matchMedia = mm
    }
    return { bg: root.style.getPropertyValue('--first-paint'), mode: root.dataset.theme, meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') }
  }

  it('index.html has an inline script that runs before the app, and its stylesheet paints with what it found', () => {
    expect(inline).toContain(FIRST_PAINT_KEY)
    expect(html).toMatch(/var\(--first-paint, #[0-9A-F]{6}\)/i)
    expect(html.indexOf('<script>')).toBeLessThan(html.indexOf('type="module"'))
  })

  for (const name of THEME_NAMES) {
    it(`${name}, dark and light: the next cold start paints its ground and sets the status bar colour`, () => {
      applyTheme('dark', name, document, true)
      expect(firstPaint(false)).toEqual({ bg: THEMES[name].dark.bg, mode: 'dark', meta: THEMES[name].dark.bg })
      applyTheme('light', name, document, true)
      expect(firstPaint(true)).toEqual({ bg: THEMES[name].light.bg, mode: 'light', meta: THEMES[name].light.bg })
    })
  }

  it('"Follow phone" is resolved at the next start, not frozen at what the phone was when it was saved', () => {
    applyTheme('system', 'marigold', document, true)
    expect(firstPaint(false).bg).toBe(THEMES.marigold.light.bg)
    expect(firstPaint(true).bg).toBe(THEMES.marigold.dark.bg)
  })

  it('nothing saved, junk saved, or storage refused: it paints nothing itself and the default stays', () => {
    localStorage.removeItem(FIRST_PAINT_KEY)
    expect(firstPaint(true).bg).toBe('')
    localStorage.setItem(FIRST_PAINT_KEY, '{"pref":"dark","dark":"red;background:url(x)","light":"#FFFFFF"}')
    expect(firstPaint(true).bg).toBe('')
    localStorage.setItem(FIRST_PAINT_KEY, 'not json')
    expect(firstPaint(true).bg).toBe('')
    const get = Storage.prototype.getItem
    Storage.prototype.getItem = () => {
      throw new Error('blocked')
    }
    try {
      expect(firstPaint(true).bg).toBe('')
    } finally {
      Storage.prototype.getItem = get
    }
  })

  it('applyTheme still works when storage refuses the write', () => {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = () => {
      throw new Error('full')
    }
    try {
      expect(applyTheme('dark', 'graphite', document, true)).toBe('dark')
    } finally {
      Storage.prototype.setItem = set
    }
  })
})

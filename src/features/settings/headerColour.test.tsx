// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { SnackBar } from '../../components/SnackBar'
import { applyTheme, contrastRatio, headerFill, headerLabel, HEADER_CHOICES, HEADER_INK, THEME_NAMES } from '../../lib/theme'
import { createAppStore, type AppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { BudgetScreen } from '../budget/BudgetScreen'
import { AppearanceRows } from './Appearance'

/* R2-5: the colour choice in Settings > Appearance (F9-8) and the coloured header block on Budget Home (F3-1). */

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }

let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  host = null
})
const makeStore = () => createAppStore(defaultPersisted(), { now: () => 1, newId: (() => { let n = 0; return () => `id${++n}` })() })
const mount = (store: AppStore, ui: React.ReactNode) => {
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}>{ui}</StoreProvider>))
}
const tiles = () => [...document.querySelectorAll<HTMLButtonElement>('[role="radiogroup"][aria-label="Header colour"] [role="radio"]')]

describe('Appearance: header colour', () => {
  it('offers Theme default and the seven colours, one marked chosen', () => {
    mount(makeStore(), <AppearanceRows />)
    expect(tiles().map((t) => t.textContent)).toEqual(['Theme default', 'Ink blue', 'Midnight', 'Slate blue', 'Graphite grey', 'Indigo', 'Pine green', 'Emerald'])
    expect(tiles().filter((t) => t.getAttribute('aria-checked') === 'true').map((t) => t.textContent)).toEqual(['Theme default'])
  })

  it('the chosen tile has a check mark as well as a colour, and nothing else does', () => {
    mount(makeStore(), <AppearanceRows />)
    const marks = tiles().map((t) => t.querySelector('svg') !== null)
    expect(marks).toEqual([true, false, false, false, false, false, false, false])
    act(() => tiles()[5]!.click())
    expect(tiles().map((t) => t.querySelector('svg') !== null)).toEqual([false, false, false, false, false, true, false, false])
  })

  it('choosing one writes Settings.headerColor at once, offers Undo, and Undo puts it back', () => {
    const store = makeStore()
    mount(store, <><AppearanceRows /><SnackBar /></>)
    act(() => tiles().find((t) => t.textContent === 'Pine green')!.click())
    expect(store.getState().settings.headerColor).toBe('pineGreen')
    expect(tiles().find((t) => t.getAttribute('aria-checked') === 'true')?.textContent).toBe('Pine green')
    expect(store.getState().snack).toMatchObject({ canUndo: true, text: 'Header colour: Pine green' })
    act(() => store.getState().undoRemoval())
    expect(store.getState().settings.headerColor).toBe('theme')
  })

  it('choosing what is already chosen does nothing', () => {
    const store = makeStore()
    mount(store, <AppearanceRows />)
    act(() => tiles()[0]!.click())
    expect(store.getState().snack).toBeNull()
  })
})

describe('applyTheme: header variables', () => {
  it('sets --header, --header-ink and --header-ink-2 from the choice, white text 4.5:1 or better on every theme, mode and choice', () => {
    for (const t of THEME_NAMES) {
      for (const mode of ['dark', 'light'] as const) {
        for (const c of HEADER_CHOICES) {
          applyTheme(mode, t, document, mode === 'dark', c)
          const root = document.documentElement.style
          const fill = headerFill(mode, t, c)
          expect(root.getPropertyValue('--header').toUpperCase()).toBe(fill.toUpperCase())
          expect(root.getPropertyValue('--header-ink').toUpperCase()).toBe(HEADER_INK)
          expect(root.getPropertyValue('--header-ink-2').toUpperCase()).toBe(headerLabel(fill))
          expect(contrastRatio(HEADER_INK, fill)).toBeGreaterThanOrEqual(4.5)
          expect(contrastRatio(headerLabel(fill), fill)).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })
})

describe('Budget Home: coloured header block', () => {
  it('holds the title, Net worth, Search and Notifications (named, 44px class), and the month chip that opens the month menu', () => {
    mount(makeStore(), <BudgetScreen />)
    const block = document.querySelector('.hdrblock')!
    expect(block).not.toBeNull()
    expect(block.querySelector('h1')?.textContent).toBe('Budget')
    for (const name of ['Net worth', 'Search entries', 'Notifications']) {
      const b = block.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)
      expect(b, name).not.toBeNull()
      expect(b!.className).toContain('icon-btn')
    }
    const mo = block.querySelector<HTMLButtonElement>('button[aria-label="Choose month and limits"]')
    expect(mo, 'month chip').not.toBeNull()
    expect(mo!.textContent).toMatch(/\d{4}/)
  })

  it('Net worth opens as its own page with Back, and the Spending / Net worth switch is gone', () => {
    mount(makeStore(), <BudgetScreen />)
    expect(document.querySelector('[role="radiogroup"][aria-label="Budget view"]')).toBeNull()
    act(() => document.querySelector<HTMLButtonElement>('button[aria-label="Net worth"]')!.click())
    const page = document.querySelector('.screen[aria-label="Net worth"]')
    expect(page).not.toBeNull()
    expect(page!.querySelector('button[aria-label="Back"]')).not.toBeNull()
  })
})

// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { createAppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { starterBudget } from '../../store/types'
import { InstrumentForm } from './InstrumentForm'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
Element.prototype.scrollTo ??= function () {}

let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = host = null
})
const mount = (id: string | null = null) => {
  let n = 0
  const store = createAppStore({ ...defaultPersisted(), budget: starterBudget() }, { now: () => new Date(2027, 0, 2, 9).getTime(), newId: () => `id${++n}` })
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><InstrumentForm id={id} initialKind="credit" onClose={() => {}} /></StoreProvider>))
  return store
}
const q = (sel: string) => document.querySelector<HTMLElement>(sel)
const button = (t: string) => [...document.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent?.trim() === t)
const click = (el: Element | null | undefined) => act(() => (el as HTMLElement).click())
vi.mock('../../lib/cardCatalog', async (orig) => {
  const m = await orig<typeof import('../../lib/cardCatalog')>()
  const cards = m.CATALOG_CARDS.map((c) => (c.id === 'hdfc-regalia' ? { ...c, checked: { on: '2026-12-17', url: 'https://www.hdfcbank.com/x' } } : c))
  return { ...m, cardsForBank: (id: string, o = {}) => m.cardsForBank(id, { ...o, from: cards }), cardFor: (b: string, v?: string) => m.cardFor(b, v, cards) }
})

describe('Card picker with a checked list (R4-2)', () => {
  it('offers the card list only once a bank with a checked card is chosen, and picking fills the name and variant', () => {
    mount()
    expect(q('#inst-card')).toBeNull()
    click(q('#inst-bank'))
    click(button('HDFC Bank'))
    expect(q('#inst-card')).not.toBeNull()
    click(q('#inst-card'))
    expect([...document.querySelectorAll('.pickrow, [role="option"], button')].map((b) => b.textContent?.trim())).toContain("My card isn't listed")
    click(button('Regalia'))
    expect((q('#inst-name') as HTMLInputElement).value).toBe('HDFC Regalia')
  })
  it('a bank with no checked card shows the plain name field only', () => {
    mount()
    click(q('#inst-bank'))
    click(button('ICICI Bank'))
    expect(q('#inst-card')).toBeNull()
    expect(q('#inst-name')).not.toBeNull()
  })
})

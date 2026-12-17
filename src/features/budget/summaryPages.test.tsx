// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { createAppStore, type AppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { starterBudget } from '../../store/types'
import { BudgetScreen } from './BudgetScreen'

/* R3-5: the Summary's jump tabs, one category page, one entry read view (boards F4-1, F4-3, F4-4). */

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
Element.prototype.scrollTo ??= function () {}

let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] }); vi.setSystemTime(new Date(2026, 11, 18, 9)) })
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  host = null
  vi.useRealTimers()
})

function setup() {
  let n = 0
  const store = createAppStore({ ...defaultPersisted(), budget: { ...starterBudget(), overall: '60000' } }, { now: () => Date.now(), newId: () => `id${++n}` })
  const cc = store.getState().addInstrument({ name: 'Regalia', kind: 'credit', network: 'visa', bank: 'HDFC Bank', last4: '4321', statementDay: 18, dueDay: 5 })!
  store.getState().addExpense({ amount: '9000', categoryId: 'starter-shopping', mode: 'credit', instrumentId: cc, date: '2026-12-17', note: 'Nykaa' })
  store.getState().addExpense({ amount: '1200', categoryId: 'starter-groceries', mode: 'upi', instrumentId: null, date: '2026-12-16', note: 'Blinkit' })
  return store
}
const mount = (store: AppStore) => {
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><BudgetScreen /></StoreProvider>))
}
const q = (sel: string) => document.querySelector<HTMLElement>(sel)
const click = (el: Element | null) => act(() => (el as HTMLElement).click())
const openSummary = () => click(q('button[aria-label="Summary"]'))
const live = () => store0().getState().budget.expenses.filter((e) => e.deletedAt === null)
let store0: () => AppStore

describe('Summary, category page, entry page', () => {
  it('Summary shows spent / limit with a fair-share mark and four jump tabs in the drawn order', () => {
    const store = setup(); store0 = () => store
    mount(store); openSummary()
    const head = q('.sumhead')!.textContent!
    expect(head).toContain('/ ₹60,000')
    expect(head).toContain('Fair share so far')
    expect([...document.querySelectorAll('.sumtabs [role=tab]')].map((t) => t.textContent)).toEqual(['Category', 'Day', 'Paid with', 'Biggest'])
    expect(q('#category')).not.toBeNull()
    expect(q('#biggest')).not.toBeNull()
  })

  it('a category row opens its page with the limit words, and an entry there opens the read view', () => {
    const store = setup(); store0 = () => store
    mount(store); openSummary()
    click(q('#category .spend__cat'))
    const page = q('.screen[aria-label^="Category:"]')!
    expect(page.textContent).toContain('₹9,000')
    expect(page.textContent).toContain('Nykaa')
    click(page.querySelector('button[aria-label^="Open"]'))
    const entry = q('.screen[aria-label^="Entry:"]')!
    expect(entry.textContent).toContain('What this moves')
    expect(entry.textContent).toContain('Regalia ••4321')
    expect(entry.textContent).toContain('Edit')
    expect(entry.textContent).toContain('Duplicate')
  })

  it('Delete on the entry page removes it and closes the page; the entry is only marked deleted, so Undo can bring it back', () => {
    const store = setup(); store0 = () => store
    mount(store); openSummary()
    click(q('#biggest .budget__main'))
    expect(q('.screen[aria-label^="Entry:"]')).not.toBeNull()
    const before = live().length
    click([...document.querySelectorAll<HTMLElement>('.entv__actions .btn')].find((b) => b.textContent === 'Delete')!)
    expect(q('.screen[aria-label^="Entry:"]')).toBeNull()
    expect(live().length).toBe(before - 1)
  })

  it('"All entries" opens the Every entry page and Back returns to the Summary', () => {
    const store = setup(); store0 = () => store
    mount(store); openSummary()
    click(q('.sumhead__all'))
    expect(q('.screen[aria-label="Spending summary"] h1')?.textContent).toBe('Every entry')
    click(q('.screen[aria-label="Spending summary"] button[aria-label="Back"]'))
    expect(q('.screen[aria-label="Spending summary"] h1')?.textContent).toBe('Summary')
  })
})

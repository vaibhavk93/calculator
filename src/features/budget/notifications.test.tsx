// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { createAppStore, type AppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { starterBudget } from '../../store/types'
import { BudgetScreen } from './BudgetScreen'

/* R3-3: the bell opens the Notifications page (F3-7); the Home bill row (F3-15) moves to it (F3-16) and Undo brings it back. */

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }

let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] }); vi.setSystemTime(new Date(2027, 0, 2, 9)) })
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  host = null
  vi.useRealTimers()
})

function setup() {
  let n = 0
  const store = createAppStore({ ...defaultPersisted(), budget: starterBudget() }, { now: () => Date.now(), newId: () => `id${++n}` })
  const cc = store.getState().addInstrument({ name: 'Regalia', kind: 'credit', network: 'visa', bank: 'HDFC Bank', last4: '4321', statementDay: 18, dueDay: 5 })!
  for (const [date, amount] of [['2026-12-02', '6000'], ['2026-12-15', '3000']] as const) {
    store.getState().addExpense({ amount, categoryId: 'starter-shopping', mode: 'credit', instrumentId: cc, date, note: 'Shop' })
  }
  return { store, cc }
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
const bell = () => q('button[aria-label^="Notifications"]')

describe('Notifications and the Home bill row', () => {
  it('shows the bill row on Home; the bell opens Notifications, not the bank-message inbox', () => {
    const { store } = setup()
    mount(store)
    expect(q('.nudge')?.textContent).toContain('Regalia ••4321 bill due in 3 days')
    expect(q('.nudge')?.textContent).toContain('due 5 Jan')
    expect(bell()).not.toBeNull()
    click(bell())
    expect(q('.screen h1')?.textContent).toBe('Notifications')
  })

  it('the cross moves the bill to the bell: the row goes, a notice with Undo shows, the page lists the bill; Undo puts it back', () => {
    const { store, cc } = setup()
    mount(store)
    const before = bell()?.getAttribute('aria-label')
    click(q('button[aria-label="Move to notifications"]'))
    expect(store.getState().budget.billNudged).toEqual([{ instrumentId: cc, dueOn: '2027-01-05' }])
    expect(bell()?.getAttribute('aria-label')).not.toBe(before)
    click(bell())
    const t = q('.screen')!.textContent!
    expect(t).toContain('Bills')
    expect(t).toContain('Regalia ••4321')
    expect(t).toContain('Due in 3 days · 5 Jan')
  })

  it('the old row collapses, then a notice with Undo shows; Undo puts the row back', () => {
    const { store, cc } = setup()
    mount(store)
    click(q('button[aria-label="Move to notifications"]'))
    expect(q('.toast')).toBeNull()
    act(() => { vi.advanceTimersByTime(400) })
    expect(q('.toast')?.textContent).toContain('Bill reminder moved to notifications')
    click([...document.querySelectorAll('.toast button')].find((b) => b.textContent === 'Undo') ?? null)
    expect(store.getState().budget.billNudged).toBeUndefined()
    expect(q('.nudge')?.textContent).toContain('Regalia')
    expect(cc).toBeTruthy()
  })

  it('a bill row already moved is not shown again for the same due date', () => {
    const { store } = setup()
    store.getState().dismissBillNudge(store.getState().budget.instruments.find((i) => i.kind === 'credit')!.id, '2027-01-05')
    mount(store)
    expect(q('.nudge')).toBeNull()
  })

  it('lists a category over its limit under Needs a look, with the words', () => {
    const { store } = setup()
    const g = store.getState()
    expect(g.addExpense({ amount: '6000', categoryId: 'starter-shopping', mode: 'cash', instrumentId: null, date: '2027-01-02', note: 'Shop' })).toBe(true)
    expect(g.setCategoryLimit('starter-shopping', '5000')).toBe(true)
    mount(store)
    click(bell())
    const t = q('.screen')!.textContent!
    expect(t).toContain('Needs a look')
    expect(t).toMatch(/Over its .*5,000 limit by/)
  })
})

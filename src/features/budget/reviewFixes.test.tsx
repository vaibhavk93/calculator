// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { goBack } from '../../lib/backStack'
import { liveBills } from '../../lib/recurring'
import { createAppStore, type AppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { starterBudget } from '../../store/types'
import { BudgetScreen } from './BudgetScreen'
import { ExpenseSheet } from './sheets'

/* Phase 3 review fixes (2026-12-17): each case is one defect the review found. */

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
Element.prototype.scrollTo ??= function () {}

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
  const store = createAppStore({ ...defaultPersisted(), budget: { ...starterBudget(), overall: '60000' } }, { now: () => Date.now(), newId: () => `id${++n}` })
  const cc = store.getState().addInstrument({ name: 'Regalia', kind: 'credit', network: 'visa', bank: 'HDFC Bank', last4: '4321', statementDay: 18, dueDay: 5 })!
  for (const [date, amount] of [['2026-12-02', '6000'], ['2026-12-15', '3000']] as const) {
    store.getState().addExpense({ amount, categoryId: 'starter-shopping', mode: 'credit', instrumentId: cc, date, note: 'Shop' })
  }
  store.getState().addExpense({ amount: '9000', categoryId: 'starter-shopping', mode: 'cash', instrumentId: null, date: '2027-01-01', note: 'Nykaa' })
  return { store, cc }
}
const mount = (store: AppStore, node = <BudgetScreen />) => {
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}>{node}</StoreProvider>))
}
const q = (sel: string) => document.querySelector<HTMLElement>(sel)
const click = (el: Element | null | undefined) => act(() => (el as HTMLElement).click())
const button = (text: string) => [...document.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent?.trim() === text)
const heading = () => [...document.querySelectorAll('.screen h1')].pop()?.textContent
const setValue = (el: HTMLInputElement, v: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })

describe('Phase 3 review fixes', () => {
  it('an entry deleted from its edit page closes its read page, Back is not swallowed, and Undo does not bring the page back', () => {
    const { store } = setup()
    mount(store)
    click(q('button[aria-label="Summary"]'))
    click(q('#biggest .budget__main'))
    expect(q('.screen[aria-label^="Entry:"]')).not.toBeNull()
    click(button('Edit'))
    click(q('button[aria-label="Delete this expense"]'))
    expect(q('.screen[aria-label^="Entry:"]')).toBeNull()
    act(() => { store.getState().undoRemoval() })
    expect(q('.screen[aria-label^="Entry:"]')).toBeNull()
    expect(heading()).toBe('Summary')
    act(() => { goBack() })
    expect(q('.screen[aria-label="Spending summary"]')).toBeNull()
  })

  it('changing "Every 3 months" on a quarterly bill counts as a change: Back asks before throwing it away', () => {
    const { store } = setup()
    const onClose = vi.fn()
    mount(store, <ExpenseSheet title="Add a bill" startRepeat="quarterly" onClose={onClose} />)
    setValue(q('#exp-every') as HTMLInputElement, '4')
    click(q('.screen button[aria-label="Back"]'))
    expect(onClose).not.toHaveBeenCalled()
    expect(document.body.textContent).toContain('Discard this expense?')
  })

  it('a bill opened from the bell page goes back to it, the tapped row has the focus, and Back again goes Home', () => {
    const { store, cc } = setup()
    store.getState().dismissBillNudge(cc, '2027-01-05')
    mount(store)
    click(q('button[aria-label^="Notifications"]'))
    const row = q('.screen [data-row^="c-"]')!
    const key = row.dataset.row
    click(row)
    expect(heading()).not.toBe('Notifications')
    click([...document.querySelectorAll<HTMLElement>('.screen button[aria-label="Back"]')].pop())
    expect(heading()).toBe('Notifications')
    expect((document.activeElement as HTMLElement | null)?.dataset.row).toBe(key)
    act(() => { goBack() })
    expect(q('.screen[aria-label="Notifications"]')).toBeNull()
  })

  it('a category opened from the bell page goes straight back to it', () => {
    const { store } = setup()
    expect(store.getState().setCategoryLimit('starter-shopping', '5000')).toBe(true)
    mount(store)
    click(q('button[aria-label^="Notifications"]'))
    click(q('.screen [data-row="limit-starter-shopping"]'))
    expect(q('.screen[aria-label^="Category:"]')).not.toBeNull()
    act(() => { goBack() })
    expect(heading()).toBe('Notifications')
    expect((document.activeElement as HTMLElement | null)?.dataset.row).toBe('limit-starter-shopping')
  })

  it('a new entry from the Add page says "Added" with Undo; Undo takes it back off and stops the bill it started', () => {
    const { store } = setup()
    mount(store)
    click(button('Add expense'))
    setValue(q('#exp-amount') as HTMLInputElement, '1200')
    click([...document.querySelectorAll<HTMLElement>('button[role="radio"]')].find((b) => b.textContent === 'Every month'))
    click([...document.querySelectorAll<HTMLElement>('button')].filter((b) => b.textContent?.trim() === 'Add expense').pop()) // the page's footer button
    const made = store.getState().budget.expenses[0]!
    expect(made).toMatchObject({ amount: '1200', deletedAt: null })
    expect(made.recurringId).toBeTruthy()
    expect(store.getState().snack).toMatchObject({ text: 'Added ₹1,200', canUndo: true })
    act(() => { store.getState().undoRemoval() })
    expect(store.getState().budget.expenses.find((e) => e.id === made.id)?.deletedAt).not.toBeNull()
    expect(liveBills(store.getState().budget).some((b) => b.id === made.recurringId)).toBe(false)
  })

  it('Home groups days without a list role, and each day band reads its total', () => {
    const { store } = setup()
    store.getState().addExpense({ amount: '45000', categoryId: null, mode: null, instrumentId: null, date: '2027-01-02', note: 'Salary', income: true })
    mount(store)
    expect(q('.homedays[role="list"]')).toBeNull()
    expect(q('.homedays[role="group"]')).not.toBeNull()
    const bands = [...document.querySelectorAll<HTMLElement>('button.homeday')]
    const today = bands.find((b) => b.textContent?.includes('Today'))!
    expect(today.querySelector('.homeday__total')).toBeNull() // only money in: no ₹0 figure
    expect(today.getAttribute('aria-label')).not.toContain('spent')
    const yesterday = bands.find((b) => b.textContent?.includes('Yesterday'))!
    expect(yesterday.getAttribute('aria-label')).toMatch(/, spent ₹9,000\. See this day$/)
  })
})

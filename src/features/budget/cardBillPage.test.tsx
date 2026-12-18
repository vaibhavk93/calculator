// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import type { BudgetExpense, PayInstrument } from '../../lib/budget'
import { cardBill } from '../../lib/cardBill'
import { createAppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { starterBudget } from '../../store/types'
import { CardBillPage } from './CardBillPage'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
Element.prototype.scrollTo ??= function () {}

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 20, 9) }))
let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = host = null
  vi.useRealTimers()
})

const card: PayInstrument = { id: 'cc', name: 'Tata Neo', kind: 'credit', network: 'visa', bank: 'HDFC', last4: '4412', rewardNote: '', deletedAt: null, statementDay: 18, dueDay: 5, creditLimit: '150000' }
const charge = (date: string, amount: string): BudgetExpense => ({ id: 'c1', date, amount, categoryId: null, mode: 'credit', instrumentId: 'cc', note: '', deletedAt: null })

const mount = () => {
  let k = 0
  const store = createAppStore({ ...defaultPersisted(), budget: { ...starterBudget(), instruments: [card], expenses: [charge('2026-12-10', '9000')] } }, { now: () => new Date(2026, 11, 20, 9).getTime(), newId: () => `id${++k}` })
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><CardBillPage id="cc" onBack={() => {}} onEdit={() => {}} /></StoreProvider>))
  return store
}
const text = () => document.body.textContent ?? ''
const btn = (t: string) => [...document.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent?.includes(t))
const type = (v: string) => {
  const el = document.getElementById('mp-amount') as HTMLInputElement
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  act(() => { set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) })
}
const bill = (s: ReturnType<typeof mount>) => cardBill(s.getState().budget, 'cc', '2026-12-20')!

describe('Card bill page and Mark paid (R4-4)', () => {
  it('shows the bill, the state and a prefilled Mark paid sheet', () => {
    mount()
    expect(text()).toContain('Tata Neo · HDFC · 4412')
    expect(text()).toContain('Upcoming')
    expect(document.querySelector('[data-testid="bill-amount"]')!.textContent).toContain('9,000')
    act(() => btn('Mark paid')!.click())
    expect((document.getElementById('mp-amount') as HTMLInputElement).value).toBe('9000')
  })
  it('a part payment leaves the rest owed with one Undo', () => {
    const s = mount()
    act(() => btn('Mark paid')!.click())
    type('5000')
    expect(text()).toContain('₹4,000 still owed after this')
    act(() => btn('Mark ₹5,000 as paid')!.click())
    expect(bill(s).state).toBe('partPaid')
    expect(bill(s).stillOwed.toString()).toBe('4000')
    expect(text()).toContain('Pay the rest')
  })
  it('more than the bill asks what the extra is; Fees lands owed at 0, Paid ahead keeps credit', () => {
    const s = mount()
    act(() => btn('Mark paid')!.click())
    type('9500')
    act(() => btn('Mark ₹9,500 as paid')!.click())
    expect(text()).toContain('Say what the extra')
    act(() => btn('Fees or interest')!.click())
    act(() => btn('Mark ₹9,500 as paid')!.click())
    expect(s.getState().budget.expenses.filter((e) => e.note === 'Fees or interest')).toHaveLength(1)
    expect(s.getState().budget.expenses.find((e) => e.note === 'Fees or interest')!.date).toBe('2026-12-18')
    expect(bill(s).owed.toString()).toBe('0')
  })
  it('Paid ahead keeps the extra as credit', () => {
    const s = mount()
    act(() => btn('Mark paid')!.click())
    type('9500')
    act(() => btn('Paid ahead')!.click())
    act(() => btn('Mark ₹9,500 as paid')!.click())
    expect(bill(s).owed.toString()).toBe('-500')
  })

  it('Phase 4 review: Mark paid is there when the bill is paid; the box starts empty and the whole payment is paid ahead (no Fees choice)', () => {
    const s = mount()
    act(() => { s.getState().payCardBill({ instrumentId: 'cc', amount: '9000', date: '2026-12-20', paidFrom: null }) })
    expect(text()).toContain('Paid in full')
    act(() => btn('Mark paid')!.click())
    expect((document.getElementById('mp-amount') as HTMLInputElement).value).toBe('')
    type('500')
    expect(text()).not.toContain('Fees or interest')
    expect(text()).toContain('Kept as credit and taken off the next bill.')
    act(() => btn('Mark ₹500 as paid')!.click())
    expect(bill(s).owed.toFixed()).toBe('-500')
  })
  it('Phase 4 review: Undo this payment, then Undo last payment, remove the newest payment', () => {
    const s = mount()
    act(() => { s.getState().payCardBill({ instrumentId: 'cc', amount: '4000', date: '2026-12-19', paidFrom: null }) })
    expect(btn('Undo this payment')).toBeTruthy()
    act(() => { s.getState().payCardBill({ instrumentId: 'cc', amount: '5000', date: '2026-12-20', paidFrom: null }) })
    act(() => btn('Undo last payment')!.click())
    expect(bill(s).state).toBe('partPaid')
    act(() => btn('Undo this payment')!.click())
    expect(bill(s).state).toBe('upcoming')
    expect(btn('Undo this payment')).toBeUndefined()
  })
  it('Phase 4 review: the next reminder is the day it rings (due 5 Jan, 3 days before: 2 Jan), at the Settings time', () => {
    const s = mount()
    act(() => { s.getState().setCardBillReminder('cc', true) })
    expect(text()).toContain('Next reminder: 2 Jan')
  })
})

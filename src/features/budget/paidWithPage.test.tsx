// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import type { BudgetExpense, PayInstrument } from '../../lib/budget'
import { createAppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { starterBudget } from '../../store/types'
import { PaidWithPage } from './PaidWithPage'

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

const inst = (o: Partial<PayInstrument> & Pick<PayInstrument, 'id' | 'name' | 'kind'>): PayInstrument => ({ network: null, bank: 'HDFC', last4: '', rewardNote: '', deletedAt: null, ...o })
const tata = inst({ id: 'cc', name: 'Tata Neo', kind: 'credit', last4: '4412', statementDay: 18, dueDay: 5 })
const savings = inst({ id: 'bk', name: 'HDFC Savings', kind: 'bank', last4: '1234' })
const ex = (id: string, date: string, amount: string, mode: BudgetExpense['mode'], instrumentId: string | null): BudgetExpense => ({ id, date, amount, categoryId: null, mode, instrumentId, note: '', deletedAt: null })

const mount = (instruments: PayInstrument[], expenses: BudgetExpense[], onRecurring = () => {}) => {
  let k = 0
  const store = createAppStore({ ...defaultPersisted(), budget: { ...starterBudget(), instruments, expenses } }, { now: () => new Date(2026, 11, 20, 9).getTime(), newId: () => `id${++k}` })
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><PaidWithPage month="2026-12" onBack={() => {}} onRecurring={onRecurring} /></StoreProvider>))
  return store
}
const text = () => document.body.textContent ?? ''
const btn = (t: string) => [...document.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent?.includes(t))

describe('Paid with page (R4-1)', () => {
  it('groups what paid, with UPI inside the account group and cash apart', () => {
    mount([tata, savings], [ex('1', '2026-12-10', '9000', 'credit', 'cc'), ex('2', '2026-12-11', '300', 'upi', 'bk'), ex('3', '2026-12-12', '100', 'upi', null), ex('4', '2026-12-13', '50', 'cash', null)])
    const t = text()
    expect(document.querySelector('[data-testid="paid-total"]')!.textContent).toContain('9,450')
    for (const g of ['Credit cards', 'Bank account and UPI', 'Cash']) expect(t).toContain(g)
    expect(t).not.toContain('Wallets')
    expect(document.querySelector('section[aria-label="Bank account and UPI"]')!.textContent).toContain('Bank account (default)')
    expect(document.querySelector('section[aria-label="Cash"]')!.textContent).toContain('₹50')
    expect(t).toContain('Cycle closes 18 Jan · due 5 Feb')
  })
  it('lists the Card bills section with due day, and the row opens the bill', () => {
    mount([tata], [ex('1', '2026-12-10', '9000', 'credit', 'cc')])
    expect(text()).toContain('Card bills')
    expect(text()).toContain('Due 5 Jan · in 16 days')
    expect(text()).toContain('₹9,000')
    const row = [...document.querySelectorAll<HTMLElement>('.pw__bill')][0]!
    act(() => row.click())
    expect(document.querySelector('[data-testid="bill-tile"]')).not.toBeNull()
  })
  it('shows a part-paid bill as Part paid with what is left', () => {
    mount([tata], [ex('1', '2026-12-10', '9000', 'credit', 'cc'), { ...ex('2', '2026-12-19', '5000', 'credit', 'cc'), settlement: 'cardBill' }])
    const bill = document.querySelector('.pw__bill')!.textContent!
    expect(bill).toContain('Part paid · ₹5,000 of ₹9,000 · due 5 Jan')
    expect(bill).toContain('₹4,000')
  })
  it('Manage opens Cards and accounts; Recurring is one row away', () => {
    const go = vi.fn()
    mount([tata, savings], [], go)
    act(() => btn('Manage')!.click())
    expect(text()).toContain('Cards and accounts')
    expect(text()).toContain('Bills 18th · due 5th')
    expect(text()).toContain('Always there, cannot be removed')
    act(() => btn('Add a card or account')!.click())
    expect(text()).toContain('Add a card or account')
  })
  it('with nothing added: four chips, no button, cash row; a chip opens the form with that kind', () => {
    mount([], [ex('1', '2026-12-10', '40', 'cash', null)])
    expect(text()).toContain('No cards or accounts added')
    expect(btn('Manage')).toBeUndefined()
    expect(btn('Add a card or account')).toBeUndefined()
    for (const c of ['Credit card', 'Debit card', 'Wallet', 'Bank account']) expect(btn(c)).toBeDefined()
    expect(text()).toContain('1 entry so far')
    act(() => btn('Wallet')!.click())
    expect(text()).toContain('Add wallet')
  })
  it('Recurring row calls the way in', () => {
    const go = vi.fn()
    mount([tata], [], go)
    act(() => btn('See all recurring bills')!.click())
    expect(go).toHaveBeenCalled()
  })
})

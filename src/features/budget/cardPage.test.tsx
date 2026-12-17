// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import type { BudgetExpense, PayInstrument } from '../../lib/budget'
import { createAppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { starterBudget } from '../../store/types'
import { CardPage } from './CardPage'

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

const card = (o: Partial<PayInstrument> = {}): PayInstrument => ({ id: 'cc', name: 'HDFC Regalia', kind: 'credit', network: 'visa', bank: 'HDFC', last4: '4412', rewardNote: '', deletedAt: null, statementDay: 2, dueDay: 5, creditLimit: '150000', ...o })
let n = 0
const charge = (date: string, amount: string): BudgetExpense => ({ id: `c${++n}`, date, amount, categoryId: null, mode: 'credit', instrumentId: 'cc', note: '', deletedAt: null })
const pay = (date: string, amount: string): BudgetExpense => ({ id: `p${++n}`, date, amount, categoryId: null, mode: null, instrumentId: 'cc', note: '', deletedAt: null, settlement: 'cardBill' })

const mount = (expenses: BudgetExpense[], c = card()) => {
  let k = 0
  const store = createAppStore({ ...defaultPersisted(), budget: { ...starterBudget(), instruments: [c], expenses } }, { now: () => new Date(2026, 11, 20, 9).getTime(), newId: () => `id${++k}` })
  const onBack = vi.fn()
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><CardPage id="cc" onBack={onBack} /></StoreProvider>))
  return { store, onBack }
}
const q = (sel: string) => document.querySelector<HTMLElement>(sel)
const text = () => document.body.textContent ?? ''
const click = (el: Element | null | undefined) => act(() => (el as HTMLElement).click())
const row = (t: string) => [...document.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent?.includes(t))

describe('Card page (R4-3)', () => {
  it('shows what is owed all-time, the bill due date, credit used and free', () => {
    mount([charge('2026-12-05', '5000'), pay('2026-12-10', '1000')])
    expect(q('[data-testid="card-owed"]')!.textContent).toContain('4,000')
    expect(q('[data-testid="card-due"]')!.textContent).toBe('5 Jan')
    expect(text()).toContain('of ₹1,50,000 used')
    expect(text()).toContain('₹1,46,000 free')
    expect(text()).toContain('Statement on the 2nd')
    expect(text()).not.toContain('Close this card')
  })
  it('an overpaid card says how much credit it holds', () => {
    mount([charge('2026-11-20', '1000'), pay('2026-12-10', '1500')])
    expect(q('[data-testid="card-owed"]')!.textContent).toContain('500 credit')
  })
  it('paid in full says nothing is due', () => {
    mount([charge('2026-11-20', '1000'), pay('2026-12-10', '1000')])
    expect(q('[data-testid="card-due"]')!.textContent).toBe('Nothing due')
    expect(text()).toContain('Paid in full')
  })
  it('key points appear only with data: last payment yes, recurring no', () => {
    mount([charge('2026-11-20', '5000'), pay('2026-12-10', '1000')])
    expect(text()).toContain('Key points')
    expect(text()).toContain('Last payment')
    expect(text()).toContain('part paid, rest still owed')
    expect(text()).not.toContain('Recurring on this card')
  })
  it('the reminder switch turns the bill reminder on and off, and is blocked without a due day', () => {
    const { store } = mount([charge('2026-11-20', '5000')])
    const sw = () => q('[role="switch"]')!
    expect(sw().getAttribute('aria-checked')).toBe('false')
    click(sw())
    expect(sw().getAttribute('aria-checked')).toBe('true')
    expect(store.getState().reminders.length).toBe(1)
    click(sw())
    expect(sw().getAttribute('aria-checked')).toBe('false')
    act(() => root!.unmount())
    host!.remove()
    mount([], card({ dueDay: null }))
    click(q('[role="switch"]'))
    expect(q('[role="switch"]')!.getAttribute('aria-checked')).toBe('false')
    expect(text()).toContain('Add a due day in Edit details first')
  })
  it('a debit card has no owed or bill, only its spending', () => {
    mount([charge('2026-12-02', '300')], card({ kind: 'debit', creditLimit: null, statementDay: null, dueDay: null }))
    expect(q('[data-testid="card-owed"]')).toBeNull()
    expect(q('[role="switch"]')).toBeNull()
    expect(text()).toContain('See entries')
  })
  it('Delete opens a sheet with what goes and what it owes, then removes the card, leaves the page, and Undo brings it back', () => {
    const { store, onBack } = mount([charge('2026-12-02', '4000')])
    click(row('Delete card or account'))
    expect(text()).toContain('Delete this card?')
    expect(text()).toContain('Bill reminder')
    expect(text()).toContain('Credit limit')
    expect(text()).toContain('1 entry')
    expect(q('[data-testid="delete-owes"]')!.textContent).toContain('4,000')
    expect(text()).not.toMatch(/cannot be undone|can't be undone/i)
    expect(store.getState().budget.instruments[0]!.deletedAt).toBeNull()
    click(q('.sheet__footer .btn--danger') ?? q('.sheet .btn--danger'))
    expect(store.getState().budget.instruments[0]!.deletedAt).not.toBeNull()
    expect(store.getState().budget.expenses[0]!.instrumentId).toBeNull()
    expect(onBack).toHaveBeenCalled()
    act(() => { store.getState().undoRemoval() })
    expect(store.getState().budget.instruments[0]!.deletedAt).toBeNull()
    expect(store.getState().budget.expenses[0]!.instrumentId).toBe('cc')
  })
  it('closing the delete sheet keeps the card', () => {
    const { store, onBack } = mount([])
    click(row('Delete card or account'))
    click(q('button[aria-label^="Close"]') as HTMLElement)
    expect(text()).not.toContain('Delete this card?')
    expect(store.getState().budget.instruments[0]!.deletedAt).toBeNull()
    expect(onBack).not.toHaveBeenCalled()
  })
})

// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import type { BudgetExpense, PayInstrument } from '../../lib/budget'
import { createAppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { starterBudget } from '../../store/types'
import { BillsScreen } from './BillsScreen'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
Element.prototype.scrollTo ??= function () {}

const NOW = new Date(2026, 11, 13, 9).getTime()
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: NOW }))
let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = host = null
  vi.useRealTimers()
})

const card: PayInstrument = { id: 'amz', name: 'Amazon Pay', kind: 'credit', network: null, bank: 'ICICI', last4: '9007', rewardNote: '', deletedAt: null }
const bank: PayInstrument = { id: 'hdfc', name: 'HDFC', kind: 'bank', network: null, bank: 'HDFC', last4: '4412', rewardNote: '', deletedAt: null }
const past = (date: string, amount: string, recurringId: string): BudgetExpense => ({ id: `e${date}${recurringId}`, date, amount, categoryId: null, mode: null, instrumentId: null, note: 'x', deletedAt: null, recurringId })

function mount(seed: (s: ReturnType<typeof createAppStore>) => void = () => {}, expenses: BudgetExpense[] = []) {
  let k = 0
  const store = createAppStore({ ...defaultPersisted(), budget: { ...starterBudget(), instruments: [card, bank], expenses } }, { now: () => NOW, newId: () => `id${++k}` })
  seed(store)
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><BillsScreen month="2026-12" onBack={() => {}} /></StoreProvider>))
  return store
}
const text = () => document.body.textContent ?? ''
const btn = (t: string) => [...document.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent?.trim() === t || b.getAttribute('aria-label') === t)!
const click = (el: Element) => act(() => { (el as HTMLElement).click() })
const type = (id: string, v: string) => {
  const el = document.getElementById(id) as HTMLInputElement
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
const row = (name: string) => [...document.querySelectorAll<HTMLElement>('.rec__row')].find((r) => r.textContent?.includes(name))!
const later = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })

const netflix = { title: 'Netflix', amount: '649', repeat: 'monthly' as const, date: '2026-12-28', remaining: null, categoryId: null, mode: 'credit' as const, instrumentId: 'amz' }
const seedTwo = (s: ReturnType<typeof createAppStore>) => {
  s.getState().addBill(netflix)
  s.getState().addBill({ ...netflix, title: 'Electricity', amount: '2000', date: '2026-12-22', mode: null, instrumentId: null, varies: true })
}

describe('Recurring page (Step 5.1)', () => {
  it('shows the month plan, Coming up in date order with Estimate and In N days, and Already added', () => {
    mount(seedTwo, [past('2026-11-22', '1900', 'x'), { ...past('2026-12-01', '28000', 'rent'), note: 'Rent' }])
    const t = text()
    expect(t).toContain('Planned this month')
    expect(t).toContain('₹28,649')
    expect(t).toContain('₹28,000 added')
    expect(t).toContain('₹649 still to come')
    expect(t).toContain('Coming up')
    expect(t).toContain('In 15 days')
    expect(t).toContain('Amazon Pay card')
    expect(t).toContain('Amount varies')
    expect(t).toContain('Already added')
    expect(t.indexOf('Electricity')).toBeLessThan(t.indexOf('Netflix'))
  })
  it('opens a bill in place with Pause, Edit and Stop and the rhythm', () => {
    mount(seedTwo)
    click(row('Netflix'))
    expect(text()).toContain('Every month on the 28th · Amazon Pay card')
    for (const b of ['Pause Netflix', 'Edit Netflix', 'Stop Netflix']) expect(btn(b)).toBeTruthy()
  })
  it('Pause marks it paused and takes it out of the totals; Resume brings it back with a message', () => {
    const store = mount(seedTwo)
    click(row('Netflix'))
    click(btn('Pause Netflix'))
    expect(text()).toContain('Paused · was due 28 Dec')
    expect(text()).toContain('₹0 still to come')
    expect(store.getState().reminders).toHaveLength(1)
    expect(text()).toContain('No reminder and no entry until you resume')
    click(btn('Resume Netflix'))
    expect(text()).toContain('₹649 still to come')
    expect(store.getState().snack?.text).toBe('Resumed Netflix · next entry 28 Dec')
  })
  it('Stop asks first; Keep it leaves it; Stop removes it, collapses and offers Undo', async () => {
    const store = mount(seedTwo)
    click(row('Netflix'))
    click(btn('Stop Netflix'))
    expect(text()).toContain('Stop Netflix?')
    expect(text()).toContain('Entries already added stay.')
    click(btn('Keep it'))
    expect(store.getState().budget.recurring!.filter((r) => r.deletedAt === null)).toHaveLength(2)
    click(btn('Stop Netflix'))
    click(btn('Stop'))
    expect(store.getState().snack).toMatchObject({ text: 'Stopped "Netflix"', canUndo: true })
    expect(store.getState().budget.recurring!.filter((r) => r.deletedAt === null)).toHaveLength(1)
    await later(340)
    expect(document.querySelector('.rec__group')!.textContent).not.toContain('Netflix')
    act(() => store.getState().undoRemoval())
    expect(text()).toContain('Netflix')
  })
  it('the empty page offers starting points; a chip opens Add with the name filled', () => {
    mount()
    const t = text()
    expect(t).toContain('No recurring bills yet')
    expect(t).toContain('Start with one')
    for (const c of ['Rent', 'EMI', 'Netflix', 'Electricity', 'Insurance', 'Something else']) expect(btn(c)).toBeTruthy()
    click(btn('Electricity'))
    expect((document.getElementById('bill-title') as HTMLInputElement).value).toBe('Electricity')
    expect(document.querySelector('[role="switch"][aria-label="Amount changes each time"]')!.getAttribute('aria-checked')).toBe('true')
  })
})

describe('Add and edit recurring bill pages (Step 5.1)', () => {
  it('says what is missing in words, and adds nothing', () => {
    const store = mount()
    click(btn('Add a recurring bill'))
    type('bill-date', '2026-12-12')
    click(btn('Add recurring bill'))
    const t = text()
    expect(t).toContain('Enter an amount')
    expect(t).toContain('Give it a name')
    expect(t).toContain('Choose today or a later date')
    expect(store.getState().budget.recurring ?? []).toHaveLength(0)
  })
  it('adds a bill from the page: rhythm, date, ends after N, and shows the next entry and last payment', () => {
    const store = mount()
    click(btn('Add a recurring bill'))
    type('bill-amount', '649')
    type('bill-title', 'Netflix')
    type('bill-date', '2026-12-28')
    expect(document.querySelector('[data-testid="next-entry"]')!.textContent).toBe('28 Dec · ₹649')
    click(btn('Amazon Pay ••9007'))
    click(btn('After N payments'))
    type('bill-left', '12')
    expect(text()).toContain('Last payment 28 Nov 2027')
    click(btn('Add recurring bill'))
    const b = store.getState().budget.recurring![0]!
    expect(b).toMatchObject({ title: 'Netflix', amount: '649', repeat: 'monthly', remaining: 12, instrumentId: 'amz', mode: 'credit' })
    expect(store.getState().snack?.text).toBe('Added Netflix · next entry 28 Dec')
    expect(document.getElementById('bill-title')).toBeNull()
    expect(text()).toContain('Netflix')
  })
  it('Another rhythm asks for N and a unit and refuses a bad N', () => {
    const store = mount()
    click(btn('Add a recurring bill'))
    type('bill-amount', '100')
    type('bill-title', 'Gym')
    click(btn('Another rhythm…'))
    click(btn('Days'))
    type('bill-every', '0')
    click(btn('Add recurring bill'))
    expect(text()).toContain('Use a whole number from 1 to 365')
    click(btn('Weeks'))
    type('bill-every', '3')
    click(btn('Add recurring bill'))
    expect(store.getState().budget.recurring![0]).toMatchObject({ repeat: 'custom', every: { n: 3, unit: 'week' } })
  })
  it('Edit starts from the bill, keeps entries, and saves changes from the next entry', () => {
    const store = mount(seedTwo)
    click(row('Netflix'))
    click(btn('Edit Netflix'))
    expect((document.getElementById('bill-title') as HTMLInputElement).value).toBe('Netflix')
    expect((document.getElementById('bill-amount') as HTMLInputElement).value).toBe('649')
    expect(text()).toContain('Changes apply from the next entry. Entries already added stay.')
    type('bill-amount', '799')
    click(btn('Save'))
    expect(store.getState().budget.recurring!.find((r) => r.title === 'Netflix')!.amount).toBe('799')
    expect(document.getElementById('bill-title')).toBeNull()
  })
  it('Edit of a paused bill has no date to change', () => {
    mount(seedTwo)
    click(row('Netflix'))
    click(btn('Pause Netflix'))
    click(btn('Edit Netflix'))
    expect(document.getElementById('bill-date')).toBeNull()
    expect(text()).toContain('Resume the bill to pick its next due date.')
  })
  it('focus never drops to the page around Stop: asking goes to Keep it, Keep it back to the bill, Stop to the next bill (review fix)', () => {
    mount(seedTwo)
    click(row('Electricity'))
    click(btn('Stop Electricity'))
    expect(document.activeElement?.textContent).toBe('Keep it')
    click(btn('Keep it'))
    expect(document.activeElement).toBe(row('Electricity'))
    click(btn('Stop Electricity'))
    click(btn('Stop'))
    expect(document.activeElement).toBe(row('Netflix'))
  })
  it('the payments count points at its message only while there is one (review fix)', () => {
    mount((st) => st.getState().addBill({ ...netflix, remaining: 3 }))
    click(row('Netflix'))
    click(btn('Edit Netflix'))
    const left = document.getElementById('bill-left')!
    expect(left.getAttribute('aria-describedby')).toBeNull()
    type('bill-left', '0')
    expect(left.getAttribute('aria-describedby')).toBe('bill-left-msg')
    expect(document.getElementById('bill-left-msg')).not.toBeNull()
  })
})

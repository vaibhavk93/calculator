// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { createAppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { starterBudget } from '../../store/types'
import type { Candidate } from '../../lib/smsParse'
import type { InboxItem } from '../../lib/inbox'
import { payeeKey } from '../../lib/payeeKey'
import { ReviewPaymentsPage } from './ReviewPaymentsPage'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
Element.prototype.scrollTo ??= function () {}

const NOW = new Date(2026, 11, 14, 12).getTime()
beforeEach(() => vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: NOW }))
let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = host = null
  vi.useRealTimers()
  localStorage.clear()
})

const cand = (id: string, o: Partial<Candidate> = {}): Candidate => ({ id, date: '2026-12-14', amount: '180', merchant: 'Ramesh K', kind: 'spend', mode: 'upi', instrumentId: null, bank: 'HDFC', last4: '4412', source: null, categoryId: null, duplicateOfExisting: false, nature: 'spend', mergedFrom: 1, ...o }) as Candidate

const mount = (queue: Candidate[], onClose = () => {}, prep?: (store: ReturnType<typeof createAppStore>) => void) => {
  const b = starterBudget()
  const data = defaultPersisted()
  const card = { id: 'card1', name: 'HDFC Regalia', kind: 'credit' as const, bank: 'HDFC', last4: '4412', deletedAt: null }
  const store = createAppStore({ ...data, budget: { ...b, instruments: [card as never] } }, { now: () => NOW, newId: (() => { let k = 0; return () => `id${++k}` })() })
  prep?.(store)
  host = document.createElement('div')
  host.className = 'app'
  const body = document.createElement('div')
  body.className = 'app__body'
  host.appendChild(body)
  document.body.appendChild(host)
  root = createRoot(body)
  act(() => root!.render(<StoreProvider store={store}><ReviewPaymentsPage queue={queue} onClose={onClose} /></StoreProvider>))
  return store
}
const text = () => (document.body.textContent ?? '').replace(/\s+/g, ' ')
const btn = (t: string) => [...document.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent?.trim() === t)
const click = (t: string) => act(() => { btn(t)!.click() })

describe('Review payments (Step 5.3)', () => {
  it('shows progress, adds one payment with the chosen category, Skip changes nothing, ends on All reviewed', () => {
    const store = mount([cand('p1'), cand('p2', { merchant: 'Kiran', amount: '50' })])
    expect(text()).toContain('1 of 2')
    expect(text()).toContain('Who is this?')
    const food = store.getState().budget.categories.find((c) => c.name === 'Food')!
    click('Food')
    click('Add')
    expect(store.getState().budget.expenses).toHaveLength(1)
    expect(store.getState().budget.expenses[0]!.categoryId).toBe(food.id)
    expect(text()).toContain('2 of 2')
    click('Skip')
    expect(store.getState().budget.expenses).toHaveLength(1)
    expect(store.getState().budget.smsSeen ?? []).not.toContain('p2')
    expect(text()).toContain('2 reviewed')
    expect(text()).toContain('Skipped')
    expect(btn('Review the 1 skipped')).toBeDefined()
  })

  it('Undo takes the added entry back and returns to that payment', () => {
    const store = mount([cand('p1'), cand('p2')])
    click('Add')
    expect(store.getState().budget.expenses).toHaveLength(1)
    click('Undo')
    expect(store.getState().budget.expenses).toHaveLength(0)
    expect(text()).toContain('1 of 2')
  })

  it('money in is offered, never added by itself; Not money remembers it and adds nothing', () => {
    const store = mount([cand('in1', { direction: 'in', nature: 'ownMoney', txn: 'refund', merchant: 'Myntra', amount: '899' })])
    expect(text()).toContain('What is this?')
    expect(btn('Add refund')).toBeDefined()
    expect(store.getState().budget.expenses).toHaveLength(0)
    click('Not money')
    expect(store.getState().budget.expenses).toHaveLength(0)
    expect(store.getState().budget.smsSeen).toContain('in1')
    click('Undo')
    expect(store.getState().budget.smsSeen ?? []).not.toContain('in1')
  })

  it('Add refund saves a refund entry; Add income saves income', () => {
    const store = mount([cand('in1', { direction: 'in', nature: 'ownMoney', txn: 'refund', merchant: 'Myntra', amount: '899' }), cand('in2', { direction: 'in', nature: 'ownMoney', txn: 'income', merchant: 'Acme', amount: '500' })])
    click('Add refund')
    expect(store.getState().budget.expenses[0]!.refund).toBe(true)
    expect(btn('Add income')).toBeDefined()
    click('Add income')
    expect(store.getState().budget.expenses[0]!.income).toBe(true)
  })

  it('a card bill opens Mark paid on its card and pays through payCardBill once', () => {
    const store = mount([cand('b1', { kind: 'cardBill', merchant: '', amount: '12400', instrumentId: null })])
    expect(text()).toContain('HDFC Regalia')
    expect(text()).toContain('Bill paid, not an expense')
    click('Mark bill paid')
    expect(document.body.textContent).toContain('Mark bill as paid')
    const amount = document.getElementById('mp-amount') as HTMLInputElement
    expect(amount.value).toBe('12400')
    click('Mark ₹12,400 as paid')
    const settled = store.getState().budget.expenses.filter((e) => e.settlement === 'cardBill')
    expect(settled).toHaveLength(1)
    expect(store.getState().budget.smsSeen).toContain('b1')
    expect(text()).toContain('1 reviewed')
    expect(text()).toContain('Bill paid')
  })

  it('Not an expense offers to ignore the sender too: nothing is ignored until a chip is chosen, and the offer goes with the next answer', () => {
    const store = mount([cand('p1', { sender: 'HDFCBK' }), cand('p2')])
    click('Not an expense')
    expect(text()).toContain('Also ignore future messages from')
    expect(store.getState().settings.smsIgnored).toEqual([])
    expect(btn('This payee only')!.getAttribute('aria-pressed')).toBe('true')
    click('HDFCBK')
    expect(store.getState().settings.smsIgnored.map((r) => r.key)).toEqual(['sender:HDFCBK'])
    expect(btn('HDFCBK')!.getAttribute('aria-pressed')).toBe('true')
    click('This payee only')
    expect(store.getState().settings.smsIgnored).toEqual([])
    click('HDFCBK')
    click('Skip')
    expect(text()).not.toContain('Also ignore future messages from')
    expect(store.getState().settings.smsIgnored).toHaveLength(1)
  })

  it('no offer when the message has no bank-style sender', () => {
    mount([cand('p1'), cand('p2')])
    click('Not an expense')
    expect(text()).not.toContain('Also ignore future messages from')
  })
})

const waiting = (id: string, o: Partial<InboxItem> = {}): InboxItem => ({ id, date: '2026-12-13', amount: '75.00', merchant: 'Shop', kind: 'spend', mode: 'upi', instrumentId: null, last4: '4412', bank: 'HDFC Bank', sender: 'HDFCBK', categoryId: null, why: '', person: false, status: 'pending', at: NOW, ...o })
const withWaiting = (store: ReturnType<typeof createAppStore>) => store.getState().commitDrain({ items: [waiting('w1'), waiting('w2', { sender: 'ICICIB', bank: 'ICICI Bank', last4: '9999' })], entries: [], seen: [], ackIds: [], held: 0 })
const inboxIds = (store: ReturnType<typeof createAppStore>) => (store.getState().budget.inbox ?? []).map((i) => i.id).sort()

describe('Phase 5 review fixes', () => {
  it('ignoring the sender, then "This payee only", puts back the waiting payments it cleared; no second Undo', () => {
    const store = mount([cand('p1', { sender: 'HDFCBK' }), cand('p2')], undefined, withWaiting)
    click('Not an expense')
    click('HDFCBK')
    expect(inboxIds(store)).toEqual(['w2'])
    expect(store.getState().snack).toBeNull()
    click('This payee only')
    expect(store.getState().settings.smsIgnored).toEqual([])
    expect(inboxIds(store)).toEqual(['w1', 'w2'])
  })

  it('the page Undo after moving on still stops ignoring the sender and puts the waiting payments back', () => {
    const store = mount([cand('p1', { sender: 'HDFCBK' }), cand('p2'), cand('p3')], undefined, withWaiting)
    click('Not an expense')
    click('HDFCBK')
    click('Skip')
    expect(store.getState().settings.smsIgnored).toHaveLength(1)
    click('Undo')
    expect(store.getState().settings.smsIgnored).toEqual([])
    expect(inboxIds(store)).toEqual(['w1', 'w2'])
    expect(store.getState().budget.smsSeen ?? []).not.toContain('p1')
  })

  it('"Mark as my own" is undone in full by the one page Undo: the payee is not learned as your own', () => {
    const store = mount([cand('p1', { merchant: 'Vaibhav K' }), cand('p2')])
    click('My own account')
    click('Mark as my own')
    const key = payeeKey('Vaibhav K')!
    expect((store.getState().budget.payeeKinds ?? []).some((k) => k.key === key)).toBe(true)
    expect(store.getState().snack).toBeNull()
    click('Undo')
    expect((store.getState().budget.payeeKinds ?? []).some((k) => k.key === key)).toBe(false)
    expect(store.getState().budget.smsSeen ?? []).not.toContain('p1')
  })

  it('a card bill naming a card that is not saved is never paid against the only saved card', () => {
    mount([cand('b1', { kind: 'cardBill', merchant: '', amount: '12400', instrumentId: null, last4: '1234' })])
    expect(text()).toContain('Pick the card')
    expect((btn('Mark bill paid') as HTMLButtonElement).disabled).toBe(true)
    click('HDFC Regalia ••4412')
    expect((btn('Mark bill paid') as HTMLButtonElement).disabled).toBe(false)
  })

  it('digits of your own saved bank account name no card: the only saved card is still offered', () => {
    mount([cand('b1', { kind: 'cardBill', merchant: '', amount: '12400', instrumentId: null, last4: '1234' })], undefined, (st) => {
      const b = st.getState().budget
      st.setState({ budget: { ...b, instruments: [...b.instruments, { id: 'bank1', name: 'HDFC', kind: 'bank', bank: 'HDFC', last4: '1234', deletedAt: null } as never] } })
    })
    expect(text()).not.toContain('Pick the card')
    expect((btn('Mark bill paid') as HTMLButtonElement).disabled).toBe(false)
  })

  it('Undo of a bill paid from Review brings the message back and does not count it as paid', () => {
    const store = mount([cand('b1', { kind: 'cardBill', merchant: '', amount: '12400', instrumentId: null })])
    click('Mark bill paid')
    click('Mark ₹12,400 as paid')
    expect(store.getState().budget.smsSeen).toContain('b1')
    act(() => store.getState().undoRemoval())
    expect(store.getState().budget.expenses.filter((e) => e.settlement === 'cardBill' && e.deletedAt === null)).toHaveLength(0)
    expect(store.getState().budget.smsSeen ?? []).not.toContain('b1')
    expect(text()).not.toContain('Bill paid')
  })

  it('a category chosen for a shop is learned; Undo forgets it again; a person is never learned', () => {
    const store = mount([cand('p1', { merchant: 'Blinkit' }), cand('p2', { merchant: 'Ramesh K' })])
    const food = store.getState().budget.categories.find((c) => c.name === 'Food')!
    click('Shop')
    click('Food')
    click('Add')
    expect(store.getState().budget.learned ?? []).toEqual([expect.objectContaining({ key: payeeKey('Blinkit'), categoryId: food.id })])
    click('Undo')
    expect(store.getState().budget.learned ?? []).toEqual([])
    click('Food')
    click('Add')
    click('Person')
    click('Food')
    click('Add')
    expect((store.getState().budget.learned ?? []).map((l) => l.key)).toEqual([payeeKey('Blinkit')])
  })

  it('the progress bar says the same number the screen shows', () => {
    mount([cand('p1'), cand('p2')])
    expect(document.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe('1')
  })

  it('"+ New" category opens the category picker, not a form sheet, and picks what was added', () => {
    const store = mount([cand('p1', { merchant: 'Blinkit' })])
    click('+ New')
    expect(document.querySelector('[role="listbox"][aria-label="Category"]')).not.toBeNull()
    const input = document.getElementById('pick-add-name') as HTMLInputElement
    act(() => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Snacks'); input.dispatchEvent(new Event('input', { bubbles: true })) })
    act(() => { input.form!.requestSubmit() })
    const made = store.getState().budget.categories.find((c) => c.name === 'Snacks')!
    expect(made).toBeDefined()
    expect(btn('Snacks')!.getAttribute('aria-pressed') ?? btn('Snacks')!.getAttribute('aria-checked')).toBe('true')
  })
})

import { describe, expect, it } from 'vitest'
import { createAppStore } from './app'
import { CURRENT_SCHEMA, defaultPersisted, migrate, sanitizeBudget } from './persistence'
import { starterBudget } from './types'
import { cardCostIn, isCostCategory, netWorthCardBills, summarise, type BudgetExpense, type InstrumentDraft } from '../lib/budget'
import { cardBill } from '../lib/cardBill'
import type { InboxItem } from '../lib/inbox'
import { planNotifications } from '../lib/notifications'

/**
 * R1-3 payCardBill, the reminder that moves on, and the B1 lead (design: docs/budget/r1-phase2-card-bills-design.md section 7).
 * Fixture: "Regalia" ••4321, statement day 18, due day 5, bill reminder on (09:00); charges 6,000 on 2 Dec and 3,000 on 15 Dec;
 * today 20 Dec 2026. So the bill is 9,000, due 5 Jan, and the reminder is on 5 Jan.
 */
const at = (y: number, m: number, d: number, h = 9, mi = 0) => new Date(y, m - 1, d, h, mi).getTime()
const day = (ts: number) => `${new Date(ts).getFullYear()}-${String(new Date(ts).getMonth() + 1).padStart(2, '0')}-${String(new Date(ts).getDate()).padStart(2, '0')}`
const money = (a: string) => `₹${a}`

function setup(o: { now?: number; card?: Partial<InstrumentDraft>; charges?: [string, string][]; reminder?: boolean; settings?: Partial<ReturnType<typeof defaultPersisted>['settings']> } = {}) {
  let t = o.now ?? at(2026, 12, 20)
  let n = 0
  const base = defaultPersisted()
  const store = createAppStore({ ...base, settings: { ...base.settings, ...o.settings }, budget: starterBudget() }, { now: () => t, newId: () => `id${++n}` })
  const get = store.getState
  const cc = get().addInstrument({ name: 'Regalia', kind: 'credit', network: 'visa', bank: 'HDFC', last4: '4321', statementDay: 18, dueDay: 5, ...o.card })!
  for (const [date, amount] of o.charges ?? [['2026-12-02', '6000'], ['2026-12-15', '3000']]) {
    expect(get().addExpense({ amount, categoryId: 'starter-shopping', mode: 'credit', instrumentId: cc, date, note: 'Shop' })).toBe(true)
  }
  if (o.reminder !== false) get().setCardBillReminder(cc, true)
  const rem = () => get().reminders.find((r) => r.cardId === get().budget.recurring?.find((i) => i.instrumentId === cc && i.deletedAt === null)?.cardId)
  const helper = () => get().cards.find((c) => c.id === rem()?.cardId)
  const bill = () => cardBill(get().budget, cc, day(t))!
  const payments = () => get().budget.expenses.filter((e) => e.settlement === 'cardBill' && e.deletedAt === null)
  return { store, get, cc, rem, helper, bill, payments, setNow: (ms: number) => (t = ms), now: () => t }
}
const P = (instrumentId: string, amount: string, date = '2026-12-20', o: object = {}) => ({ instrumentId, amount, date, ...o })
const msg = (o: Partial<InboxItem> = {}): InboxItem => ({ id: 'm1', date: '2026-12-21', amount: '9000', merchant: '', kind: 'cardBill', mode: null, instrumentId: null, last4: '4321', bank: 'HDFC', categoryId: null, why: '', person: false, status: 'pending', at: 0, ...o })

describe('D2 rows (17-card-bill-flow.md section 8), store side', () => {
  it('the fixture: reminder on 5 Jan at 09:00, 3 days before', () => {
    const { rem, bill } = setup()
    expect(rem()).toMatchObject({ dueAt: at(2027, 1, 5), leadDays: 3 })
    expect(bill().state).toBe('upcoming')
  })

  it('1 paid in one go: one entry, no spending change, reminder moves to 5 Feb with its lead and one history line', () => {
    const { get, cc, rem, helper } = setup()
    const before = summarise(get().budget, '2026-12')
    const count = get().budget.expenses.length
    const r = get().payCardBill(P(cc, '9000'))
    expect(r.ok).toBe(true)
    expect(get().budget.expenses).toHaveLength(count + 1)
    const e = get().budget.expenses[0]!
    expect(e).toMatchObject({ settlement: 'cardBill', instrumentId: cc, categoryId: null, mode: null, date: '2026-12-20', amount: '9000', deletedAt: null })
    expect(r.ok && r.entryId).toBe(e.id)
    const after = summarise(get().budget, '2026-12')
    expect([after.spent.toFixed(), after.lines.map((l) => l.spent.toFixed())]).toEqual([before.spent.toFixed(), before.lines.map((l) => l.spent.toFixed())])
    expect(rem()).toMatchObject({ dueAt: at(2027, 2, 5), leadDays: 3 })
    expect(rem()!.history).toHaveLength(1)
    expect(rem()!.history[0]!.amount).toBe('9000')
    expect(helper()!.summary).toBe('Due 5 Feb 2027 · monthly')
    expect(get().snack).toMatchObject({ text: 'Bill paid. Next due 5 Feb', canUndo: true })
  })

  it('R4-4 fees: the extra becomes one charge on the card dated the statement day; one Undo takes both back', () => {
    const { get, cc, bill } = setup()
    const before = get().budget.expenses.length
    const r = get().payCardBill(P(cc, '9500', '2026-12-20', { fees: { amount: '500', date: '2026-12-18' } }))
    expect(r.ok).toBe(true)
    expect(get().budget.expenses.length).toBe(before + 2)
    expect(get().budget.expenses.find((e) => e.note === 'Fees or interest')).toMatchObject({ amount: '500', date: '2026-12-18', mode: 'credit', instrumentId: cc })
    expect(bill()!.owed.toFixed()).toBe('0')
    get().undoRemoval()
    expect(get().budget.expenses.length).toBe(before)
  })

  it('2 part payment: reminder stays on 5 Jan and still rings on 2 Jan 09:00', () => {
    const { get, cc, rem } = setup()
    get().payCardBill(P(cc, '4000'))
    expect(rem()!.dueAt).toBe(at(2027, 1, 5))
    expect(rem()!.history).toEqual([])
    const plan = planNotifications(get().reminders, get().cards, at(2026, 12, 20), money, get().settings.reminderTime)
    expect(plan.map((p) => p.at)).toEqual([at(2027, 1, 2)])
    expect(get().snack!.text).toBe('Part paid. ₹5,000 still owed')
  })

  it('3 paid in two payments: the second moves the reminder; its Undo puts it back exactly, part paid again', () => {
    const { get, cc, rem, bill, payments, setNow } = setup()
    get().payCardBill(P(cc, '4000'))
    const first = rem()!
    expect(first.dueAt).toBe(at(2027, 1, 5))
    setNow(at(2026, 12, 28))
    get().payCardBill(P(cc, '5000', '2026-12-28'))
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
    expect(payments()).toHaveLength(2)
    get().undoRemoval()
    expect(payments().map((e) => e.amount)).toEqual(['4000'])
    expect(bill().state).toBe('partPaid')
    expect(rem()).toBe(first)
  })

  it('4 more than the bill: the card leaves Net worth; the snackbar says the extra comes off the next bill', () => {
    const { get, cc, bill } = setup()
    get().payCardBill(P(cc, '9500'))
    expect(netWorthCardBills(get().budget).map((l) => l.instrumentId)).not.toContain(cc)
    expect(bill().credit.toFixed()).toBe('500')
    expect(get().snack!.text).toBe('Bill paid. ₹500 taken off the next bill')
  })

  it('5 paid before the cycle closes: dated the day paid; the reminder for 5 Jan stays (the 18 Dec bill is not paid yet)', () => {
    const s = setup({ now: at(2026, 12, 10), charges: [['2026-12-02', '5000']] })
    expect(s.rem()!.dueAt).toBe(at(2027, 1, 5))
    s.get().payCardBill(P(s.cc, '5000', '2026-12-10'))
    expect(s.payments()[0]!.date).toBe('2026-12-10')
    expect(s.rem()!.dueAt).toBe(at(2027, 1, 5))
    expect(s.get().snack!.text).toBe('Payment added')
    s.get().addExpense({ amount: '2000', categoryId: null, mode: 'credit', instrumentId: s.cc, date: '2026-12-15', note: '' })
    s.setNow(at(2026, 12, 20))
    expect(s.bill()).toMatchObject({ state: 'upcoming' })
    expect(s.bill().bill.toFixed()).toBe('2000')
  })

  it('6 paid from cash, a bank account or a debit card is kept; a credit card, a removed account or an unknown id is refused', () => {
    const { get, cc, payments } = setup()
    const bank = get().addInstrument({ name: 'Salary', kind: 'bank' })!
    const debit = get().addInstrument({ name: 'Debit', kind: 'debit', network: 'visa' })!
    const other = get().addInstrument({ name: 'Other card', kind: 'credit', network: 'visa' })!
    const gone = get().addInstrument({ name: 'Old', kind: 'bank' })!
    get().deleteInstrument(gone)
    get().payCardBill(P(cc, '100', '2026-12-20', { paidFrom: 'cash' }))
    get().payCardBill(P(cc, '200', '2026-12-20', { paidFrom: bank }))
    get().payCardBill(P(cc, '300', '2026-12-20', { paidFrom: debit }))
    get().payCardBill(P(cc, '400', '2026-12-20', { paidFrom: null }))
    expect(payments().map((e) => [e.amount, e.paidFrom])).toEqual([['400', undefined], ['300', debit], ['200', bank], ['100', 'cash']])
    expect(payments()[0]).not.toHaveProperty('paidFrom')
    const count = get().budget.expenses.length
    expect(get().payCardBill(P(cc, '500', '2026-12-20', { paidFrom: other }))).toEqual({ ok: false, error: 'Pick a bank account, debit card, wallet or Cash' })
    expect(get().payCardBill(P(cc, '500', '2026-12-20', { paidFrom: gone }))).toEqual({ ok: false, error: 'That account was removed' })
    expect(get().payCardBill(P(cc, '500', '2026-12-20', { paidFrom: 'nope' }))).toEqual({ ok: false, error: 'That account was removed' })
    expect(get().notice!.text).toBe('That account was removed')
    expect(get().budget.expenses).toHaveLength(count)
  })

  it('7 Undo drops the entry, puts the bank message back to pending, and restores the reminder and its card exactly', () => {
    const { get, cc, rem, helper, store } = setup()
    store.setState({ budget: { ...get().budget, inbox: [msg()] } })
    const r0 = rem()
    const h0 = helper()
    const expenses0 = get().budget.expenses
    const inbox0 = get().budget.inbox
    get().payCardBill(P(cc, '9000'))
    expect(get().budget.inbox![0]).toMatchObject({ status: 'approved', entryId: get().budget.expenses[0]!.id })
    get().undoRemoval()
    expect(get().budget.expenses).toEqual(expenses0)
    expect(get().budget.inbox).toEqual(inbox0)
    expect(rem()).toBe(r0)
    expect(helper()).toBe(h0)
  })

  it('7 Undo after a snooze lets the rule decide, so the snooze is not overwritten', () => {
    const { get, cc, rem } = setup()
    get().payCardBill(P(cc, '9000'))
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
    const snack = get().snack
    get().snooze(rem()!.id, 3) // 8 Feb
    expect(get().snack).toBe(snack)
    get().undoRemoval()
    // Unpaid again, the reminder had been moved on past the next due, and 5 Jan is still ahead: back to 5 Jan.
    expect(rem()!.dueAt).toBe(at(2027, 1, 5))
    expect(rem()!.history).toHaveLength(1) // the snoozed object is not swapped for the old one: the rule moved it
  })

  it('7 removing the payment later moves the reminder back while the due date is ahead; its Undo moves it on again', () => {
    const { get, cc, rem } = setup()
    const r = get().payCardBill(P(cc, '9000'))
    const id = r.ok ? r.entryId : ''
    get().deleteExpense(id)
    expect(get().snack!.text).toBe('Payment removed')
    expect(rem()!.dueAt).toBe(at(2027, 1, 5))
    get().undoRemoval()
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
  })

  it('7 removing it after the due date has passed does not move the reminder back', () => {
    const { get, cc, rem, setNow } = setup()
    const r = get().payCardBill(P(cc, '9000'))
    setNow(at(2027, 1, 6))
    get().deleteExpense(r.ok ? r.entryId : '')
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
  })

  it('8 tapped twice: one entry; the second call names the twin and sets no notice; Add anyway adds it', () => {
    const { get, cc, payments } = setup()
    const a = get().payCardBill(P(cc, '9000'))
    const b = get().payCardBill(P(cc, '9,000'))
    expect(payments()).toHaveLength(1)
    expect(b).toEqual({ ok: false, twinId: a.ok ? a.entryId : '', error: 'Already recorded: ₹9,000 on 20 Dec' })
    expect(get().notice).toBeNull()
    expect(get().payCardBill(P(cc, '9000', '2026-12-20', { allowTwin: true })).ok).toBe(true)
    expect(payments()).toHaveLength(2)
  })

  it('8 a payment already added from a bank message (or the Card bill kind) is a twin', () => {
    const { get, cc } = setup()
    get().addExpense({ amount: '9000', categoryId: null, instrumentId: cc, date: '2026-12-19', note: '', settlement: 'cardBill' })
    const r = get().payCardBill(P(cc, '9000'))
    expect(r).toMatchObject({ ok: false, twinId: get().budget.expenses[0]!.id })
  })

  it('8 a pending bank message for the same payment is approved and linked, not added twice; Undo puts it back to pending', () => {
    const { get, cc, store } = setup()
    store.setState({ budget: { ...get().budget, inbox: [msg(), msg({ id: 'm2', amount: '50' })] } })
    const r = get().payCardBill(P(cc, '9000'))
    const entryId = r.ok ? r.entryId : ''
    expect(get().budget.inbox!.map((i) => [i.id, i.status, i.entryId])).toEqual([['m1', 'approved', entryId], ['m2', 'pending', undefined]])
    expect(get().budget.inbox![0]!.resolvedAt).toBe(at(2026, 12, 20))
    expect(get().approveInbox('m1')).toBe(false) // approving it later cannot add a second entry
    get().undoRemoval()
    expect(get().budget.inbox![0]).toEqual(msg())
  })

  it('8 linkInboxToEntry approves a message against the payment already recorded, adding nothing, with one Undo', () => {
    const { get, cc, store } = setup()
    const r = get().payCardBill(P(cc, '9000'))
    store.setState({ budget: { ...get().budget, inbox: [msg({ id: 'late' })] } })
    const count = get().budget.expenses.length
    const entryId = r.ok ? r.entryId : ''
    expect(get().linkInboxToEntry('late', entryId)).toBe(true)
    expect(get().budget.inbox![0]).toMatchObject({ status: 'approved', entryId })
    expect(get().budget.expenses).toHaveLength(count)
    expect(get().linkInboxToEntry('late', entryId)).toBe(false) // no longer pending
    get().undoRemoval()
    expect(get().budget.inbox![0]).toEqual(msg({ id: 'late' }))
    expect(get().linkInboxToEntry('late', 'nope')).toBe(false)
  })

  it('9 a card with no due day: the payment is added, no reminder is made or moved, and the reminder still needs the due day', () => {
    const { get, cc, payments } = setup({ card: { dueDay: null }, reminder: false })
    expect(get().payCardBill(P(cc, '9000')).ok).toBe(true)
    expect(payments()).toHaveLength(1)
    expect(get().reminders).toEqual([])
    expect(get().budget.recurring).toBeUndefined()
    expect(get().snack!.text).toBe('Bill paid')
    expect(get().setCardBillReminder(cc, true)).toBe(false)
    expect(get().notice!.text).toBe("Add this card's due day first")
  })

  it('10 quiet hours: after the full payment nothing rings for 5 Jan; the 5 Feb heads-up moves out of the quiet hours, before the due', () => {
    const settings = { reminderTime: '22:30', quietHours: { from: '22:00', until: '07:00' } }
    const { get, cc, rem } = setup({ settings })
    expect(rem()!.dueAt).toBe(at(2027, 1, 5, 22, 30))
    get().payCardBill(P(cc, '9000'))
    expect(rem()!.dueAt).toBe(at(2027, 2, 5, 22, 30))
    const plan = planNotifications(get().reminders, get().cards, at(2026, 12, 20), money, settings.reminderTime, settings.quietHours)
    // The heads-up is 2 Feb 22:30, inside the quiet hours: it waits until they end, 3 Feb 07:00.
    expect(plan.map((p) => p.at)).toEqual([at(2027, 2, 3, 7)])
  })
})

describe('B1 the reminder lead', () => {
  it('29 a new card bill reminder rings 3 days before; a new recurring bill still 1 day before', () => {
    const { get, rem } = setup()
    expect(rem()!.leadDays).toBe(3)
    get().addExpense({ amount: '199', categoryId: 'starter-bills', date: '2026-12-03', note: 'Netflix' }, 'monthly')
    const bill = get().budget.recurring!.find((i) => i.kind === 'bill')!
    expect(get().reminders.find((r) => r.cardId === bill.cardId)!.leadDays).toBe(1)
  })
  it('30 a person\'s lead survives a due day change, a pause and resume, and a rename; a bill keeps its several leads after an edit', () => {
    const { get, cc, rem, store } = setup({ reminder: false })
    get().setCardBillReminder(cc, true, 1)
    expect(rem()!.leadDays).toBe(1)
    get().updateInstrument(cc, { dueDay: 7 })
    expect(rem()).toMatchObject({ dueAt: at(2027, 1, 7), leadDays: 1 })
    const item = get().budget.recurring![0]!
    get().pauseBill(item.id)
    expect(rem()).toBeUndefined()
    get().resumeBill(item.id)
    expect(rem()!.leadDays).toBe(1)
    expect(get().budget.recurring![0]).not.toHaveProperty('pausedLeads')
    get().updateInstrument(cc, { name: 'Regalia Gold' })
    expect(rem()!.leadDays).toBe(1)

    get().addExpense({ amount: '199', categoryId: 'starter-bills', date: '2026-12-03', note: 'Netflix' }, 'monthly')
    const bill = get().budget.recurring!.find((i) => i.kind === 'bill')!
    store.setState({ reminders: get().reminders.map((r) => (r.cardId === bill.cardId ? { ...r, leadDays: 7, leads: [7, 1] } : r)) })
    expect(get().updateBill(bill.id, { amount: '249', date: '2027-01-04' })).toBe(true)
    expect(get().reminders.find((r) => r.cardId === bill.cardId)).toMatchObject({ leadDays: 7, leads: [7, 1], dueAt: at(2027, 1, 4) })
  })
  it('31 turning it on with a lead uses it; a lead that is not a choice is refused', () => {
    const { get, cc, rem } = setup({ reminder: false })
    expect(get().setCardBillReminder(cc, true, 2)).toBe(false)
    expect(get().notice!.text).toBe('Pick one of the reminder choices')
    expect(get().budget.recurring).toBeUndefined()
    expect(get().setCardBillReminder(cc, true, 5)).toBe(true)
    expect(rem()!.leadDays).toBe(5)
  })
  it('32 setCardBillLead takes 0, 1, 3, 5 or 7; refuses others, no reminder, and a paused one', () => {
    const { get, cc, rem, store } = setup()
    store.setState({ reminders: get().reminders.map((r) => ({ ...r, leads: [3, 1] })) })
    for (const lead of [0, 1, 3, 5, 7]) {
      expect(get().setCardBillLead(cc, lead)).toBe(true)
      expect(rem()!.leadDays).toBe(lead)
      expect(rem()).not.toHaveProperty('leads')
    }
    expect(get().setCardBillLead(cc, 2)).toBe(false)
    expect(get().setCardBillLead(cc, 60)).toBe(false)
    expect(get().notice!.text).toBe('Pick one of the reminder choices')
    get().pauseBill(get().budget.recurring![0]!.id)
    expect(get().setCardBillLead(cc, 3)).toBe(false)
    expect(get().notice!.text).toBe('Turn the bill reminder on first')
    const other = get().addInstrument({ name: 'Other', kind: 'credit', network: 'visa', dueDay: 5 })!
    expect(get().setCardBillLead(other, 3)).toBe(false)
  })
})

describe('payCardBill guards and the other routes', () => {
  it('34 refuses a removed card and a future date; nothing changes', () => {
    const { get, cc, store } = setup()
    store.setState({ budget: { ...get().budget, inbox: [msg()] } })
    const state = () => ({ expenses: get().budget.expenses, inbox: get().budget.inbox, reminders: get().reminders, cards: get().cards })
    const before = state()
    expect(get().payCardBill(P(cc, '9000', '2026-12-21'))).toEqual({ ok: false, error: "A payment can't be dated in the future" })
    expect(get().payCardBill(P(cc, '0'))).toEqual({ ok: false, error: 'Enter an amount above zero' })
    expect(state()).toEqual(before)
    expect(state().expenses).toBe(before.expenses)
    get().deleteInstrument(cc)
    const after = state()
    expect(get().payCardBill(P(cc, '9000'))).toEqual({ ok: false, error: 'This card was removed' })
    expect(state()).toEqual(after)
    expect(state().inbox).toBe(before.inbox)
  })
  it('34 a debit card is not a card bill', () => {
    const { get } = setup({ reminder: false })
    const debit = get().addInstrument({ name: 'Debit', kind: 'debit', network: 'visa' })!
    expect(get().payCardBill(P(debit, '10'))).toEqual({ ok: false, error: 'Pick the credit card this bill is for' })
  })
  it('35 one payment is one state change (one save)', () => {
    const { get, cc, store } = setup()
    store.setState({ budget: { ...get().budget, inbox: [msg()] } })
    let calls = 0
    const stop = store.subscribe(() => calls++)
    get().payCardBill(P(cc, '9000'))
    stop()
    expect(calls).toBe(1)
  })
  it('35 the note is trimmed and kept; amounts with commas and ₹ are cleaned', () => {
    const { get, cc } = setup()
    get().payCardBill(P(cc, '₹4,000.50', '2026-12-20', { note: '  via NEFT  ' }))
    expect(get().budget.expenses[0]).toMatchObject({ amount: '4000.5', note: 'via NEFT' })
  })
  it('36 addExpense of a payment that covers the bill moves the reminder on; editing it down moves it back; another card syncs both', () => {
    const { get, cc, rem } = setup()
    get().addExpense({ amount: '9000', categoryId: null, instrumentId: cc, date: '2026-12-20', note: '', settlement: 'cardBill' })
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
    const id = get().budget.expenses[0]!.id
    get().updateExpense(id, { amount: '4000', categoryId: null, instrumentId: cc, date: '2026-12-20', note: '', settlement: 'cardBill' })
    expect(rem()!.dueAt).toBe(at(2027, 1, 5))
    get().updateExpense(id, { amount: '9000', categoryId: null, instrumentId: cc, date: '2026-12-20', note: '', settlement: 'cardBill' })
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
    // Move the payment to another card: this card's bill is unpaid again, the other one's reminder sees its payment.
    const other = get().addInstrument({ name: 'Other', kind: 'credit', network: 'visa', statementDay: 18, dueDay: 5 })!
    get().setCardBillReminder(other, true)
    const otherRem = () => get().reminders.find((r) => r.cardId === get().budget.recurring!.find((i) => i.instrumentId === other && i.deletedAt === null)!.cardId)!
    expect(otherRem().dueAt).toBe(at(2027, 1, 5))
    get().updateExpense(id, { amount: '9000', categoryId: null, instrumentId: other, date: '2026-12-20', note: '', settlement: 'cardBill' })
    expect(rem()!.dueAt).toBe(at(2027, 1, 5))
    // The other card owes nothing at its close, so its reminder points at its next due (5 Feb).
    expect(otherRem().dueAt).toBe(at(2027, 2, 5))
  })
  it('37 updateExpense keeps Paid from on a card bill payment and drops it when the entry becomes spending; deleting the account removes it', () => {
    const { get, cc } = setup()
    const bank = get().addInstrument({ name: 'Salary', kind: 'bank' })!
    const r = get().payCardBill(P(cc, '100', '2026-12-20', { paidFrom: bank }))
    const id = r.ok ? r.entryId : ''
    const find = () => get().budget.expenses.find((e) => e.id === id)!
    get().updateExpense(id, { amount: '150', categoryId: null, instrumentId: cc, date: '2026-12-20', note: '', settlement: 'cardBill' })
    expect(find()).toMatchObject({ amount: '150', paidFrom: bank })
    get().deleteInstrument(bank)
    expect(find()).not.toHaveProperty('paidFrom')
    const r2 = get().payCardBill(P(cc, '200', '2026-12-19', { paidFrom: 'cash' }))
    const id2 = r2.ok ? r2.entryId : ''
    get().updateExpense(id2, { amount: '200', categoryId: null, mode: 'cash', date: '2026-12-19', note: '' })
    expect(get().budget.expenses.find((e) => e.id === id2)).not.toHaveProperty('paidFrom')
  })
  it('37 an account that becomes a credit card stops being what a bill was paid from', () => {
    const { get, cc } = setup()
    const wallet = get().addInstrument({ name: 'Wallet', kind: 'wallet' })!
    const r = get().payCardBill(P(cc, '100', '2026-12-20', { paidFrom: wallet }))
    get().updateInstrument(wallet, { kind: 'credit', network: 'visa' })
    expect(get().budget.expenses.find((e) => r.ok && e.id === r.entryId)).not.toHaveProperty('paidFrom')
  })
  it('the existing card bill reminder rules are unchanged: Due\'s Mark paid adds no entry', () => {
    const { get, rem } = setup()
    const count = get().budget.expenses.length
    get().markPaid(rem()!.id)
    expect(get().budget.expenses).toHaveLength(count)
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
  })
})

describe('saved data', () => {
  const inst = [
    { id: 'cc', name: 'Card', kind: 'credit', network: 'visa', bank: '', last4: '', rewardNote: '', deletedAt: null },
    { id: 'b', name: 'Bank', kind: 'bank', network: null, bank: '', last4: '', rewardNote: '', deletedAt: null },
    { id: 'd', name: 'Debit', kind: 'debit', network: 'visa', bank: '', last4: '', rewardNote: '', deletedAt: null },
    { id: 'w', name: 'Wallet', kind: 'wallet', network: null, bank: '', last4: '', rewardNote: '', deletedAt: null },
    { id: 'g', name: 'Gone', kind: 'bank', network: null, bank: '', last4: '', rewardNote: '', deletedAt: 5 },
  ]
  const pay = (id: string, paidFrom: unknown, o: object = {}) => ({ id, date: '2026-12-20', amount: '10', categoryId: null, mode: null, instrumentId: 'cc', note: '', deletedAt: null, settlement: 'cardBill', paidFrom, ...o })
  it('38 Paid from is kept for cash and a live bank, debit or wallet; dropped for anything else and on any other entry', () => {
    const out = sanitizeBudget({
      ...starterBudget(),
      instruments: inst,
      expenses: [pay('1', 'cash'), pay('2', 'b'), pay('3', 'd'), pay('4', 'w'), pay('5', 'cc'), pay('6', 'g'), pay('7', 'nope'), pay('8', 7), pay('9', { id: 'b' }), pay('10', 'b', { settlement: 'transfer' }), pay('11', 'cash', { settlement: undefined, mode: 'cash' })],
    })
    expect(out.expenses.map((e: BudgetExpense) => e.paidFrom ?? null)).toEqual(['cash', 'b', 'd', 'w', null, null, null, null, null, null, null])
  })
  it('38 a paused bill keeps its heads-up times; junk is dropped; a running bill has none', () => {
    const rec = (o: object) => ({ id: 'r', kind: 'cardBill', title: 'Card bill', amount: null, repeat: 'monthly', categoryId: null, mode: null, instrumentId: 'cc', cardId: 'c', deletedAt: null, ...o })
    const read = (o: object) => sanitizeBudget({ ...starterBudget(), instruments: inst, recurring: [rec(o)] }).recurring![0]!
    expect(read({ paused: true, pausedLeads: [1, 7, 7, -1, 2.5, 'x', 99] }).pausedLeads).toEqual([7, 1])
    expect(read({ paused: true, pausedLeads: 'x' })).not.toHaveProperty('pausedLeads')
    expect(read({ paused: true, pausedLeads: [] })).not.toHaveProperty('pausedLeads')
    expect(read({ pausedLeads: [3] })).not.toHaveProperty('pausedLeads')
  })
  it('40 schema stays 4; a schema 3 file migrates with its data unchanged', () => {
    expect(CURRENT_SCHEMA).toBe(4)
    const { get, cc } = setup()
    get().payCardBill(P(cc, '9000'))
    const old = { ...get().snapshot(), schemaVersion: 3 }
    const out = migrate(JSON.parse(JSON.stringify(old)))
    expect(out.schemaVersion).toBe(4)
    expect(out.budget).toEqual(get().budget)
  })
})

describe('review fixes: the reminder follows every change to the bill, and only real changes', () => {
  it('no statement day, after the due date: a part payment keeps the overdue reminder; a full one moves it to the next due, not two ahead', () => {
    const s = setup({ card: { statementDay: null } })
    expect(s.rem()!.dueAt).toBe(at(2027, 1, 5))
    s.setNow(at(2027, 1, 6))
    s.get().payCardBill(P(s.cc, '1000', '2027-01-06'))
    expect(s.rem()!.dueAt).toBe(at(2027, 1, 5))
    expect(s.rem()!.history).toEqual([])
    s.get().payCardBill(P(s.cc, '8000', '2027-01-06'))
    expect(s.rem()!.dueAt).toBe(at(2027, 2, 5))
    expect(s.rem()!.history).toHaveLength(1)
  })
  it('no statement day, before the due date: a full payment moves the reminder on a month; removing it brings it back', () => {
    const s = setup({ card: { statementDay: null } })
    const r = s.get().payCardBill(P(s.cc, '9000'))
    expect(s.rem()!.dueAt).toBe(at(2027, 2, 5))
    // A second change with nothing new owed moves nothing (idempotent).
    s.get().addExpense({ amount: '50', categoryId: null, mode: 'cash', date: '2026-12-20', note: '' })
    expect(s.rem()!.dueAt).toBe(at(2027, 2, 5))
    s.get().deleteExpense(r.ok ? r.entryId : '')
    expect(s.rem()!.dueAt).toBe(at(2027, 1, 5))
  })
  it('a charge added in the closed cycle after the bill was paid brings the reminder back for the rest; no history line for it', () => {
    const { get, cc, rem, bill } = setup()
    get().payCardBill(P(cc, '9000'))
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
    get().addExpense({ amount: '1000', categoryId: 'starter-shopping', mode: 'credit', instrumentId: cc, date: '2026-12-16', note: 'Forgot' })
    expect(bill()).toMatchObject({ state: 'partPaid' })
    expect(rem()!.dueAt).toBe(at(2027, 1, 5))
    expect(rem()!.history).toHaveLength(1)
    // Removing that charge leaves the bill paid again: the reminder moves on; its Undo brings it back.
    get().deleteExpense(get().budget.expenses.find((e) => e.note === 'Forgot')!.id)
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
    expect(rem()!.history).toHaveLength(1)
    get().undoRemoval()
    expect(rem()!.dueAt).toBe(at(2027, 1, 5))
  })
  it('editing a charge into the closed cycle, or deleting a refund there, after paying brings the reminder back', () => {
    const s = setup({ charges: [['2026-12-02', '6000'], ['2026-12-15', '3000'], ['2026-12-19', '1000']] })
    s.get().payCardBill(P(s.cc, '9000'))
    expect(s.rem()!.dueAt).toBe(at(2027, 2, 5))
    const open = s.get().budget.expenses.find((e) => e.date === '2026-12-19')!
    s.get().updateExpense(open.id, { amount: '1000', categoryId: 'starter-shopping', mode: 'credit', instrumentId: s.cc, date: '2026-12-17', note: 'Shop' })
    expect(s.rem()!.dueAt).toBe(at(2027, 1, 5))

    const t = setup()
    t.get().addExpense({ amount: '1000', categoryId: 'starter-shopping', mode: 'credit', instrumentId: t.cc, date: '2026-12-16', note: 'Return', refund: true })
    t.get().payCardBill(P(t.cc, '8000'))
    expect(t.rem()!.dueAt).toBe(at(2027, 2, 5))
    t.get().deleteExpense(t.get().budget.expenses.find((e) => e.note === 'Return')!.id)
    expect(t.rem()!.dueAt).toBe(at(2027, 1, 5))
  })
  it('removing a charge that leaves the bill covered moves the reminder on', () => {
    const { get, cc, rem } = setup()
    get().payCardBill(P(cc, '6000'))
    expect(rem()!.dueAt).toBe(at(2027, 1, 5))
    get().deleteExpense(get().budget.expenses.find((e) => e.amount === '3000')!.id)
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
  })
  it('a card bill payment dated ahead is refused by every route (add and edit), and the reminder stays', () => {
    const { get, cc, rem } = setup()
    expect(get().addExpense({ amount: '9000', categoryId: null, instrumentId: cc, date: '2027-01-04', note: '', settlement: 'cardBill' })).toBe(false)
    expect(get().notice!.text).toBe("A payment can't be dated in the future")
    expect(rem()!.dueAt).toBe(at(2027, 1, 5))
    get().addExpense({ amount: '9000', categoryId: null, instrumentId: cc, date: '2026-12-20', note: '', settlement: 'cardBill' })
    const id = get().budget.expenses[0]!.id
    expect(get().updateExpense(id, { amount: '9000', categoryId: null, instrumentId: cc, date: '2026-12-21', note: '', settlement: 'cardBill' })).toBe(false)
    expect(get().budget.expenses[0]!.date).toBe('2026-12-20')
  })
  it('after Due\'s Mark paid moved the reminder on, a later payment or a note edit on a payment changes nothing', () => {
    const { get, cc, rem } = setup()
    get().addExpense({ amount: '50', categoryId: null, instrumentId: cc, date: '2026-12-19', note: '', settlement: 'cardBill' })
    const old = get().budget.expenses[0]!
    get().markPaid(rem()!.id)
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
    get().payCardBill(P(cc, '100'))
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
    get().updateExpense(old.id, { amount: '50', categoryId: null, instrumentId: cc, date: '2026-12-19', note: 'NEFT', settlement: 'cardBill' })
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
  })
  it('a card bill paused by an older build (no saved lead) resumes at 1 day, the lead it was armed with', () => {
    const { get, store, rem } = setup()
    const item = get().budget.recurring![0]!
    get().pauseBill(item.id)
    store.setState({ budget: { ...get().budget, recurring: get().budget.recurring!.map(({ pausedLeads: _l, ...i }) => i) } })
    // The same data saved by a schema 3 build, read back by this one.
    const old = migrate(JSON.parse(JSON.stringify({ ...get().snapshot(), schemaVersion: 3 })))
    expect(old.budget.recurring![0]).toMatchObject({ paused: true })
    expect(old.budget.recurring![0]).not.toHaveProperty('pausedLeads')
    const again = createAppStore(old, { now: () => at(2026, 12, 20), newId: () => 'z' })
    again.getState().resumeBill(item.id)
    expect(again.getState().reminders.find((r) => r.cardId === again.getState().budget.recurring![0]!.cardId)!.leadDays).toBe(1)
    get().resumeBill(item.id)
    expect(rem()!.leadDays).toBe(1)
  })
  it('a statement day change re-reads the bill: the reminder follows', () => {
    const { get, cc, rem } = setup()
    get().payCardBill(P(cc, '6000'))
    expect(rem()!.dueAt).toBe(at(2027, 1, 5))
    // Statement day 10: the closed bill is 6,000 (the 3,000 on 15 Dec is in the open cycle), and it is paid.
    get().updateInstrument(cc, { statementDay: 10 })
    expect(rem()!.dueAt).toBe(at(2027, 2, 5))
  })
})

describe('Phase 4 review fixes', () => {
  it('a card added today with an amount owed, paid today, ends with owed 0, the payment listed on the bill', () => {
    const { get, cc, bill } = setup({ card: { openingOwed: '9000' }, charges: [] })
    expect(get().budget.instruments.find((i) => i.id === cc)!.openingOwedOn).toBe('2026-12-20')
    expect(get().payCardBill(P(cc, '9000')).ok).toBe(true)
    expect([bill().owed.toFixed(), bill().state, bill().payments.length]).toEqual(['0', 'paid', 1])
    expect(netWorthCardBills(get().budget)).toEqual([])
  })
  it('a payment dated before the day the amount was typed is refused in plain words: it is inside that amount', () => {
    const { get, cc, payments } = setup({ card: { openingOwed: '9000' }, charges: [] })
    const r = get().payCardBill(P(cc, '9000', '2026-12-19'))
    expect(r.ok).toBe(false)
    expect(!r.ok && r.error).toBe('This day is already inside the ₹9,000 you typed on 20 Dec')
    expect(payments()).toHaveLength(0)
  })
  it('fees when the statement day is inside the typed amount: the amount rises instead, owed lands at 0 with no fake credit; Undo puts it back', () => {
    const { get, cc, bill } = setup({ card: { openingOwed: '9000' }, charges: [] })
    const count = get().budget.expenses.length
    expect(get().payCardBill(P(cc, '9500', '2026-12-20', { fees: { amount: '500', date: '2026-12-18' } })).ok).toBe(true)
    expect([bill().owed.toFixed(), bill().state, bill().extra.toFixed(), bill().credit.toFixed()]).toEqual(['0', 'paid', '0', '0'])
    expect(get().budget.instruments.find((i) => i.id === cc)!.openingOwed).toBe('9500')
    expect(get().budget.expenses.length).toBe(count + 1)
    get().undoRemoval()
    expect(get().budget.instruments.find((i) => i.id === cc)!.openingOwed).toBe('9000')
    expect(get().budget.expenses.length).toBe(count)
  })
  it('the fees charge is kept under a fees category (made once when there is none), so it counts in what the card cost', () => {
    const { get, cc } = setup()
    const cats = get().budget.categories.length
    get().payCardBill(P(cc, '9500', '2026-12-20', { fees: { amount: '500', date: '2026-12-18' } }))
    const fee = get().budget.expenses.find((e) => e.note === 'Fees or interest')!
    expect(fee.categoryId).not.toBeNull()
    expect(isCostCategory(get().budget, fee.categoryId)).toBe(true)
    expect(cardCostIn(get().budget, { id: cc, annualFee: null }, 2026, (v) => `₹${v.toFixed()}`).charges.toFixed()).toBe('500')
    expect(summarise(get().budget, '2026-12').uncategorised.toFixed()).toBe('0')
    // Undo takes the category it made, too.
    get().undoRemoval()
    expect(get().budget.categories.length).toBe(cats)
    // A category of the person's own that says "fee" is used, not a new one.
    const id = get().addCategory('Bank fees')!
    get().payCardBill(P(cc, '9500', '2026-12-20', { fees: { amount: '500', date: '2026-12-18' } }))
    expect(get().budget.expenses.find((e) => e.note === 'Fees or interest' && e.deletedAt === null)!.categoryId).toBe(id)
  })
  it('Undo last payment removes the newest payment on the bill (and its fees charge), with a 6-second Undo', () => {
    const { get, cc, bill, payments } = setup()
    get().payCardBill(P(cc, '4000', '2026-12-19'))
    get().payCardBill(P(cc, '5000'))
    expect(bill().state).toBe('paid')
    expect(get().undoCardPayment(cc)).toBe(true)
    expect([bill().state, bill().stillOwed.toFixed(), payments().length]).toEqual(['partPaid', '5000', 1])
    expect(get().snack).toMatchObject({ text: 'Payment removed', canUndo: true })
    get().undoRemoval()
    expect(bill().state).toBe('paid')
    // With fees: both go.
    get().undoCardPayment(cc)
    get().undoCardPayment(cc)
    expect(payments()).toHaveLength(0)
    get().payCardBill(P(cc, '9500', '2026-12-20', { fees: { amount: '500', date: '2026-12-18' } }))
    expect(bill().owed.toFixed()).toBe('0')
    get().undoCardPayment(cc)
    expect(get().budget.expenses.filter((e) => e.note === 'Fees or interest' && e.deletedAt === null)).toHaveLength(0)
    expect([bill().state, bill().owed.toFixed()]).toEqual(['upcoming', '9000'])
    expect(get().undoCardPayment('nope')).toBe(false)
  })
  it('a card bill paused from Recurring turns back on from the switch (resumed) and from a lead chip (resumed with that lead)', () => {
    const { get, cc, rem } = setup()
    const item = () => get().budget.recurring!.find((i) => i.instrumentId === cc && i.deletedAt === null)!
    get().pauseBill(item().id)
    expect(item().paused).toBe(true)
    expect(get().setCardBillReminder(cc, true)).toBe(true)
    expect(item().paused).toBeUndefined()
    expect(rem()).toMatchObject({ leadDays: 3 })
    get().pauseBill(item().id)
    expect(get().setCardBillReminder(cc, true, 5)).toBe(true)
    expect(rem()).toMatchObject({ leadDays: 5 })
    // On already: a lead given is applied.
    expect(get().setCardBillReminder(cc, true, 1)).toBe(true)
    expect(rem()).toMatchObject({ leadDays: 1 })
  })
})

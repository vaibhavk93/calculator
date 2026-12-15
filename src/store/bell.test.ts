import { describe, expect, it } from 'vitest'
import { createAppStore } from './app'
import { CURRENT_SCHEMA, defaultPersisted, migrate, sanitizeBudget } from './persistence'
import { starterBudget } from './types'
import { bellList, homeBillNudge } from '../lib/bell'

/**
 * R1-9 store side: the Home bill row's shown-once flag (D6). Fixture: "Regalia" statement 18, due 5, charges 6,000 on 2 Dec and
 * 3,000 on 15 Dec; today 2 Jan 2027, so the 9,000 bill due 5 Jan is on Home.
 */
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 9).getTime()
const TODAY = '2027-01-02'

function setup() {
  let n = 0
  let t = at(2026, 12, 20)
  const store = createAppStore({ ...defaultPersisted(), budget: starterBudget() }, { now: () => t, newId: () => `id${++n}` })
  const get = store.getState
  const cc = get().addInstrument({ name: 'Regalia', kind: 'credit', network: 'visa', bank: 'HDFC Bank', last4: '4321', statementDay: 18, dueDay: 5 })!
  const debit = get().addInstrument({ name: 'Salary card', kind: 'debit', network: 'visa', bank: 'HDFC Bank', last4: '1111' })!
  for (const [date, amount] of [['2026-12-02', '6000'], ['2026-12-15', '3000']] as const) {
    expect(get().addExpense({ amount, categoryId: 'starter-shopping', mode: 'credit', instrumentId: cc, date, note: 'Shop' })).toBe(true)
  }
  t = at(2027, 1, 2)
  let changes = 0
  store.subscribe(() => changes++)
  const bell = () => bellList({ budget: get().budget, reminders: get().reminders, cards: get().cards, today: TODAY })
  return { store, get, cc, debit, bell, home: () => homeBillNudge(get().budget, TODAY), changes: () => changes, reset: () => (changes = 0) }
}

describe('dismissBillNudge and restoreBillNudge', () => {
  it('saves one entry in one state change; a repeat changes nothing; a debit card, unknown id or bad day is refused (test 15)', () => {
    const { get, cc, debit, home, bell, changes, reset } = setup()
    expect(home()!.bills[0]!.dueOn).toBe('2027-01-05')
    reset()
    expect(get().dismissBillNudge(cc, '2027-01-05')).toBe(true)
    expect(changes()).toBe(1)
    expect(get().budget.billNudged).toEqual([{ instrumentId: cc, dueOn: '2027-01-05' }])
    expect(home()).toBeNull()
    expect(bell().count).toBe(1)
    expect(get().snack).toBeNull()
    expect(get().dismissBillNudge(cc, '2027-01-05')).toBe(true)
    expect(changes()).toBe(1)
    expect(get().dismissBillNudge(debit, '2027-01-05')).toBe(false)
    expect(get().dismissBillNudge('nope', '2027-01-05')).toBe(false)
    expect(get().dismissBillNudge(cc, '2027-02-30')).toBe(false)
    expect(get().dismissBillNudge(cc, '5 Jan')).toBe(false)
    expect(changes()).toBe(1)
  })

  it('restore removes it and the row is back on Home; false when absent (test 16)', () => {
    const { get, cc, home } = setup()
    get().dismissBillNudge(cc, '2027-01-05')
    expect(get().restoreBillNudge(cc, '2027-01-05')).toBe(true)
    expect(get().budget.billNudged).toBeUndefined()
    expect(home()!.bills.map((b) => b.instrumentId)).toEqual([cc])
    expect(get().restoreBillNudge(cc, '2027-01-05')).toBe(false)
  })

  it('deleting the card removes its entries (test 17; deleteInstrument has no Undo today)', () => {
    const { get, cc } = setup()
    const other = get().addInstrument({ name: 'Amex', kind: 'credit', network: 'amex', bank: 'American Express', last4: '', statementDay: 10, dueDay: 28 })!
    get().dismissBillNudge(cc, '2027-01-05')
    get().dismissBillNudge(other, '2027-01-28')
    get().deleteInstrument(cc)
    expect(get().budget.billNudged).toEqual([{ instrumentId: other, dueOn: '2027-01-28' }])
    get().deleteInstrument(other)
    expect(get().budget.billNudged).toBeUndefined()
  })

  it('paying the bill in full removes it from the list and Home; Undo brings it back, on Home only if not dismissed (test 18)', () => {
    const { get, cc, home, bell } = setup()
    expect(get().payCardBill({ instrumentId: cc, amount: '9000', date: TODAY }).ok).toBe(true)
    expect(bell().bills).toEqual([])
    expect(home()).toBeNull()
    get().undoRemoval()
    expect(home()!.bills.map((b) => b.instrumentId)).toEqual([cc])
    get().dismissBillNudge(cc, '2027-01-05')
    expect(get().payCardBill({ instrumentId: cc, amount: '9000', date: TODAY }).ok).toBe(true)
    get().undoRemoval()
    expect(home()).toBeNull()
    expect(bell().bills.map((b) => b.onHome)).toEqual([false])
  })
})

describe('persistence', () => {
  it('billNudged survives migrate; an old file with none loads with none and leaves the field out (tests 19, 20)', () => {
    const { get, cc } = setup()
    get().dismissBillNudge(cc, '2027-01-05')
    const back = migrate(JSON.parse(JSON.stringify(get().snapshot())))
    expect(back.schemaVersion).toBe(CURRENT_SCHEMA)
    expect(CURRENT_SCHEMA).toBe(4)
    expect(back.budget.billNudged).toEqual([{ instrumentId: cc, dueOn: '2027-01-05' }])
    const old = migrate({ ...JSON.parse(JSON.stringify(get().snapshot())), schemaVersion: 3, budget: { ...get().budget, billNudged: undefined } })
    expect('billNudged' in old.budget).toBe(false)
    // An unknown card id or a bad day is dropped.
    expect(sanitizeBudget({ ...get().budget, billNudged: [{ instrumentId: 'gone', dueOn: '2027-01-05' }, { instrumentId: cc, dueOn: '2027-13-01' }] }).billNudged).toBeUndefined()
  })
})

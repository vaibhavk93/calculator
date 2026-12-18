import { describe, expect, it } from 'vitest'
import { dueWords, advance, addDaysAt, afterDaysLabel, cleanAfterDays, leadFields, leadLabel, leadsOf, addMonths, advanceTaxPack, atTime, nextOnDay, dueLabel, dueSoonTotal, groupReminders, parseTime, timeLabel, firstRingAt } from './reminders'
import type { Reminder, SavedCard } from './memory'

const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h).getTime()
const rem = (over: Partial<Reminder>): Reminder => ({ id: 'r', cardId: 'c', dueAt: at(2026, 11, 5), repeat: 'monthly', anchorDay: 5, leadDays: 3, done: false, history: [], ...over })

describe('addMonths', () => {
  it('clamps to the end of a short month, then returns to the anchor day', () => {
    const feb = addMonths(at(2027, 1, 31), 1, 31)
    expect(new Date(feb).getDate()).toBe(28)
    expect(new Date(addMonths(feb, 1, 31)).getDate()).toBe(31)
  })
  it('handles leap years and year rollover, keeping the time of day', () => {
    expect(new Date(addMonths(at(2028, 1, 31), 1, 31)).getDate()).toBe(29)
    const d = new Date(addMonths(at(2026, 12, 15, 18), 1, 15))
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2027, 0, 15, 18])
  })
})

describe('advance', () => {
  it('monthly, quarterly and yearly step', () => {
    expect(new Date(advance(rem({}))!).getMonth()).toBe(11)
    expect(new Date(advance(rem({ repeat: 'quarterly' }))!).getMonth()).toBe(1)
    expect(new Date(advance(rem({ repeat: 'yearly' }))!).getFullYear()).toBe(2027)
  })
  it('a one-time reminder has no next date', () => expect(advance(rem({ repeat: 'none' }))).toBeNull())
})

describe('groupReminders', () => {
  const now = at(2026, 11, 10, 12)
  it('splits overdue, this week and later, and skips finished ones', () => {
    const g = groupReminders(
      [rem({ id: 'a', dueAt: at(2026, 11, 9) }), rem({ id: 'b', dueAt: at(2026, 11, 10, 8) }), rem({ id: 'c', dueAt: at(2026, 11, 17) }), rem({ id: 'd', dueAt: at(2026, 11, 16) }), rem({ id: 'e', dueAt: at(2026, 11, 1), done: true })],
      now,
    )
    expect(g.overdue.map((r) => r.id)).toEqual(['a'])
    expect(g.week.map((r) => r.id)).toEqual(['b', 'd'])
    expect(g.later.map((r) => r.id)).toEqual(['c'])
  })
})

describe('dueSoonTotal and dueLabel', () => {
  const card = (id: string, amount: string | null, deletedAt: number | null = null) => ({ id, amount, deletedAt }) as SavedCard
  it('adds amounts due within 30 days, ignoring far ones, finished ones and trashed cards', () => {
    const now = at(2026, 11, 10)
    const total = dueSoonTotal(
      [rem({ cardId: 'a', dueAt: at(2026, 11, 12) }), rem({ cardId: 'b', dueAt: at(2026, 12, 8) }), rem({ cardId: 'c', dueAt: at(2027, 2, 1) }), rem({ cardId: 'd', dueAt: at(2026, 11, 12), done: true }), rem({ cardId: 'e', dueAt: at(2026, 11, 12) })],
      [card('a', '57650.50'), card('b', '10000'), card('c', '999'), card('d', '5'), card('e', '7', 1)],
      now,
    )
    expect(total.toFixed()).toBe('67650.5')
  })
  it('adds only money: a percentage or a day count on a reminder is not rupees (B-10)', () => {
    const now = at(2026, 11, 10)
    const pct = { id: 'p', amount: '24.5', amountFmt: 'number', deletedAt: null } as SavedCard
    const total = dueSoonTotal([rem({ cardId: 'a', dueAt: at(2026, 11, 12) }), rem({ cardId: 'p', dueAt: at(2026, 11, 12) })], [card('a', '100'), pct], now)
    expect(total.toFixed()).toBe('100')
  })
  it('counts a reminder due on day 30 (the list says "In 30 days") but not day 31', () => {
    const now = at(2026, 11, 2, 15)
    const total = (due: number) => dueSoonTotal([rem({ cardId: 'a', dueAt: due })], [card('a', '100')], now).toFixed()
    expect(total(at(2026, 12, 2, 9))).toBe('100')
    expect(total(at(2026, 12, 3, 9))).toBe('0')
  })
  it('labels dates in plain words', () => {
    const now = at(2026, 11, 10, 15)
    expect(dueLabel(at(2026, 11, 10, 8), now)).toBe('Today')
    expect(dueLabel(at(2026, 11, 11), now)).toBe('Tomorrow')
    expect(dueLabel(at(2026, 11, 13), now)).toBe('In 3 days')
    expect(dueLabel(at(2026, 11, 8), now)).toBe('2 days overdue')
  })
})

describe('reminder time of day', () => {
  it('parses HH:MM and rejects junk', () => {
    expect(parseTime('18:30')).toEqual([18, 30])
    for (const bad of ['24:00', '9:00', '09:60', '', null, 5]) expect(parseTime(bad)).toBeNull()
  })
  it('puts a day at the chosen time, and falls back to 9:00', () => {
    const d = new Date(2026, 10, 10, 9).getTime()
    expect(new Date(atTime(d, '18:30')).getHours()).toBe(18)
    expect(new Date(atTime(d, '18:30')).getMinutes()).toBe(30)
    expect(new Date(atTime(d, 'nope')).getHours()).toBe(9)
  })
  it('labels times in words', () => {
    expect(timeLabel('09:00')).toBe('9:00 am')
    expect(timeLabel('00:05')).toBe('12:05 am')
    expect(timeLabel('12:00')).toBe('12:00 pm')
    expect(timeLabel('18:30')).toBe('6:30 pm')
  })
})

describe('nextOnDay', () => {
  const day = (ts: number) => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()} ${d.getHours()}:${d.getMinutes()}` }
  it('is this month while the time is still ahead, otherwise next month', () => {
    expect(day(nextOnDay(at(2026, 11, 3), 5, '09:00'))).toBe('2026-11-5 9:0')
    expect(day(nextOnDay(at(2026, 11, 5, 10), 5, '09:00'))).toBe('2026-12-5 9:0')
    expect(day(nextOnDay(at(2026, 12, 20), 5, '18:30'))).toBe('2027-1-5 18:30')
  })
  it('clamps a day a short month does not have', () => {
    expect(day(nextOnDay(at(2027, 2, 10), 31, '09:00'))).toBe('2027-2-28 9:0')
  })
})

describe('advanceTaxPack', () => {
  it('gives the next 15 Jun, 15 Sep, 15 Dec, 15 Mar with cumulative percentages', () => {
    const pack = advanceTaxPack(new Date(2026, 10, 3, 12).getTime(), '09:00')
    const days = pack.map((p) => { const d = new Date(p.dueAt); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` })
    expect(days).toEqual(['2027-6-15', '2027-9-15', '2026-12-15', '2027-3-15'])
    expect(pack.map((p) => p.title)).toEqual([
      'Advance tax instalment 1 of 4 (15% due)',
      'Advance tax instalment 2 of 4 (45% due)',
      'Advance tax instalment 3 of 4 (75% due)',
      'Advance tax instalment 4 of 4 (100% due)',
    ])
  })
  it('on the day itself, a time that has passed rolls to next year', () => {
    const pack = advanceTaxPack(new Date(2026, 5, 15, 10).getTime(), '09:00')
    expect(new Date(pack[0]!.dueAt).getFullYear()).toBe(2027)
    expect(new Date(advanceTaxPack(new Date(2026, 5, 15, 8).getTime(), '09:00')[0]!.dueAt).getFullYear()).toBe(2026)
  })
})

describe('repeat after completion and several lead times', () => {
  it('addDaysAt counts calendar days and keeps the time of another timestamp', () => {
    expect(addDaysAt(at(2026, 11, 10, 15), 30, at(2026, 1, 1, 9))).toBe(at(2026, 12, 10, 9))
    // across the end of the year
    expect(addDaysAt(at(2026, 12, 20, 8), 20, at(2026, 1, 1, 18))).toBe(at(2027, 1, 9, 18))
  })
  it('advance with afterDays counts from the completion, ignoring repeat and anchor day', () => {
    const r = { dueAt: at(2026, 11, 5), repeat: 'monthly' as const, anchorDay: 5, afterDays: 30 }
    expect(advance(r, at(2026, 11, 20, 14))).toBe(at(2026, 12, 20))
    // without a completion date it falls back to the due date
    expect(advance(r)).toBe(at(2026, 12, 5))
    expect(advance({ ...r, afterDays: undefined }, at(2026, 11, 20))).toBe(at(2026, 12, 5))
  })
  it('a one-time reminder without afterDays still finishes', () => {
    expect(advance({ dueAt: 1, repeat: 'none', anchorDay: 1 }, 5)).toBeNull()
  })
  it('a number is read as a one-item list, and a list is read biggest first without repeats', () => {
    expect(leadsOf({ leadDays: 3 })).toEqual([3])
    expect(leadsOf({ leadDays: 7, leads: [1, 7, 0, 7] })).toEqual([7, 1, 0])
    expect(leadsOf({ leadDays: 2, leads: [] })).toEqual([2])
  })
  it('leadFields keeps leadDays as the biggest and writes the list only when there are several', () => {
    expect(leadFields([1])).toEqual({ leadDays: 1 })
    expect(leadFields([0, 7, 1])).toEqual({ leadDays: 7, leads: [7, 1, 0] })
    expect(leadFields([])).toEqual({ leadDays: 0 })
  })
  it('labels in words', () => {
    expect([0, 1, 7].map(leadLabel)).toEqual(['On the day', '1 day before', '7 days before'])
    expect(afterDaysLabel(1)).toBe('1 day after done')
  })
  it('cleanAfterDays wants a whole number of days from 1 to 365', () => {
    expect(['30', ' 7 ', '365', '1'].map(cleanAfterDays)).toEqual([30, 7, 365, 1])
    expect(['0', '366', '', 'abc', '1.5', '-3', '1000'].map(cleanAfterDays)).toEqual([null, null, null, null, null, null, null])
  })
})

describe('dueWords (a line with no "Due" heading)', () => {
  const now = Date.UTC(2026, 10, 24, 6)
  const D1 = 86_400_000
  it('never says "Due 1 day overdue"', () => {
    expect(dueWords(now - D1, now)).toBe('1 day overdue')
    expect(dueWords(now - 3 * D1, now)).toBe('3 days overdue')
    expect(dueWords(now, now)).toBe('Due today')
    expect(dueWords(now + D1, now)).toBe('Due tomorrow')
    expect(dueWords(now + 3 * D1, now)).toBe('Due in 3 days')
  })
})

describe('firstRingAt (Phase 4 review: the bill page and Card bills say the day it rings)', () => {
  it('lead 3 rings 3 days before the due day at the reminder time; lead 0 on the day', () => {
    const due = new Date(2027, 0, 5, 9, 0).getTime()
    expect(firstRingAt({ dueAt: due, leadDays: 3 }, '08:30')).toBe(new Date(2027, 0, 2, 8, 30).getTime())
    expect(firstRingAt({ dueAt: due, leadDays: 0 }, '18:00')).toBe(new Date(2027, 0, 5, 18, 0).getTime())
    expect(firstRingAt({ dueAt: due, leadDays: 1, leads: [1, 5] }, '09:00')).toBe(new Date(2026, 11, 31, 9, 0).getTime())
    expect(firstRingAt({ dueAt: due, leadDays: 3 })).toBe(new Date(2027, 0, 2, 9, 0).getTime())
  })
})

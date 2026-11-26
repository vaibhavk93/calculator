import { describe, expect, it } from 'vitest'
import { defaultValues, isError, type Computed, type Values } from '../../lib/tool'
import { ALL_TOOLS } from './registry'

const spec = ALL_TOOLS.find((s) => s.id === 'date')!
const run = (over: Values) => spec.compute({ ...defaultValues(spec), ...over }) as Computed
const newDate = (over: Values) => {
  const out = run(over)
  if (isError(out)) throw new Error(out.error)
  return out.rows.find((r) => r.label === 'New date')!.value
}

describe('date calculator, add time', () => {
  const add = (n: string, unit: string, start = '2026-01-31') => ({ mode: 'add', start, n, unit })
  // Found by tools1 T1-DATE-add-huge (2026-11-25): "Sat 31 Jan 102026" and "Sat 31 Jan -97974" were shown as answers.
  it('a new date outside the years 1000 to 9999 is a plain error on the count, never a 6-digit or negative year', () => {
    const err = { error: 'The new date must fall between the years 1000 and 9999', field: 'n' }
    expect(run(add('100000', 'years'))).toEqual(err)
    expect(run(add('-100000', 'years'))).toEqual(err)
    expect(run(add('-100000', 'months'))).toEqual(err)
    expect(run(add('7974', 'years'))).toEqual(err) // 31 Jan 10000
    expect(run(add('-1027', 'years'))).toEqual(err) // 31 Jan 999
    expect(run(add('1e300', 'days'))).toEqual(err)
  })
  it('the edges of the range and big counts inside it still give a date', () => {
    expect(newDate(add('7973', 'years'))).toMatch(/31 Jan 9999$/)
    expect(newDate(add('-1026', 'years'))).toMatch(/31 Jan 1000$/)
    expect(newDate(add('100001', 'days'))).toMatch(/ 2299$/) // was refused as "Enter a whole number"
    expect(newDate(add('1', 'months'))).toMatch(/28 Feb 2026$/)
  })
  it('a count that is not a whole number still says so', () => {
    expect(run(add('2.5', 'days'))).toEqual({ error: 'Enter a whole number' })
    expect(isError(run(add('', 'days')))).toBe(true)
  })
})

describe('date calculator, days apart', () => {
  // T1-DATE-reversed: the span shows the dates in order, so the swap must be said in words.
  it('says when the end date is before the start date, and counts the same days either way', () => {
    const back = run({ mode: 'diff', from: '2026-11-02', to: '2026-01-01' })
    const fwd = run({ mode: 'diff', from: '2026-01-01', to: '2026-11-02' })
    if (isError(back) || isError(fwd)) throw new Error('expected results')
    expect(String(back.rows[0]!.value)).toBe('305')
    expect(String(fwd.rows[0]!.value)).toBe('305')
    expect(back.note).toMatch(/end date is before the start date/)
    expect(fwd.note).toBeUndefined()
  })
  it('an impossible date (29 Feb 2027, month 13) or a blank one is a plain error', () => {
    for (const to of ['2027-02-29', '2026-13-01', '']) expect(run({ mode: 'diff', to })).toEqual({ error: 'Enter both dates' })
  })
})

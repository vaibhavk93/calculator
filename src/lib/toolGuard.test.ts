import { describe, expect, it } from 'vitest'
import { D } from '../engine'
import { isError, need, type ToolSpec } from './tool'
import { guardSpec, junkError, TOO_LARGE_RESULT } from './toolGuard'

/** A stand-in calculator: cost = distance × price, like fuel cost. */
const trip: ToolSpec = {
  id: 'trip',
  title: 'Trip',
  blurb: '',
  category: 'everyday',
  keywords: [],
  fields: [
    { id: 'km', label: 'Distance (km)', kind: 'number', default: '100' },
    { id: 'price', label: 'Price per km', kind: 'number', unit: 'rupee', default: '10' },
    { id: 'legs', label: 'Legs', kind: 'rows', min: 1, max: 3, columns: [{ id: 'leg', label: 'Leg km', kind: 'number' }], defaultRows: [['5']] },
  ],
  compute: (v) => {
    const r = need(v, [{ id: 'km', label: 'Distance' }, { id: 'price', label: 'Price' }])
    if (!r.ok) return r
    return { rows: [{ label: 'Cost', value: r.n.km!.times(r.n.price!), fmt: 'money', main: true }], table: { columns: ['Leg', 'Cost'], fmts: ['text', 'money'], rows: [['1', new D(1)]] } }
  },
}
const guarded = guardSpec(trip)
const base = { km: '100', price: '10', legs: [['5']] }

describe('junkError', () => {
  it('names the first box holding text that is not a number, by the label on the screen', () => {
    for (const t of ['0x10', '0b11', '−0o7', '₹ 0x10', '12abc', '5l', '1..2', '--5'])
      expect(junkError(trip.fields, { ...base, km: t }), t).toEqual({ error: "Distance (km) isn't a number", field: 'km' })
  })
  it('leaves blank boxes and real numbers to the calculator', () => {
    for (const t of ['', ' ', '10', '0.5', '010', '1e5', '1L', '₹1,50,000', '-5']) expect(junkError(trip.fields, { ...base, km: t }), t).toBeNull()
    expect(junkError(trip.fields, { ...base, legs: [['5'], ['']] })).toBeNull()
  })
  it('skips a box the screen hides', () => {
    const fields = [{ id: 'gone', label: 'Hidden', kind: 'number' as const, visibleIf: () => false }]
    expect(junkError(fields, { gone: '12abc' })).toBeNull()
  })
})

describe('guardSpec', () => {
  it('refuses "0x10" in a number box, naming the box (decimal.js alone reads it as 16)', () => {
    // Refused at the source now (parseNum), so even the bare spec says no; the guard keeps the words the screen showed.
    expect(trip.compute({ ...base, km: '0x10' })).toMatchObject({ error: 'Enter distance', missing: true })
    expect(guarded.compute({ ...base, km: '0x10' })).toEqual({ error: "Distance (km) isn't a number", field: 'km' })
  })

  it('names a box holding junk the same way, instead of "Enter distance" as if nothing were typed', () => {
    expect(guarded.compute({ ...base, km: '12abc' })).toEqual({ error: "Distance (km) isn't a number", field: 'km' })
    expect(guarded.compute({ ...base, km: '' })).toEqual(trip.compute({ ...base, km: '' })) // blank: the spec's own "Enter distance"
  })

  it('refuses "0x10" and junk in a number cell of a list', () => {
    expect(guarded.compute({ ...base, legs: [['5'], ['0b11']] })).toEqual({ error: "Leg km in row 2 isn't a number", field: 'legs' })
    expect(guarded.compute({ ...base, legs: [['12abc']] })).toEqual({ error: "Leg km in row 1 isn't a number", field: 'legs' })
  })

  it('turns money in scientific-notation range into a plain error', () => {
    const out = guarded.compute({ ...base, km: '1e30' })
    expect(out).toEqual({ error: TOO_LARGE_RESULT })
    expect(TOO_LARGE_RESULT).not.toMatch(/E\+|NaN/)
  })

  it('checks money cells of a table too', () => {
    const spec = guardSpec({ ...trip, compute: () => ({ rows: [{ label: 'x', value: new D(1), fmt: 'money' }], table: { columns: ['a'], fmts: ['money'], rows: [[new D('-1e15')]] } }) })
    expect(isError(spec.compute(base))).toBe(true)
  })

  it('passes ordinary answers through untouched, including large non-money numbers', () => {
    expect(guarded.compute(base)).toEqual(trip.compute(base))
    const litres = guardSpec({ ...trip, compute: () => ({ rows: [{ label: 'Litres', value: new D('1e30') }] }) })
    expect(isError(litres.compute(base))).toBe(false)
    expect(isError(guarded.compute({ ...base, km: '1e10' }))).toBe(false) // ₹1e11: big, but shown in plain digits
  })
})

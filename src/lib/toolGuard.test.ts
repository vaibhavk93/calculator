import { describe, expect, it } from 'vitest'
import { D } from '../engine'
import { isError, need, type ToolSpec } from './tool'
import { guardSpec, radixNumber, TOO_LARGE_RESULT } from './toolGuard'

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

describe('radixNumber', () => {
  it('spots hexadecimal, binary and octal text, with or without formatting', () => {
    for (const t of ['0x10', '0X1F', '0b11', '0o7', '-0x10', '−0x10', '₹ 0x10', '0x1p4']) expect(radixNumber(t), t).toBe(true)
  })
  it('leaves ordinary numbers, exponents, shorthand and blank alone', () => {
    for (const t of ['10', '0.5', '0', '010', '1e5', '1L', '10k', '', ' ', '-5', '₹1,50,000']) expect(radixNumber(t), t).toBe(false)
    expect(radixNumber(undefined)).toBe(false)
  })
})

describe('guardSpec', () => {
  it('refuses "0x10" in a number box, naming the box (decimal.js alone reads it as 16)', () => {
    expect(trip.compute({ ...base, km: '0x10' })).not.toHaveProperty('error') // the bug: 16 km, nothing said
    expect(guarded.compute({ ...base, km: '0x10' })).toEqual({ error: "Distance (km) isn't a number", field: 'km' })
  })

  it('refuses "0x10" in a number cell of a list', () => {
    expect(guarded.compute({ ...base, legs: [['5'], ['0b11']] })).toEqual({ error: "Leg km in row 2 isn't a number", field: 'legs' })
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

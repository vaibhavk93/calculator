import { describe, expect, it } from 'vitest'
import { defaultValues, exampleFieldsInUse, isError, type Values } from '../../lib/tool'
import { ALL_TOOLS } from './registry'

// EVOLUTION-PLAN C3: the calculator now asks (optionally) for other income, so a low-income year is not over-taxed.
const cg = ALL_TOOLS.find((t) => t.id === 'capital-gains')!
const run = (o: Values) => {
  const out = cg.compute({ ...defaultValues(cg), sellDate: '2026-09-15', ...o })
  if (isError(out)) throw new Error(out.error)
  return out
}
const main = (o: Values) => run(o).rows.find((r) => r.main)!.value.toString()

describe('capital gains tool: other income', () => {
  it('blank other income: same answer as before (the limit is assumed used)', () => {
    expect(main({})).toBe(main({ cgOther: '' }))
  })
  it('short-term equity 3,00,000 with no other income, new regime: no tax, and the row says why', () => {
    const v = { buyDate: '2026-04-10', buy: '500000', sell: '800000', cgOther: '0', regime: 'new' }
    expect(main(v)).toBe('0')
    expect(run(v).rows.find((r) => r.label === 'Unused basic limit taken off the gain')?.value.toString()).toBe('300000')
  })
  it('old regime, 80 or more: the 5 lakh limit applies', () => {
    const v = { buyDate: '2026-04-10', buy: '500000', sell: '1100000', cgOther: '100000', regime: 'old', age: '80plus' }
    // gain 6,00,000 - unused 4,00,000 = 2,00,000 at 20% = 40,000 + cess 1,600
    expect(main(v)).toBe('41600')
  })
  it('junk in other income is an error, not zero', () => {
    const out = cg.compute({ ...defaultValues(cg), cgOther: 'abc' })
    expect(isError(out)).toBe(true)
  })
  it('the new fields are optional, never example values', () => {
    expect(exampleFieldsInUse(cg, defaultValues(cg))).toEqual([])
  })
})

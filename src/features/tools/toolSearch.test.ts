import { describe, expect, it } from 'vitest'
import { queryWords, searchTools } from '../../lib/toolSearch'
import { ALL_TOOLS } from './registry'

/** The phrases the evaluation's personas actually typed (docs/evaluation/cards), and the calculator each one wanted. */
const JOBS: [string, string][] = [
  ['1 lakh every year for 10 years at 12% xirr how much will it become', 'sip'],
  ['1 lakh every year', 'sip'],
  ['10k per month sip', 'sip'],
  ['how much sip do I need for 1 crore', 'goal-sip'],
  ['when will I reach 1 crore', 'goal-sip-date'],
  ['senior citizen scheme', 'scss'],
  ['post office monthly income', 'mis'],
  ['how long will it last', 'swp'],
  ['mutual fund return', 'cagr-xirr'],
  ['rent inflation', 'inflation'],
  ['sukanya', 'ssy'],
  ['lumpsum', 'lumpsum'],
  ['home loan emi', 'emi'],
  ['EMI calculator', 'emi'],
  ['mortgage', 'emi'],
  ['what loan can I take', 'reverse-emi'],
  ['which loan to close first', 'multi-loan'],
  ['rate went up', 'rate-change'],
  ['credit card emi', 'card-emi'],
  ['car loan rate', 'loan-presets'],
  ['prepay', 'prepayment'],
  ['home loan tax benefit', 'home-loan-tax'],
  ['old or new regime', 'income-tax'],
  ['new regime', 'income-tax'],
  ['CTC 12 lakh in hand', 'in-hand-salary'],
  ['in hand salary', 'in-hand-salary'],
  ['sold shares tax', 'capital-gains'],
  ['advance tax installments', 'advance-tax'],
  ['freelancer 44ada', 'presumptive-44ada'],
  ['LTCG tax free', 'ltcg-harvest'],
  ['HRA exemption', 'hra'],
  ['gst included', 'gst'],
  ['feet to cm', 'unit-converter'],
  ['5 feet 9 inches in cm', 'unit-converter'],
  ['date difference', 'date'],
  ['what percent', 'percentage'],
  ['100 dollar in rupees', 'currency'],
  ['petrol cost for trip', 'fuel-cost'],
]

describe('Tools search finds calculators from people\'s own words', () => {
  for (const [q, want] of JOBS) {
    it(`"${q}" → ${want} in the top 3`, () => {
      const top = searchTools(ALL_TOOLS, q).slice(0, 3).map((t) => t.id)
      expect(top).toContain(want)
    })
  }

  it('"1 crore in 20 years" is ambiguous (a goal or a lump sum): one of the savings calculators that fit comes first', () => {
    expect(['goal-sip', 'goal-sip-date', 'sip', 'lumpsum']).toContain(searchTools(ALL_TOOLS, '1 crore in 20 years')[0]!.id)
  })

  it('a short exact query still finds what it found before (old behaviour kept)', () => {
    for (const q of ['sip', 'ppf', 'gst', 'emi', 'xirr', 'scss']) {
      const old = ALL_TOOLS.filter((t) => [t.title, t.blurb, ...t.keywords].some((s) => s.toLowerCase().includes(q))).map((t) => t.id)
      const now = searchTools(ALL_TOOLS, q).map((t) => t.id)
      for (const id of old) expect(now).toContain(id)
    }
  })

  it('filler and amounts alone find nothing, never everything', () => {
    expect(searchTools(ALL_TOOLS, 'how much will it be')).toEqual([])
    expect(searchTools(ALL_TOOLS, '10k 12% 1 lakh')).toEqual([])
  })

  it('an empty query shows every calculator in its order', () => {
    expect(searchTools(ALL_TOOLS, '  ').map((t) => t.id)).toEqual(ALL_TOOLS.map((t) => t.id))
  })

  it('amounts and filler are dropped from the meaningful words', () => {
    expect(queryWords('10k per month sip')).toEqual(['month', 'sip'])
    expect(queryWords('₹1,00,000 every year 12%')).toEqual(['year'])
  })
})

import { D, type Dec } from '../../engine'
import { formatDecimal, plural } from '../../lib/format'
import { homeLoanTax, type Occupancy, type Regime } from '../../engine/loans/homeTax'
import {
  balanceTransfer,
  byYear,
  cardEmi,
  compoundInterest,
  nominalAnnualPctWithFee,
  emi,
  maxLoan,
  prepay,
  rateChange,
  schedule,
  simpleInterest,
  sum,
  type PrepayMode,
  type RateChangeMode,
  type Row,
} from '../../engine/loans/loan'
import { legacyTermText, parseTerm, termChip } from '../../engine/loans/term'
import { extraEmiPlan } from '../../engine/loans/extraEmi'
import { addMonths, formatDate, parseDate, toIso } from '../../engine/everyday/dates'
import { asScheduled, neverEnds, partPay, partPayTarget, payoffPlan, runway, type Debt } from '../../engine/loans/payoff'
import { CARD_GST_PCT, HOME_LOAN_TAX, LOAN_RULES_AS_OF, PRESETS, RATES_AS_OF as LOAN_RATES, type LoanType } from '../../engine/loans/rules'
import { RATES_AS_OF as GST_RATES } from '../../engine/convert/gstRates'
import { RATES_AS_OF as TAX_RATES } from '../../engine/tax/rules.FY2026-27'
import { toWholeMonths, toYears, unitText, yearsMonthsText } from '../../engine/duration'
import { isJunk, junkOptional, need, parseNum, unitKey, unitOf, type Computed, type Field, type Output, type ResultTable, type TimeUnit, type ToolSpec, type Values } from '../../lib/tool'

// ---- shared fields and helpers ------------------------------------------------

const ROUNDING_NOTE = 'Worked at full precision. Banks round the EMI to the rupee and adjust the last one, so their table can differ by a few rupees.'

const principalField = (d = '5000000'): Field => ({ id: 'principal', label: 'Loan amount', kind: 'number', unit: 'rupee', default: d })
const rateField = (d = '8.5', id = 'rate', label = 'Yearly interest rate'): Field => ({
  id,
  label,
  kind: 'number',
  unit: 'percent',
  default: d,
  hint: 'Example rate. Enter your own.',
  example: true,
})
/** One loan-term box: "18 months", "20 years", "1.5 years", "18m". A bare number takes the Years / Months switch under the box (Years until changed). */
const termField: Field = {
  id: 'tenure',
  label: 'Loan term',
  kind: 'text',
  default: '20',
  hint: 'Type a number and pick Years or Months. Typing 18 months works too.',
  chip: termChip,
  units: ['years', 'months'],
}

/** Term text to whole months. Inputs saved before the single box may still carry a years/months pick; it is honoured. */
const termOf = (text: unknown, legacyUnit?: unknown) => parseTerm(legacyTermText(typeof text === 'string' ? text : '', legacyUnit))

const LOAN_NEEDS = [
  { id: 'principal', label: 'Loan amount' },
  { id: 'rate', label: 'Interest rate' },
]

interface Loan {
  p: Dec
  rate: Dec
  n: number
}

/** Reads principal, rate and tenure; checks them. */
function readLoan(v: Values): Loan | { error: string } {
  const r = need(v, LOAN_NEEDS)
  if (!r.ok) return r
  const { principal: p, rate } = r.n as Record<string, Dec>
  if (p!.lte(0)) return { error: 'Loan amount must be more than zero' }
  if (rate!.lt(0)) return { error: "Interest rate can't be negative" }
  if (rate!.gt(100)) return { error: 'Interest rate looks too high. Enter a yearly rate in percent' }
  const n = termOf(v.tenure, v.tenureUnit ?? v[unitKey('tenure')])
  if (typeof n !== 'number') return n
  return { p: p!, rate: rate!, n }
}

/** Grouped the Indian way, so the worked-out lines read ₹50,00,000 and not ₹5000000. */
const money = (x: Dec) => `₹${formatDecimal(x, { system: 'indian', decimals: 2 })}`
const pct = (x: Dec) => `${x.toFixed()}%`
/** "20 years 5 months", "1 year", "7 months" (was "20 y 5 m": unclear, and read as letters by a screen reader). */
const yearsMonths = (m: number) => yearsMonthsText(m)

function scheduleTable(rows: Row[], yearly: boolean, title?: string): ResultTable {
  const view = yearly ? byYear(rows) : rows
  return {
    title,
    columns: [yearly ? 'Year' : 'Month', yearly ? 'Paid' : 'EMI', 'Interest', 'Principal', 'Balance'],
    fmts: ['int', 'money', 'money', 'money', 'money'],
    rows: view.map((x) => [new D(x.month), x.payment, x.interest, x.principal, x.balance]),
  }
}

const emiFormula = (l: Loan, e: Dec) => [
  'EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1), r = yearly rate ÷ 12 ÷ 100',
  l.rate.isZero()
    ? `Rate is 0, so EMI = P ÷ n = ${l.p.toFixed()} ÷ ${l.n} = ${e.toFixed(2)}`
    : `P = ${l.p.toFixed()}, r = ${l.rate.toFixed()} ÷ 1200, n = ${l.n} → EMI = ${e.toFixed(2)}`,
]

// ---- C1 EMI -------------------------------------------------------------------------

const emiSpec: ToolSpec = {
  id: 'emi',
  heroIsPayment: true,
  title: 'Loan EMI',
  blurb: 'Monthly payment, interest and total payable',
  category: 'loans',
  verified: { source: 'Bajaj Finserv tables and Excel PMT' },
  keywords: ['emi', 'loan', 'instalment', 'installment', 'home loan', 'car loan', 'interest'],
  fields: [principalField(), rateField(), termField],
  compute: (v) => {
    const l = readLoan(v)
    if ('error' in l) return l
    const rows = schedule(l.p, l.rate, l.n)
    const e = rows[0]!.payment
    const interest = sum(rows, 'interest')
    const years = byYear(rows)
    return {
      rows: [
        { label: 'Monthly EMI', value: e, fmt: 'money', main: true },
        { label: 'Total interest', value: interest, fmt: 'money' },
        { label: 'Total you pay', value: l.p.plus(interest), fmt: 'money' },
        { label: 'Interest as share of total', value: interest.div(l.p.plus(interest)).times(100), fmt: 'percent' },
      ],
      chart: {
        title: 'Principal and interest paid each year',
        labels: years.map((y) => `Y${y.month}`),
        series: [
          { name: 'Principal', values: years.map((y) => y.principal.toNumber()) },
          { name: 'Interest', values: years.map((y) => y.interest.toNumber()) },
        ],
      },
      formula: emiFormula(l, e),
      note: ROUNDING_NOTE,
    }
  },
}

// ---- C2 Amortisation schedule ----------------------------------------------------------

const scheduleSpec: ToolSpec = {
  id: 'amortisation',
  heroIsPayment: true,
  title: 'Repayment schedule',
  blurb: 'Interest and balance, year by year',
  category: 'loans',
  keywords: ['amortization', 'schedule', 'repayment', 'table', 'outstanding', 'balance'],
  fields: [
    principalField(),
    rateField(),
    termField,
    {
      id: 'view',
      label: 'Show',
      kind: 'select',
      default: 'yearly',
      options: [
        { value: 'yearly', label: 'Yearly' },
        { value: 'monthly', label: 'Monthly' },
      ],
    },
  ],
  compute: (v) => {
    const l = readLoan(v)
    if ('error' in l) return l
    const rows = schedule(l.p, l.rate, l.n)
    const e = rows[0]!.payment
    return {
      rows: [
        { label: 'Monthly EMI', value: e, fmt: 'money', main: true },
        { label: 'Total interest', value: sum(rows, 'interest'), fmt: 'money' },
        { label: 'Number of EMIs', value: new D(l.n), fmt: 'int' },
      ],
      table: scheduleTable(rows, v.view !== 'monthly'),
      formula: [...emiFormula(l, e), 'Each month: interest = balance × r; principal = EMI − interest; balance falls by the principal'],
      note: ROUNDING_NOTE,
    }
  },
}

// ---- C3 Prepayment ------------------------------------------------------------------------

const prepaySpec: ToolSpec = {
  id: 'prepayment',
  title: 'Loan prepayment',
  blurb: 'Pay extra: lower EMI or shorter loan',
  category: 'loans',
  keywords: ['prepay', 'part payment', 'foreclose', 'lump sum', 'reduce emi', 'reduce tenure'],
  fields: [
    principalField(),
    rateField(),
    termField,
    { id: 'amount', label: 'Prepayment amount', kind: 'number', unit: 'rupee', default: '500000' },
    { id: 'after', label: 'Prepay after EMI number', kind: 'number', unit: 'months', default: '24' },
    {
      id: 'mode',
      label: 'Use it to get',
      kind: 'select',
      default: 'reduceTenure',
      advanced: true,
      options: [
        { value: 'reduceTenure', label: 'Shorter loan' },
        { value: 'reduceEmi', label: 'Lower EMI' },
      ],
    },
  ],
  compute: (v) => {
    const l = readLoan(v)
    if ('error' in l) return l
    const r = need(v, [
      { id: 'amount', label: 'Prepayment' },
      { id: 'after', label: 'EMI number' },
    ])
    if (!r.ok) return r
    const { amount, after } = r.n as Record<string, Dec>
    if (amount!.lte(0)) return { error: 'Prepayment must be more than zero' }
    if (!after!.isInteger() || after!.lt(1) || after!.gte(l.n)) return { error: `EMI number must be a whole number from 1 to ${l.n - 1}` }
    const mode = v.mode as PrepayMode
    const out = prepay(l.p, l.rate, l.n, amount!, after!.toNumber(), mode)
    if (out === 'clears') return { error: 'That prepayment clears the whole loan. Nothing would be left to repay' }
    if (out === null) return { error: 'Check the EMI number' }
    const oldEmi = out.base[0]!.payment
    return {
      rows: [
        { label: 'Interest saved', value: out.interestSaved, fmt: 'money', main: true, tone: 'positive' },
        mode === 'reduceEmi'
          ? { label: 'New EMI', value: out.newEmi, fmt: 'money' }
          : { label: 'Months saved', value: new D(out.monthsSaved), fmt: 'int' },
        { label: 'EMI before', value: oldEmi, fmt: 'money' },
        { label: 'New loan term', value: yearsMonths(out.months), fmt: 'text' },
        { label: 'Interest without prepayment', value: sum(out.base, 'interest'), fmt: 'money' },
        { label: 'Interest with prepayment', value: sum(out.rows, 'interest'), fmt: 'money' },
      ],
      table: scheduleTable(out.rows, true, `Revised schedule by year (prepayment of ${money(amount!)} after EMI ${after!.toFixed()})`),
      formula: [
        `Balance after EMI ${after!.toFixed()} = ${out.base[after!.toNumber() - 1]!.balance.toFixed(2)}; less ${amount!.toFixed()} prepaid`,
        mode === 'reduceEmi'
          ? `New EMI = EMI formula on the rest over ${plural(l.n - after!.toNumber(), 'month', 'months')} = ${out.newEmi.toFixed(2)}`
          : `Same EMI ${oldEmi.toFixed(2)} until the balance is 0: ${plural(out.months, 'month', 'months')} in all`,
        `Interest saved = ${sum(out.base, 'interest').toFixed(2)} − ${sum(out.rows, 'interest').toFixed(2)}`,
      ],
      note: `Assumes no prepayment charge. ${ROUNDING_NOTE}`,
    }
  },
}

// ---- Extra EMI / part-payment planner ---------------------------------------------------------

/** The first day of next month as YYYY-MM-DD, the default "first EMI on" (people start repaying soon, on the 1st or so). */
const nextMonthStart = () => {
  const n = new Date()
  return toIso(new Date(Date.UTC(n.getFullYear(), n.getMonth() + 1, 1)))
}
const EXTRA_FIELDS = [
  { id: 'extra', label: 'Extra paid with every EMI' },
  { id: 'lump', label: 'Extra lump sum once a year' },
]

const extraEmiSpec: ToolSpec = {
  id: 'extra-emi',
  title: 'Extra EMI planner',
  blurb: 'Pay extra each month or each year: time and interest saved',
  category: 'loans',
  keywords: ['extra emi', 'part payment', 'part prepayment', 'prepay every month', 'yearly prepayment', 'bonus', 'close loan early', 'months saved', 'interest saved', 'new end date'],
  fields: [
    principalField(),
    rateField(),
    termField,
    { id: 'extra', label: 'Extra paid with every EMI', kind: 'number', unit: 'rupee', default: '5000', hint: 'On top of the EMI, every month. Leave blank for none.' },
    { id: 'lump', label: 'Extra lump sum once a year', kind: 'number', unit: 'rupee', default: '', hint: 'Paid after every 12th EMI, like a bonus. Leave blank for none.' },
    { id: 'firstEmi', label: 'First EMI on', kind: 'date', default: nextMonthStart(), advanced: true, hint: 'Used for the end dates. Clear it to see months only.' },
  ],
  compute: (v) => {
    const l = readLoan(v)
    if ('error' in l) return l
    const junk = junkOptional(v, EXTRA_FIELDS)
    if (junk) return junk
    const extra = parseNum(v.extra) ?? new D(0)
    const lump = parseNum(v.lump) ?? new D(0)
    if (extra.isNegative()) return { error: "Extra monthly payment can't be negative", field: 'extra' }
    if (lump.isNegative()) return { error: "Yearly lump sum can't be negative", field: 'lump' }
    if (extra.isZero() && lump.isZero()) return { error: 'Enter an extra monthly amount, a yearly lump sum, or both', field: 'extra' }
    const firstText = typeof v.firstEmi === 'string' ? v.firstEmi.trim() : ''
    const first = firstText === '' ? null : parseDate(firstText)
    if (firstText !== '' && !first) return { error: 'Enter the first EMI date as a real date', field: 'firstEmi' }
    const out = extraEmiPlan(l.p, l.rate, l.n, extra, lump)
    if (!out) return { error: 'These numbers cannot be worked out' }
    const endOn = (months: number) => (first ? formatDate(addMonths(first, months - 1)) : null)
    const dates: Output['rows'] = first
      ? [
          { label: 'Loan now ends', value: endOn(out.months)!, fmt: 'text' },
          { label: 'Loan would have ended', value: endOn(l.n)!, fmt: 'text' },
        ]
      : []
    const parts = [extra.gt(0) ? `${money(extra)} with every EMI` : '', lump.gt(0) ? `${money(lump)} after every 12th EMI` : ''].filter(Boolean).join(' and ')
    return {
      rows: [
        { label: 'Interest saved', value: out.interestSaved, fmt: 'money', main: true, tone: 'positive' },
        { label: 'Months saved', value: new D(out.monthsSaved), fmt: 'int' },
        { label: 'New loan term', value: yearsMonthsText(out.months), fmt: 'text' },
        { label: 'Loan term without extra', value: yearsMonthsText(l.n), fmt: 'text' },
        ...dates,
        { label: 'EMI (unchanged)', value: out.emi, fmt: 'money' },
        { label: 'Interest without extra', value: sum(out.base, 'interest'), fmt: 'money' },
        { label: 'Interest with extra', value: out.interest, fmt: 'money' },
        { label: 'Extra you pay in all', value: out.extraPaid, fmt: 'money' },
      ],
      table: scheduleTable(out.rows, out.months > 36, `Revised schedule (${parts})`),
      formula: [
        ...emiFormula(l, out.emi),
        'Each month: interest = balance × r; pay EMI + extra (the last month pays only what is left); balance falls by the rest',
        lump.gt(0) ? `After every 12th EMI, if a balance is left, ${money(lump)} more is paid (or what is left, if less)` : 'No yearly lump sum',
        `Interest saved = ${sum(out.base, 'interest').toFixed(2)} − ${out.interest.toFixed(2)}; months saved = ${l.n} − ${out.months}`,
      ],
      note: `Assumptions: the EMI stays the same and the loan ends sooner. The extra goes wholly against the loan amount (no prepayment charge, which some lenders add, especially on fixed-rate loans). The monthly extra starts with EMI 1; a yearly lump is paid right after EMI 12, 24 and so on. The rate stays the same, and one EMI falls on the same day each month (a month-end start moves to the last day of shorter months). ${ROUNDING_NOTE}`,
    }
  },
}

// ---- C4 Reverse EMI ------------------------------------------------------------------------

const reverseSpec: ToolSpec = {
  id: 'reverse-emi',
  title: 'Affordable loan',
  blurb: 'Biggest loan your EMI can repay',
  category: 'loans',
  keywords: ['affordability', 'eligibility', 'reverse emi', 'how much loan', 'max loan'],
  fields: [{ id: 'emi', label: 'EMI you can pay', kind: 'number', unit: 'rupee', default: '40000' }, rateField(), termField],
  compute: (v) => {
    const r = need(v, [
      { id: 'emi', label: 'EMI' },
      { id: 'rate', label: 'Interest rate' },
    ])
    if (!r.ok) return r
    const { emi: pay, rate } = r.n as Record<string, Dec>
    if (pay!.lte(0)) return { error: 'EMI must be more than zero' }
    if (rate!.lt(0) || rate!.gt(100)) return { error: 'Enter a yearly rate from 0 to 100%' }
    const n = termOf(v.tenure, v.tenureUnit ?? v[unitKey('tenure')])
    if (typeof n !== 'number') return n
    const p = maxLoan(pay!, rate!, n)
    const total = pay!.times(n)
    return {
      rows: [
        { label: 'Maximum loan', value: p, fmt: 'money', main: true },
        { label: 'Total you repay', value: total, fmt: 'money' },
        { label: 'Total interest', value: total.minus(p), fmt: 'money' },
      ],
      formula: [
        'P = EMI × ((1 + r)^n − 1) ÷ (r × (1 + r)^n), r = yearly rate ÷ 12 ÷ 100',
        `EMI = ${pay!.toFixed()}, r = ${rate!.toFixed()} ÷ 1200, n = ${n} → P = ${p.toFixed(2)}`,
      ],
      note: 'Lenders also cap the EMI at a share of your income (the cap varies by lender) and look at your credit score, so they may offer less.',
    }
  },
}

// ---- C5 Rate change ---------------------------------------------------------------------------

const rateChangeSpec: ToolSpec = {
  id: 'rate-change',
  heroIsPayment: true,
  title: 'Floating rate change',
  blurb: 'See what a rate change does',
  category: 'loans',
  keywords: ['floating', 'repo', 'rate hike', 'rate cut', 'reset', 'mclr', 'eblr'],
  fields: [
    principalField(),
    rateField('8.5', 'rate', 'Current yearly rate'),
    termField,
    { id: 'delta', label: 'Change in rate', kind: 'number', unit: 'percent', default: '0.5', hint: '0.25 for a rise, -0.25 for a cut' },
    { id: 'from', label: 'Change applies from EMI', kind: 'number', unit: 'months', default: '13' },
    {
      id: 'mode',
      label: 'Bank keeps',
      kind: 'select',
      default: 'keepEmi',
      advanced: true,
      options: [
        { value: 'keepEmi', label: 'Same EMI' },
        { value: 'keepTenure', label: 'Same term' },
      ],
    },
  ],
  compute: (v) => {
    const l = readLoan(v)
    if ('error' in l) return l
    const r = need(v, [
      { id: 'delta', label: 'Rate change' },
      { id: 'from', label: 'EMI number' },
    ])
    if (!r.ok) return r
    const { delta, from } = r.n as Record<string, Dec>
    const newRate = l.rate.plus(delta!)
    if (newRate.lt(0)) return { error: "The new rate can't be below zero" }
    if (!from!.isInteger() || from!.lt(1) || from!.gt(l.n)) return { error: `EMI number must be a whole number from 1 to ${l.n}` }
    const mode = v.mode as RateChangeMode
    const out = rateChange(l.p, l.rate, l.n, newRate, from!.toNumber(), mode)
    if (!out) return { error: "At the new rate this EMI doesn't cover the interest, so the loan would never end. The bank would raise the EMI" }
    const oldEmi = out.base[0]!.payment
    const more = out.extraInterest.gte(0)
    return {
      rows: [
        mode === 'keepTenure'
          ? { label: 'New EMI', value: out.newEmi, fmt: 'money', main: true }
          : { label: 'New loan term', value: yearsMonths(out.months), fmt: 'text', main: true },
        mode === 'keepTenure'
          ? { label: 'EMI change', value: out.newEmi.minus(oldEmi), fmt: 'money' }
          : { label: 'Term change (months)', value: new D(out.months - l.n), fmt: 'int' },
        { label: more ? 'Extra interest' : 'Interest saved', value: out.extraInterest.abs(), fmt: 'money' },
        { label: 'New rate', value: newRate, fmt: 'percent' },
      ],
      table: scheduleTable(out.rows, true, 'Revised schedule by year'),
      formula: [
        `Rate ${pct(l.rate)} → ${pct(newRate)} from EMI ${from!.toFixed()}`,
        mode === 'keepTenure'
          ? `New EMI = EMI formula on the balance then, over ${plural(l.n - from!.toNumber() + 1, 'month', 'months')} = ${out.newEmi.toFixed(2)}`
          : `Same EMI ${oldEmi.toFixed(2)} until the balance is 0: ${plural(out.months, 'month', 'months')} in all`,
      ],
      note: ROUNDING_NOTE,
    }
  },
}

// ---- C6 Loan comparison -----------------------------------------------------------------------

const compareSpec: ToolSpec = {
  id: 'loan-compare',
  title: 'Compare loan offers',
  blurb: 'Side by side, fees included',
  category: 'loans',
  keywords: ['compare', 'offers', 'best loan', 'processing fee', 'cheapest'],
  fields: [
    {
      id: 'offers',
      label: 'Loan offers',
      kind: 'rows',
      min: 2,
      max: 3,
      columns: [
        { id: 'principal', label: 'Loan amount', kind: 'number', unit: 'rupee' },
        { id: 'rate', label: 'Yearly rate', kind: 'number', unit: 'percent' },
        { id: 'tenure', label: 'Term', kind: 'text', chip: termChip },
        { id: 'fee', label: 'Fee', kind: 'number', unit: 'rupee' },
      ],
      defaultRows: [
        ['5000000', '8.5', '20', '10000'],
        ['5000000', '8.35', '20', '25000'],
      ],
    },
  ],
  compute: (v): Computed => {
    const offers = Array.isArray(v.offers) ? v.offers : []
    const results: { p: Dec; e: Dec; interest: Dec; fee: Dec; total: Dec; eff: Dec }[] = []
    for (const [i, row] of offers.entries()) {
      const [p, rate, , fee] = row.map((c) => parseNum(c))
      if (isJunk(row[3])) return { error: `Offer ${i + 1}: fee isn't a number` }
      if (!p || !rate || !(row[2] ?? '').trim()) return { error: `Fill in the loan amount, rate and tenure of offer ${i + 1}` }
      if (p.lte(0)) return { error: `Offer ${i + 1}: loan amount must be more than zero` }
      if (rate.lt(0) || rate.gt(100)) return { error: `Offer ${i + 1}: enter a yearly rate from 0 to 100%` }
      const n = termOf(row[2], v.tenureUnit)
      if (typeof n !== 'number') return { error: `Offer ${i + 1}: ${n.error.toLowerCase()}` }
      const f = fee ?? new D(0)
      if (f.lt(0)) return { error: `Offer ${i + 1}: fee can't be negative` }
      if (f.gte(p)) return { error: `Offer ${i + 1}: fee is more than the loan` }
      const rows = schedule(p, rate, n)
      const interest = sum(rows, 'interest')
      results.push({
        p,
        e: rows[0]!.payment,
        interest,
        fee: f,
        total: p.plus(interest).plus(f),
        eff: nominalAnnualPctWithFee(p.minus(f), rows.map((x) => x.payment)) ?? new D(0),
      })
    }
    if (results.length < 2) return { error: 'Add at least two offers' }
    const best = results.reduce((b, x, i) => (x.eff.lt(results[b]!.eff) ? i : b), 0)
    return {
      rows: [
        { label: 'Cheapest offer', value: `Offer ${best + 1}`, fmt: 'text', main: true },
        { label: 'Its yearly rate with fee', value: results[best]!.eff, fmt: 'percent' },
      ],
      table: {
        columns: ['Offer', 'EMI', 'Interest', 'Fee', 'Total cost', 'Rate with fee'],
        fmts: ['text', 'money', 'money', 'money', 'money', 'percent'],
        rows: results.map((x, i) => [`Offer ${i + 1}`, x.e, x.interest, x.fee, x.total, x.eff]),
      },
      formula: [
        'Total cost = loan + total interest + fee',
        'Rate with fee = the yearly rate at which the EMIs repay (loan − fee), compounded monthly',
      ],
      note: 'Cheapest means the lowest yearly rate once the fee is counted. A longer loan can still cost more total interest, and GST on the fee is not included.',
    }
  },
}

// ---- C7 Home loan tax benefit -----------------------------------------------------------------

const homeTaxSpec: ToolSpec = {
  id: 'home-loan-tax',
  rates: TAX_RATES,
  title: 'Home loan tax benefit',
  blurb: 'Tax saved on your home loan',
  category: 'loans',
  verified: { source: 'Income-tax Act, 2025 gazette sections (the rules, not the results)' },
  keywords: ['24b', '80c', 'section 80c', 'section 22', 'section 123', 'home loan tax', 'deduction', 'housing loan interest'],
  fields: [
    principalField(),
    rateField(),
    termField,
    { id: 'slab', label: 'Your tax slab', kind: 'number', unit: 'percent', default: '30', hint: 'Optional: add 4% cess, so 30% becomes 31.2%' },
    {
      id: 'regime',
      label: 'Tax regime',
      kind: 'select',
      default: 'old',
      options: [
        { value: 'old', label: 'Old regime' },
        { value: 'new', label: 'New regime' },
      ],
    },
    {
      id: 'occupancy',
      label: 'House is',
      kind: 'select',
      default: 'self',
      advanced: true,
      options: [
        { value: 'self', label: 'Self-use' },
        { value: 'letOut', label: 'Rented out' },
      ],
    },
    {
      id: 'rent',
      label: 'Yearly rent after municipal tax',
      kind: 'number',
      unit: 'rupee',
      default: '240000',
      advanced: true,
      visibleIf: (v) => v.occupancy === 'letOut',
    },
    {
      id: 'used123',
      label: 'Section 80C limit already used (old regime)',
      hint: 'PF, insurance, ELSS and similar. Section 123 in the 2025 Act.',
      kind: 'number',
      unit: 'rupee',
      default: '0',
      advanced: true,
      visibleIf: (v) => v.regime === 'old',
    },
  ],
  compute: (v) => {
    const l = readLoan(v)
    if ('error' in l) return l
    const slab = parseNum(v.slab)
    if (!slab) return { error: 'Enter your tax slab' }
    if (slab.lt(0) || slab.gt(50)) return { error: 'Tax slab must be from 0 to 50%' }
    const occupancy = v.occupancy as Occupancy
    const regime = v.regime as Regime
    const rent = occupancy === 'letOut' ? parseNum(v.rent) : new D(0)
    if (!rent) return { error: 'Enter the yearly rent' }
    if (regime === 'old') {
      const junk = junkOptional(v, [{ id: 'used123', label: 'Section 80C limit already used' }])
      if (junk) return junk
    }
    const used = regime === 'old' ? (parseNum(v.used123) ?? new D(0)) : new D(0)
    if (rent.lt(0) || used.lt(0)) return { error: "Amounts can't be negative" }
    const years = homeLoanTax(l.p, l.rate, l.n, slab, occupancy, regime, rent, used)
    const y1 = years[0]!
    const total = years.reduce((s, y) => s.plus(y.taxSaved), new D(0))
    const interestTaxSaved = y1.interestDeduction.times(slab).div(100)
    const effRate = y1.interest.isZero() ? l.rate : l.rate.times(new D(1).minus(interestTaxSaved.div(y1.interest)))
    const out: Output = {
      rows: [
        { label: 'Tax saved in year 1', value: y1.taxSaved, fmt: 'money', main: true, tone: 'positive' },
        { label: 'Interest deduction, year 1', value: y1.interestDeduction, fmt: 'money' },
        { label: 'Principal deduction, year 1', value: y1.principalDeduction, fmt: 'money' },
        { label: 'Tax saved over the loan', value: total, fmt: 'money', tone: 'positive' },
        { label: 'Loan rate after tax saving, year 1', value: effRate, fmt: 'percent' },
      ],
      table: {
        title: 'By loan year',
        columns: ['Year', 'Interest', 'Principal', 'Interest claimed', 'Principal claimed', 'Tax saved'],
        fmts: ['int', 'money', 'money', 'money', 'money', 'money'],
        rows: years.map((y) => [new D(y.year), y.interest, y.principal, y.interestDeduction, y.principalDeduction, y.taxSaved]),
      },
      formula:
        regime === 'new'
          ? occupancy === 'self'
            ? ['New regime (s.202): no interest deduction for a house you live in, and no Section 80C deduction']
            : [
                `New regime: interest only down to zero house income: min(interest, 70% × ${rent.toFixed()})`,
                'No set-off of a house loss against other income, and no Section 80C',
              ]
          : [
              occupancy === 'self'
                ? `Interest deduction = min(interest, ₹2,00,000) (s.22(2)) = min(${y1.interest.toFixed(2)}, 200000)`
                : `Interest deduction = min(interest, 70% × rent + ₹2,00,000 set-off) = min(${y1.interest.toFixed(2)}, ${rent.times('0.7').plus(HOME_LOAN_TAX.houseLossSetOffCap).toFixed(2)})`,
              `Principal deduction = min(principal, ₹1,50,000 − ${used.toFixed()} already used) (Section 80C)`,
              `Tax saved = (interest deduction + principal deduction) × ${slab.toFixed()}%`,
            ],
      note: `Income-tax Act, 2025 rules for tax year ${HOME_LOAN_TAX.taxYear}, as of ${LOAN_RULES_AS_OF}; not tax advice. Assumes a house you live in unless you change it under More options, that the loan buys or builds it and it is finished within 5 years (else the interest cap is ₹30,000), that each loan year is a tax year, that limits stay the same, and that loss carried forward is not counted.`,
    }
    return out
  },
}

// ---- C8 Balance transfer --------------------------------------------------------------------------

/** The "Months left" box: months until the switch is typed, years can be picked instead. */
const MONTHS_LEFT = { id: 'months', unit: 'months' as const, units: ['months', 'years'] as TimeUnit[] }

const transferSpec: ToolSpec = {
  id: 'balance-transfer',
  title: 'Loan balance transfer',
  blurb: 'Is moving your loan worth it?',
  category: 'loans',
  keywords: ['balance transfer', 'refinance', 'switch bank', 'takeover'],
  fields: [
    { id: 'balance', label: 'Loan balance left', kind: 'number', unit: 'rupee', default: '4000000' },
    rateField('9.5', 'oldRate', 'Current yearly rate'),
    rateField('8.5', 'newRate', 'New yearly rate'),
    { ...MONTHS_LEFT, label: 'Months left', kind: 'number', default: '180' },
    { id: 'fees', label: 'Switching costs', hint: 'Fee, legal and stamp duty', kind: 'number', unit: 'rupee', default: '20000' },
  ],
  compute: (v) => {
    const r = need(v, [
      { id: 'balance', label: 'Balance left' },
      { id: 'oldRate', label: 'Rate now' },
      { id: 'months', label: 'Months left' },
      { id: 'newRate', label: 'New rate' },
    ])
    if (!r.ok) return r
    const { balance, oldRate, months, newRate } = r.n as Record<string, Dec>
    const junk = junkOptional(v, [{ id: 'fees', label: 'Switching costs' }])
    if (junk) return junk
    const fees = parseNum(v.fees) ?? new D(0)
    if (balance!.lte(0)) return { error: 'Balance must be more than zero' }
    if (oldRate!.lt(0) || newRate!.lt(0) || oldRate!.gt(100) || newRate!.gt(100)) return { error: 'Enter yearly rates from 0 to 100%' }
    const n = toWholeMonths(months!, unitOf(MONTHS_LEFT, v) as 'months' | 'years')
    if (n === null || n > 600) return { error: 'Time left must come to whole months, 1 to 600' }
    if (fees.lt(0)) return { error: "Switching costs can't be negative" }
    const out = balanceTransfer(balance!, oldRate!, n, newRate!, fees)
    const worth = out.netSaving.gt(0)
    return {
      rows: [
        { label: worth ? 'Net saving' : 'Net loss', value: out.netSaving.abs(), fmt: 'money', main: true },
        { label: 'Breaks even after', value: out.breakeven === null ? 'Never, within the loan' : plural(out.breakeven, 'month', 'months'), fmt: 'text' },
        { label: 'EMI now', value: out.oldEmi, fmt: 'money' },
        { label: 'EMI after transfer', value: out.newEmi, fmt: 'money' },
        { label: 'Saving each month', value: out.perMonth, fmt: 'money' },
      ],
      formula: [
        `Saving a month = EMI at ${pct(oldRate!)} − EMI at ${pct(newRate!)} = ${out.perMonth.toFixed(2)}`,
        `Net saving = ${out.perMonth.toFixed(2)} × ${n} − ${fees.toFixed()}`,
        out.breakeven === null ? 'Break-even: the monthly saving never covers the costs' : `Break-even = costs ÷ saving a month, rounded up = ${out.breakeven}`,
      ],
      note: worth ? 'Worth it if you stay the full term. Same tenure assumed; savings are not discounted.' : 'Not worth it at these numbers.',
    }
  },
}

// ---- C9 Simple vs compound --------------------------------------------------------------------------

const FREQ: Record<string, number> = { yearly: 1, halfYearly: 2, quarterly: 4, monthly: 12, daily: 365 }

/** The "Duration" box of simple vs compound: years until changed; months or days can be picked. */
const DURATION = { id: 'years', unit: 'years' as const, units: ['years', 'months', 'days'] as TimeUnit[] }

const interestSpec: ToolSpec = {
  id: 'simple-compound',
  title: 'Simple vs compound interest',
  blurb: 'Simple, compound and the gap',
  category: 'loans',
  keywords: ['simple interest', 'compound interest', 'si', 'ci', 'compounding'],
  fields: [
    { id: 'principal', label: 'Principal amount', kind: 'number', unit: 'rupee', default: '100000' },
    { id: 'rate', label: 'Yearly interest rate', kind: 'number', unit: 'percent', default: '10' },
    { ...DURATION, label: 'Duration', kind: 'number', default: '5' },
    {
      id: 'freq',
      label: 'Compounded',
      kind: 'select',
      default: 'yearly',
      advanced: true,
      options: [
        { value: 'yearly', label: 'Yearly' },
        { value: 'halfYearly', label: 'Half-yearly' },
        { value: 'quarterly', label: 'Quarterly' },
        { value: 'monthly', label: 'Monthly' },
        { value: 'daily', label: 'Daily (365)' },
      ],
    },
  ],
  compute: (v) => {
    const r = need(v, [
      { id: 'principal', label: 'Principal' },
      { id: 'rate', label: 'Rate' },
      { id: 'years', label: 'Time' },
    ])
    if (!r.ok) return r
    const { principal: p, rate, years: dur } = r.n as Record<string, Dec>
    const unit = unitOf(DURATION, v)
    const t = toYears(dur!, unit)
    if (p!.lte(0)) return { error: 'Principal must be more than zero' }
    if (rate!.lt(0) || rate!.gt(1000)) return { error: 'Enter a yearly rate from 0 to 1000%' }
    if (t.lte(0) || t.gt(100)) return { error: 'Time must be more than 0 and at most 100 years' }
    const m = FREQ[v.freq as string] ?? 1
    const si = simpleInterest(p!, rate!, t)
    const ci = compoundInterest(p!, rate!, t, m)
    // Under 2 years: a row for each whole month (at most 24), then the exact end. Otherwise a row for each year.
    const short = t.lt(2)
    // 7 months is 7/12 of a year, so months x 12 can land a hair under 7: round to 9 places before asking "whole?"
    const whole = (x: Dec) => x.toDecimalPlaces(9).isInteger()
    const steps = (short ? t.times(12) : t).toDecimalPlaces(9)
    const marks = Array.from({ length: steps.floor().toNumber() }, (_, i) => new D(i + 1).div(short ? 12 : 1))
    if (!whole(steps)) marks.push(t)
    const partPeriod = !whole(t.times(m))
    return {
      rows: [
        { label: 'Compound interest', value: ci, fmt: 'money', main: true },
        { label: 'Simple interest', value: si, fmt: 'money' },
        { label: 'Difference', value: ci.minus(si), fmt: 'money' },
        { label: 'Total with compound interest', value: p!.plus(ci), fmt: 'money' },
        { label: 'Total with simple interest', value: p!.plus(si), fmt: 'money' },
        { label: 'Days', value: unit === 'days' ? dur! : t.times(365).toDecimalPlaces(6), fmt: 'number' },
      ],
      table: {
        title: short ? 'Growth by month' : 'Growth by year',
        columns: [short ? 'Month' : 'Year', 'Simple', 'Compound', 'Gap'],
        fmts: ['number', 'money', 'money', 'money'],
        rows: marks.map((y) => {
          const s = simpleInterest(p!, rate!, y)
          const c = compoundInterest(p!, rate!, y, m)
          return [short ? y.times(12).toDecimalPlaces(2) : y, p!.plus(s), p!.plus(c), c.minus(s)]
        }),
      },
      formula: [
        'SI = P × R × T ÷ 100;  CI = P × (1 + R ÷ 100 ÷ m)^(m × T) − P',
        `P = ${p!.toFixed()}, R = ${rate!.toFixed()}, T = ${unit === 'years' ? t.toFixed() : `${dur!.toFixed()} ${unitText(dur!, unit)} ÷ ${unit === 'months' ? 12 : 365} = ${t.toDecimalPlaces(4).toFixed()} ${unitText(t.toDecimalPlaces(4), 'years')}`}, m = ${m}`,
      ],
      note: partPeriod
        ? 'A part of a compounding period is compounded fractionally here. A lender may charge plain simple interest for that part instead (unproven), so ask yours.'
        : undefined,
    }
  },
}

// ---- C10 Credit card EMI -------------------------------------------------------------------------------

const cardSpec: ToolSpec = {
  id: 'card-emi',
  rates: GST_RATES,
  title: 'Credit card EMI cost',
  blurb: 'True cost including GST',
  category: 'loans',
  verified: { source: 'CBIC notifications 11/2017 and 12/2017 (the 18% GST)' },
  keywords: ['credit card', 'no cost emi', 'card emi', 'gst', 'processing fee'],
  fields: [
    { id: 'principal', label: 'Purchase amount', kind: 'number', unit: 'rupee', default: '60000' },
    { example: true, id: 'rate', label: 'Yearly interest rate', kind: 'number', unit: 'percent', default: '15', hint: 'Example rate. Enter your own, or 0 for no-cost EMI.' },
    { id: 'tenure', label: 'Months to repay', kind: 'number', unit: 'months', default: '12' },
    { id: 'fee', label: 'Processing fee', kind: 'number', unit: 'rupee', default: '199' },
  ],
  compute: (v) => {
    const r = need(v, [
      { id: 'principal', label: 'Purchase amount' },
      { id: 'rate', label: 'Interest rate' },
      { id: 'tenure', label: 'Months to repay' },
    ])
    if (!r.ok) return r
    const { principal: p, rate, tenure } = r.n as Record<string, Dec>
    const junk = junkOptional(v, [{ id: 'fee', label: 'Processing fee' }])
    if (junk) return junk
    const fee = parseNum(v.fee) ?? new D(0)
    if (p!.lte(0)) return { error: 'Purchase amount must be more than zero' }
    if (rate!.lt(0) || rate!.gt(100)) return { error: 'Enter a yearly rate from 0 to 100%' }
    if (!tenure!.isInteger() || tenure!.lt(1) || tenure!.gt(120)) return { error: 'Tenure must be a whole number of months from 1 to 120' }
    if (fee.lt(0)) return { error: "Fee can't be negative" }
    const n = tenure!.toNumber()
    const g = new D(CARD_GST_PCT)
    if (fee.times(g.plus(100)).div(100).gte(p!)) return { error: 'The fee is more than the purchase' }
    const out = cardEmi(p!, rate!, n, fee, g)
    return {
      rows: [
        { label: 'Extra you pay over the price', value: out.extra, fmt: 'money', main: true },
        { label: 'EMI (before GST)', value: out.emi, fmt: 'money' },
        { label: 'First month payment, with GST', value: out.firstMonthOut, fmt: 'money' },
        { label: 'Interest', value: out.interest, fmt: 'money' },
        { label: `GST on interest (${CARD_GST_PCT}%)`, value: out.gstOnInterest, fmt: 'money' },
        { label: `Fee + GST`, value: fee.plus(out.gstOnFee), fmt: 'money' },
        { label: 'Total you pay', value: out.total, fmt: 'money' },
        ...(out.effective ? [{ label: 'Real yearly rate (with GST and fee)', value: out.effective, fmt: 'percent' as const }] : []),
      ],
      formula: [
        'EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1); each month GST = 18% × that month’s interest',
        `Total = ${p!.toFixed()} + ${out.interest.toFixed(2)} + ${out.gstOnInterest.toFixed(2)} GST + ${fee.toFixed()} fee + ${out.gstOnFee.toFixed(2)} GST`,
        'Effective yearly cost = the rate at which the payments (EMI + GST) repay (price − fee − GST on fee), compounded monthly',
      ],
      note: `GST ${CARD_GST_PCT}% on card interest and fees (heading 9971; card interest is outside the loan-interest exemption), as of ${LOAN_RULES_AS_OF}. The GST falls each month as the interest does, and the fee is assumed to be charged at the start.`,
    }
  },
}

// ---- C11 Loan presets ---------------------------------------------------------------------------------

const presetSpec: ToolSpec = {
  id: 'loan-presets',
  rates: LOAN_RATES,
  title: 'Typical loan rates',
  blurb: 'Typical rates by loan type',
  category: 'loans',
  keywords: ['typical rate', 'home loan rate', 'car loan rate', 'personal loan rate', 'education loan', 'gold loan'],
  fields: [
    {
      id: 'type',
      label: 'Loan type',
      kind: 'select',
      default: 'home',
      options: (Object.keys(PRESETS) as LoanType[]).map((k) => ({ value: k, label: PRESETS[k].label })),
    },
    { ...principalField('3000000'), label: 'Loan amount for example EMI' },
  ],
  compute: (v) => {
    const pr = PRESETS[v.type as LoanType] ?? PRESETS.home
    // The amount is optional (blank shows the rates alone), but junk or a negative must say so, not quietly drop the EMI.
    const junk = junkOptional(v, [{ id: 'principal', label: 'Loan amount for example EMI' }])
    if (junk) return { ...junk, field: 'principal' }
    const p = parseNum(v.principal)
    if (p && p.lte(0)) return { error: 'Loan amount must be more than zero, or leave it empty', field: 'principal' }
    const rows: Output['rows'] = [
      { label: 'Typical rate', value: pr.rate ?? 'Not shown: no figure could be checked', fmt: 'text', main: true },
      { label: 'Usual loan term', value: pr.tenure, fmt: 'text' },
    ]
    const formula: string[] = []
    if (pr.rateFrom && p && p.gt(0)) {
      const e = emi(p, new D(pr.rateFrom), pr.exampleMonths)
      rows.push({ label: `Example EMI at ${pr.rateFrom}% for ${yearsMonths(pr.exampleMonths)}`, value: e, fmt: 'money' })
      formula.push(...emiFormula({ p, rate: new D(pr.rateFrom), n: pr.exampleMonths }, e))
    }
    rows.push({ label: 'Source', value: pr.source, fmt: 'text' })
    return {
      rows,
      formula: formula.length ? formula : undefined,
      note: `Typical, not an offer. Published SBI figures checked ${LOAN_RULES_AS_OF}; your rate depends on your lender, credit score and income.`,
    }
  },
}

// ---- C12 Runway and C13 several loans ---------------------------------------------------------------

/** One loan per row: what it is called, what is left, the yearly rate, the monthly EMI. */
const debtColumns: Extract<Field, { kind: 'rows' }>['columns'] = [
  { id: 'name', label: 'Name', kind: 'text' },
  { id: 'balance', label: 'Balance left', kind: 'number', unit: 'rupee' },
  { id: 'rate', label: 'Yearly rate', kind: 'number', unit: 'percent' },
  { id: 'emi', label: 'Monthly EMI', kind: 'number', unit: 'rupee' },
]

/** Reads loan rows. A row left entirely empty is skipped. Errors name the loan, in plain words. */
function readDebts(rows: unknown, min: number): Debt[] | { error: string } {
  const out: Debt[] = []
  for (const [i, row] of (Array.isArray(rows) ? (rows as string[][]) : []).entries()) {
    const [name = '', bal = '', rate = '', emi = ''] = row
    if ([name, bal, rate, emi].every((c) => c.trim() === '')) continue
    const label = name.trim() || `Loan ${i + 1}`
    const balance = parseNum(bal)
    const ratePct = parseNum(rate)
    const e = parseNum(emi)
    if (!balance || !ratePct || !e) return { error: `Fill in the balance, rate and EMI of ${label}` }
    if (balance.lte(0)) return { error: `${label}: balance must be more than zero` }
    if (ratePct.lt(0) || ratePct.gt(100)) return { error: `${label}: enter a yearly rate from 0 to 100%` }
    if (e.lte(0)) return { error: `${label}: EMI must be more than zero` }
    out.push({ name: label, balance, ratePct, emi: e })
  }
  if (out.length < min) return { error: min === 1 ? 'Enter a loan' : `Enter at least ${min} loans` }
  const stuck = neverEnds(out)
  if (stuck) return { error: `EMI is lower than the monthly interest on ${stuck.name}` }
  return out
}

/** "Mar 2031": the month the last EMI falls in, taking the first EMI as next month. */
const monthYear = (monthsFromNow: number) => new Date(new Date().getFullYear(), new Date().getMonth() + monthsFromNow, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
const clears = (m: number) => `${yearsMonths(m)} (${monthYear(m)})`

const multiLoanSpec: ToolSpec = {
  id: 'multi-loan',
  title: 'Pay off several loans',
  blurb: 'Debt-free date, avalanche vs snowball',
  category: 'loans',
  keywords: ['multiple loans', 'debt free', 'avalanche', 'snowball', 'payoff', 'portfolio', 'debt', 'clear loans', 'which loan first'],
  fields: [
    {
      id: 'loans',
      label: 'Your loans',
      kind: 'rows',
      min: 2,
      max: 6,
      columns: debtColumns,
      defaultRows: [
        ['Home loan', '3000000', '8.5', '30000'],
        ['Personal loan', '400000', '14', '12000'],
        ['Car loan', '250000', '9.5', '8000'],
      ],
    },
    { id: 'extra', label: 'Extra you can pay each month', kind: 'number', unit: 'rupee', default: '5000', hint: 'Optional. Leave blank or 0 for none.' },
  ],
  compute: (v) => {
    const junk = junkOptional(v, [{ id: 'extra', label: 'Extra amount' }])
    if (junk) return junk
    const extra = parseNum(v.extra) ?? new D(0)
    if (extra.lt(0)) return { error: "Extra amount can't be negative" }
    const debts = readDebts(v.loans, 2)
    if (!Array.isArray(debts)) return debts
    const now = asScheduled(debts)
    const av = payoffPlan(debts, extra, 'avalanche')
    const sn = payoffPlan(debts, extra, 'snowball')
    if (!now || !av || !sn) return { error: 'These loans would take more than 100 years at these EMIs' }
    const totalEmi = debts.reduce((s, x) => s.plus(x.emi), new D(0))
    const diff = sn.interest.minus(av.interest)
    const step = (name: string, p: typeof av) => p.order.map((o, i) => [`${name} ${i + 1}`, o.name, yearsMonths(o.month)])
    return {
      rows: [
        { label: 'Debt-free (avalanche)', value: clears(av.months), fmt: 'text', main: true },
        { label: 'Total EMI each month', value: totalEmi, fmt: 'money' },
        { label: 'Interest left, loans as they run now', value: now.interest, fmt: 'money' },
        { label: 'Debt-free, loans as they run now', value: clears(now.months), fmt: 'text' },
        { label: 'Interest with avalanche', value: av.interest, fmt: 'money' },
        { label: 'Interest with snowball', value: sn.interest, fmt: 'money' },
        diff.gt(0)
          ? { label: 'Avalanche saves over snowball', value: diff, fmt: 'money', tone: 'positive' }
          : { label: 'Avalanche vs snowball', value: 'No difference here', fmt: 'text' },
      ],
      table: { title: 'Order each loan is cleared', columns: ['Plan', 'Loan', 'Cleared after'], fmts: ['text', 'text', 'text'], rows: [...step('Avalanche', av), ...step('Snowball', sn)] },
      formula: [
        'Each month every loan gets its EMI and the extra amount goes to the first loan still open. When a loan is cleared, its EMI moves to the next one.',
        'Avalanche: highest yearly rate first. Snowball: smallest balance first.',
        'Interest each month = balance × yearly rate ÷ 12 ÷ 100.',
      ],
      note: 'Rolling each cleared loan\'s EMI into the next is the standard method. The first EMI is taken as next month, and each loan\'s last instalment is only what is left of it. Check your lender\'s prepayment charges first.',
    }
  },
}

const runwaySpec: ToolSpec = {
  id: 'runway',
  title: 'Money runway',
  blurb: 'How many months your money lasts',
  category: 'loans',
  keywords: ['runway', 'layoff', 'severance', 'payout', 'notice period', 'savings last', 'job loss', 'how long money lasts', 'burn rate', 'part pay'],
  fields: [
    { id: 'payout', label: 'Net payout, after tax', kind: 'number', unit: 'rupee', default: '400000' },
    { id: 'savings', label: 'Liquid savings', kind: 'number', unit: 'rupee', default: '300000', hint: 'Cash and bank money you can reach in days' },
    { id: 'cost', label: 'Monthly living cost, without EMIs', kind: 'number', unit: 'rupee', default: '60000' },
    { id: 'income', label: 'New monthly income', kind: 'number', unit: 'rupee', default: '0', hint: 'Optional: salary, freelance, rent', advanced: true },
    {
      id: 'loans',
      label: 'Your loans (optional)',
      kind: 'rows',
      min: 0,
      max: 6,
      columns: debtColumns,
      defaultRows: [['Home loan', '2000000', '8.5', '25000']],
    },
    { id: 'partpay', label: 'Part-pay a loan with', kind: 'number', unit: 'rupee', default: '100000', hint: 'Optional: how much of the money you would put into the loan' },
  ],
  compute: (v) => {
    const r = need(v, [
      { id: 'payout', label: 'Net payout' },
      { id: 'savings', label: 'Liquid savings' },
      { id: 'cost', label: 'Monthly living cost' },
    ])
    if (!r.ok) return r
    const { payout, savings, cost } = r.n as Record<string, Dec>
    const junk = junkOptional(v, [
      { id: 'income', label: 'New monthly income' },
      { id: 'partpay', label: 'Part-pay amount' },
    ])
    if (junk) return junk
    const income = parseNum(v.income) ?? new D(0)
    const pay = parseNum(v.partpay) ?? new D(0)
    if (payout!.lt(0) || savings!.lt(0)) return { error: "Payout and savings can't be negative" }
    if (cost!.lte(0)) return { error: 'Monthly living cost must be more than zero' }
    if (income.lt(0) || pay.lt(0)) return { error: "Amounts can't be negative" }
    const debts = readDebts(v.loans, 0)
    if (!Array.isArray(debts)) return debts
    const cash = payout!.plus(savings!)
    if (pay.gt(cash)) return { error: 'The part-payment is more than your payout and savings together' }
    const emis = debts.reduce((s, x) => s.plus(x.emi), new D(0))
    const spend = cost!.plus(emis)
    const base = runway(cash, spend, income)
    const lasts = (x: typeof base) =>
      x.months === null ? 'Never runs out: income covers your spending' : x.months === 0 && x.days === 0 ? 'Less than a day' : [x.months ? `${x.months} month${x.months === 1 ? '' : 's'}` : '', x.days ? `${x.days} day${x.days === 1 ? '' : 's'}` : ''].filter(Boolean).join(' ')
    const rows: Output['rows'] = [
      { label: 'Your money lasts', value: lasts(base), fmt: 'text', main: true },
      base.burn.gt(0) ? { label: 'Net money out each month', value: base.burn, fmt: 'money' } : { label: 'Money left each month', value: base.burn.neg(), fmt: 'money' },
      { label: 'Cash you have', value: cash, fmt: 'money' },
    ]
    if (emis.gt(0)) {
      rows.push({ label: 'EMIs each month', value: emis, fmt: 'money' }, { label: 'Cash covers the EMIs alone for', value: lasts(runway(cash, emis, new D(0))), fmt: 'text' })
    }
    const target = partPayTarget(debts)
    if (target) {
      rows.push({ label: 'Part-pay this loan first', value: `${target.name} (${pct(target.ratePct)} a year)`, fmt: 'text' })
      if (pay.gt(0)) {
        const used = D.min(pay, target.balance)
        const out = partPay(target, used)!
        const after = runway(cash.minus(used), out.clears ? spend.minus(target.emi) : spend, income)
        rows.push(
          { label: `Interest saved by paying ${money(used)}`, value: out.interestSaved, fmt: 'money', tone: 'positive' },
          { label: out.clears ? 'That clears the loan, so your money would last' : 'Your money would then last', value: lasts(after), fmt: 'text' },
        )
      }
    }
    return {
      rows,
      formula: [
        'Monthly burn = living cost + EMIs − new income',
        `Months = cash ÷ burn, rounded down. ${cash.toFixed(2)} ÷ ${base.burn.toFixed(2)}${base.months === null ? ' is not positive, so the money never runs out' : ` = ${base.months} months, and the rest is ${base.days} days on a 30-day month`}`,
        'Interest saved = the loan\'s remaining interest with its EMI unchanged, less the same with the part-payment taken off the balance',
      ],
      note: 'Assumes spending, EMIs and income stay the same every month, and ignores interest on savings and price rises. Part-paying a loan lowers your cash, so check the new figure before you decide. Highest rate first is a rule of thumb, not advice.',
    }
  },
}

export const TOOLS: ToolSpec[] = [
  emiSpec,
  scheduleSpec,
  prepaySpec,
  extraEmiSpec,
  reverseSpec,
  rateChangeSpec,
  compareSpec,
  homeTaxSpec,
  transferSpec,
  interestSpec,
  cardSpec,
  presetSpec,
  multiLoanSpec,
  runwaySpec,
]

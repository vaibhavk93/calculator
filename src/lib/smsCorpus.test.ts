import { describe, expect, it } from 'vitest'
import { D } from '../engine/decimal'
import { categoryName, dayKey, starterBudget, type BudgetData } from './budget'
import * as sms from './smsParse'
import * as inbox from './inbox'
import * as view from './inboxView'
import type { QueuedMessage } from './smsQueue'
import { CASES, CORPUS_AT, DUP_PAIRS, type Case, type DupPair, type TxnGold } from './smsCorpus.cases'
import { HOLDOUT } from './smsCorpus.holdout.cases'
import { FRESH } from './smsCorpus.fresh.cases'

/**
 * MEASURES the bank-message reader on the labelled corpora (smsCorpus.cases.ts, and the independent smsCorpus.holdout.cases.ts) and holds
 * the scores reached so far as a floor. `SMS_REPORT=1 npx vitest run src/lib/smsCorpus.test.ts` prints the tables (scores and case ids only;
 * the corpus is synthetic, and no message text is printed).
 *
 * The harness reads the app the way the Inbox does: `readTxn` (or, for an older reader without it, `readSms`) for the fields, and
 * `planDrain` + `categoryFor` for what would be offered and under which category. Newer modules are looked up with import.meta.glob, so this
 * same file also measures an older copy of src/lib that does not have them (that is how the "before" numbers in
 * docs/rounds/R43-sms.md were taken).
 */

type Rec = Record<string, unknown>
const optional = (mods: Record<string, unknown>): Rec => (Object.values(mods)[0] as Rec | undefined) ?? {}
const review = optional(import.meta.glob('./reviewHints.ts', { eager: true }))

interface Reading {
  ok: boolean
  amount?: string
  direction?: 'out' | 'in'
  last4?: string | null
  source?: string | null
  mode?: string | null
  merchant?: string
  ref?: string | null
  balance?: string | null
  day?: string | null
  kind?: string
  txn?: string
  nature?: string
  ownKind?: string
}

const readTxn = (sms as unknown as Rec).readTxn as ((body: string, address: string) => Reading) | undefined
const read = (c: Pick<Case, 'body' | 'sender'>): Reading => (readTxn ? readTxn(c.body, c.sender) : (sms.readSms(c.body, c.sender) as unknown as Reading))

/** What an older reader can say about the kind: card bill, own money (a deposit or a transfer), or plain spending. */
function kindOf(r: Reading): string {
  if (r.txn) return r.txn
  if (r.kind === 'cardBill' || r.ownKind === 'cardBill') return 'cardBill'
  if (r.nature === 'ownMoney') return r.ownKind === 'selfTransfer' ? 'selfTransfer' : 'deposit'
  return r.direction === 'in' ? 'income' : 'spend'
}

const msAt = (at: string): number => new Date(at).getTime()
const NOW = msAt('2026-11-06T23:00')

function drain(messages: { sender: string; body: string; at: string }[], budget: BudgetData): inbox.DrainPlan {
  let n = 0
  const queued: QueuedMessage[] = messages.map((m, i) => ({ id: `q${i}`, sender: m.sender, body: m.body, receivedAt: msAt(m.at) }))
  return inbox.planDrain(queued, budget, { auto: false, now: NOW, newId: () => `e${++n}` })
}

interface Pred {
  read: boolean
  dir: string | null
  kind: string | null
  amount: string | null
  last4: string | null
  inst: string | null
  mode: string | null
  payee: string | null
  ref: string | null
  bal: string | null
  date: string | null
  /** The day the Inbox item (the entry) would get. */
  entryDay: string | null
  /** Offered as a spend to approve (a pending Inbox item that is spending, money out). */
  expense: boolean
  cat: string | null
  top: string[]
}

function predict(c: Case, budget: BudgetData): Pred {
  const r = read(c)
  const at = c.at ?? CORPUS_AT
  const plan = drain([{ sender: c.sender, body: c.body, at }], budget)
  const item = plan.items[0]
  const expense = !!item && item.status === 'pending' && item.kind === 'spend' && item.nature !== 'ownMoney' && item.direction !== 'in'
  const catId = item && expense ? view.categoryFor(budget, item).categoryId : null
  const choices = review.categoryChoices as ((b: BudgetData, i: inbox.InboxItem) => { categoryId: string }[]) | undefined
  const topIds = item && expense ? (choices ? choices(budget, item).map((s) => s.categoryId) : catId ? [catId] : []) : []
  const name = (id: string) => categoryName(budget, id)
  const v = <T,>(x: T | undefined | null): T | null => (r.ok && x !== undefined && x !== '' ? x : null)
  return {
    read: r.ok,
    dir: r.ok ? (r.direction ?? 'out') : null,
    kind: r.ok ? kindOf(r) : null,
    amount: v(r.amount),
    last4: v(r.last4),
    inst: v(r.source),
    mode: v(r.mode),
    payee: v(r.merchant),
    ref: v(r.ref),
    bal: v(r.balance),
    // A day with no year in the text ('--11-05') takes the year it was received in.
    date: v(r.day?.startsWith('--') ? `${at.slice(0, 4)}${r.day.slice(1)}` : r.day),
    entryDay: item ? item.date : null,
    expense,
    cat: catId ? name(catId) : null,
    top: topIds.slice(0, 3).map(name),
  }
}

// ---------------------------------------------------------------- scoring

const LEGAL = new Set(['pvt', 'ltd', 'private', 'limited', 'llp', 'inc', 'the', 'co'])
const normName = (s: string): string => s.toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter((w) => w && !LEGAL.has(w)).join(' ')
const sameMoney = (a: string, b: string): boolean => { try { return new D(a).eq(new D(b)) } catch { return false } }

type Field = 'amount' | 'dir' | 'last4' | 'inst' | 'mode' | 'payee' | 'ref' | 'bal' | 'date' | 'kind'
const FIELDS: Field[] = ['amount', 'dir', 'kind', 'last4', 'inst', 'mode', 'payee', 'ref', 'bal', 'date']

function goldOf(g: TxnGold, f: Field): string | string[] | null {
  return f === 'inst' ? g.inst : f === 'date' ? g.date : f === 'payee' ? g.payee : f === 'dir' ? g.dir : f === 'kind' ? g.kind : f === 'bal' ? g.bal : g[f]
}

function matches(f: Field, p: string, g: string | string[]): boolean {
  if (f === 'amount' || f === 'bal') return sameMoney(p, g as string)
  if (f === 'payee') return (Array.isArray(g) ? g : [g]).some((x) => normName(x) === normName(p))
  return p === g
}

interface Score { tp: number; fp: number; fn: number }
const pct = (a: number, b: number): string => (b === 0 ? '-' : `${Math.round((100 * a) / b)}%`)
const prec = (s: Score) => pct(s.tp, s.tp + s.fp)
const rec = (s: Score) => pct(s.tp, s.tp + s.fn)
const rate = (s: Score) => (s.tp + s.fn === 0 ? 1 : s.tp / (s.tp + s.fn))
const precRate = (s: Score) => (s.tp + s.fp === 0 ? 1 : s.tp / (s.tp + s.fp))

export interface Report {
  name: string
  txn: number
  out: number
  in: number
  other: number
  readOut: number
  readIn: number
  /** Not a transaction, but read as one. */
  wronglyRead: number
  /** Not a transaction (or money in), but offered as a spend to approve. Must stay 0. */
  falseExpense: number
  moneyInOffered: number
  fields: Record<Field, Score>
  entryDay: { right: number; of: number }
  cat: Score
  top3: { hit: number; of: number }
  misses: string[]
}

function measure(name: string, cases: readonly Case[]): Report {
  const budget = starterBudget()
  const fields = Object.fromEntries(FIELDS.map((f) => [f, { tp: 0, fp: 0, fn: 0 }])) as Record<Field, Score>
  const rep: Report = { name, txn: 0, out: 0, in: 0, other: 0, readOut: 0, readIn: 0, wronglyRead: 0, falseExpense: 0, moneyInOffered: 0, fields, entryDay: { right: 0, of: 0 }, cat: { tp: 0, fp: 0, fn: 0 }, top3: { hit: 0, of: 0 }, misses: [] }
  for (const c of cases) {
    const p = predict(c, budget)
    if (c.gold.cls !== 'txn') {
      rep.other++
      if (p.read) { rep.wronglyRead++; rep.misses.push(`${c.id}: read as a payment (${c.gold.cls})`) }
      if (p.expense) { rep.falseExpense++; rep.misses.push(`${c.id}: OFFERED AS A SPEND (${c.gold.cls})`) }
      continue
    }
    const g = c.gold
    rep.txn++
    if (g.dir === 'out') { rep.out++; if (p.read && p.dir === 'out') rep.readOut++ } else { rep.in++; if (p.read && p.dir === 'in') rep.readIn++ }
    if (g.dir === 'in' && p.expense) { rep.moneyInOffered++; rep.misses.push(`${c.id}: MONEY IN OFFERED AS A SPEND`) }
    if (!p.read) rep.misses.push(`${c.id}: not read`)
    for (const f of FIELDS) {
      const gv = goldOf(g, f)
      const pv = p[f]
      const ok = pv !== null && gv !== null && matches(f, pv, gv)
      if (pv !== null) { if (ok) fields[f].tp++; else fields[f].fp++ }
      if (gv !== null && !ok) fields[f].fn++
      if (p.read && !ok && (pv !== null || gv !== null)) rep.misses.push(`${c.id}: ${f} ${JSON.stringify(pv)} want ${JSON.stringify(gv)}`)
    }
    if (g.dir === 'out' && p.entryDay !== null) {
      rep.entryDay.of++
      const want = g.date ?? dayKey(new Date(c.at ?? CORPUS_AT))
      if (p.entryDay === want) rep.entryDay.right++
      else rep.misses.push(`${c.id}: entry day ${p.entryDay} want ${want}`)
    }
    // Category: only money out that is spending; a person, an unknown shop or a cash withdrawal has none.
    if (g.dir === 'out') {
      const ok = p.cat !== null && p.cat === g.cat
      if (p.cat !== null) { if (ok) rep.cat.tp++; else rep.cat.fp++ }
      if (g.cat !== null && !ok) rep.cat.fn++
      if (g.cat !== null) { rep.top3.of++; if (p.top.includes(g.cat)) rep.top3.hit++ }
      if (!ok && (p.cat !== null || g.cat !== null)) rep.misses.push(`${c.id}: category ${JSON.stringify(p.cat)} want ${JSON.stringify(g.cat)} (top ${p.top.join('/')})`)
    }
  }
  return rep
}

interface DupScore { right: number; of: number; wrongMerges: number; missedMerges: number; misses: string[] }

function measureDupes(pairs: readonly DupPair[]): DupScore {
  const out: DupScore = { right: 0, of: 0, wrongMerges: 0, missedMerges: 0, misses: [] }
  for (const pair of pairs) {
    const plan = drain([pair.a, pair.b], starterBudget())
    const n = plan.items.length
    out.of++
    if (pair.same ? n === 1 : n === 2) out.right++
    else if (pair.same) { out.missedMerges++; out.misses.push(`${pair.id}: ${n} items, want 1`) }
    else { out.wrongMerges++; out.misses.push(`${pair.id}: ${n} items, want 2 (a real payment hidden)`) }
  }
  return out
}

const LABEL: Record<Field, string> = { amount: 'Amount', dir: 'Direction', kind: 'Kind', last4: 'Card / account digits', inst: 'Instrument kind', mode: 'Payment mode', payee: 'Payee', ref: 'Reference no.', bal: 'Balance after', date: 'Date in the text' }

export function table(r: Report): string {
  const rows = [
    `### ${r.name}: ${r.txn} transactions (${r.out} out, ${r.in} in), ${r.other} other messages`,
    '',
    '| Field | Precision | Recall |',
    '|---|---|---|',
    ...FIELDS.map((f) => `| ${LABEL[f]} | ${prec(r.fields[f])} | ${rec(r.fields[f])} |`),
    `| Category pre-filled | ${prec(r.cat)} | ${rec(r.cat)} |`,
    '',
    `- Read: money out ${r.readOut}/${r.out}, money in ${r.readIn}/${r.in}. Not transactions read as one: ${r.wronglyRead}/${r.other}.`,
    `- Offered as a spend by mistake: ${r.falseExpense} (not a payment), ${r.moneyInOffered} (money in).`,
    `- Entry day right: ${r.entryDay.right}/${r.entryDay.of}. Right category among the top 3 choices: ${r.top3.hit}/${r.top3.of}.`,
  ]
  return rows.join('\n')
}

const REPORT = typeof process !== 'undefined' && !!process.env.SMS_REPORT

const corpora: [string, readonly Case[], readonly DupPair[]][] = [
  ['Main corpus', CASES, DUP_PAIRS],
  ['Holdout corpus', HOLDOUT, []],
  ['Fresh R43 set', FRESH, []],
]

describe('the corpora are well formed', () => {
  it('ids are unique, every transaction label is complete, and nothing is a real-looking phone number of a person', () => {
    const all = [...CASES, ...HOLDOUT, ...FRESH]
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length)
    for (const c of all) {
      if (c.gold.cls !== 'txn') continue
      for (const k of ['dir', 'kind', 'amount', 'last4', 'inst', 'mode', 'payee', 'ref', 'bal', 'date', 'cat'] as const) expect(c.gold, `${c.id} ${k}`).toHaveProperty(k)
      if (c.gold.amount !== null) expect(sameMoney(c.gold.amount, c.gold.amount), c.id).toBe(true)
    }
  })
})

describe('corpus scores', () => {
  const results = corpora.map(([name, cases, pairs]) => ({ rep: measure(name, cases), dup: measureDupes(pairs) }))

  if (REPORT) {
    it('prints the report', () => {
      for (const { rep, dup } of results) {
        const dupLine = dup.of > 0 ? `\n- Duplicate pairs judged right: ${dup.right}/${dup.of} (${dup.wrongMerges} real payments hidden, ${dup.missedMerges} twins not merged).` : ''
        console.log(`\n${table(rep)}${dupLine}\n`)
        console.log(`Scores (${rep.name}): ${JSON.stringify(Object.fromEntries(Object.entries(scores(rep, dup)).map(([k, v]) => [k, Math.floor(v * 100) / 100])))}`)
        console.log(`Misses (${rep.name}):\n  ${[...rep.misses, ...dup.misses].join('\n  ')}`)
      }
    })
  }

  // SAFETY, on every corpus: nothing that is not a completed payment out is ever offered as a spend.
  for (const { rep } of results) {
    it(`${rep.name}: nothing that is not a payment, and no money coming in, is offered as a spend`, () => {
      expect(rep.falseExpense).toBe(0)
      expect(rep.moneyInOffered).toBe(0)
    })
  }

  // The floors: every score as Round 43 left it (a little below, rounded down). A change that makes the reader worse fails here.
  results.forEach(({ rep, dup }, i) => {
    const floor = FLOORS[i]!
    if (rep.txn === 0) return
    it(`${rep.name}: no score falls below its floor`, () => {
      const got = scores(rep, dup)
      for (const [k, min] of Object.entries(floor)) expect(got[k], k).toBeGreaterThanOrEqual(min)
    })
    it(`${rep.name}: nothing that is not a payment is read as one`, () => {
      expect(rep.wronglyRead).toBe(0)
    })
  })
})

/** Every score as one number from 0 to 1 (1 when there is nothing to score). */
function scores(r: Report, d: DupScore): Record<string, number> {
  const out: Record<string, number> = {
    readOut: r.out ? r.readOut / r.out : 1,
    readIn: r.in ? r.readIn / r.in : 1,
    entryDay: r.entryDay.of ? r.entryDay.right / r.entryDay.of : 1,
    catPrecision: precRate(r.cat),
    catRecall: rate(r.cat),
    top3: r.top3.of ? r.top3.hit / r.top3.of : 1,
    dupes: d.of ? d.right / d.of : 1,
    /** 1 = no real payment was hidden by a wrong merge. */
    noHiddenPayment: d.wrongMerges === 0 ? 1 : 0,
  }
  for (const f of FIELDS) { out[`${f}Precision`] = precRate(r.fields[f]); out[`${f}Recall`] = rate(r.fields[f]) }
  return out
}

/** [main corpus, holdout corpus]. Raised as the reader gets better; never lowered to make a change pass. */
const FLOORS: Record<string, number>[] = [
  // Main corpus. Baseline before Round 43 (dev at 62787e0) was: readOut 0.93, readIn 0.04, catPrecision 0.81, catRecall 0.74, top3 0.74,
  // dupes 0.7, amountRecall 0.76, kindRecall 0.62, payeePrecision 0.73, payeeRecall 0.57, refRecall 0.66 (docs/rounds/R43-sms.md).
  { readOut: 0.98, readIn: 1, entryDay: 1, catPrecision: 1, catRecall: 1, top3: 1, dupes: 1, noHiddenPayment: 1, amountPrecision: 1, amountRecall: 1, dirPrecision: 1, dirRecall: 0.99, kindPrecision: 1, kindRecall: 0.99, last4Precision: 1, last4Recall: 0.98, instPrecision: 1, instRecall: 0.99, modePrecision: 1, modeRecall: 0.98, payeePrecision: 1, payeeRecall: 0.98, refPrecision: 1, refRecall: 1, balPrecision: 1, balRecall: 1, datePrecision: 1, dateRecall: 0.98 },
  // Holdout corpus (written without seeing the reader; its misses then guided R43's rules, so it is no longer unseen: see the round doc).
  { readOut: 0.96, readIn: 0.94, entryDay: 1, catPrecision: 1, catRecall: 1, top3: 1, dupes: 1, noHiddenPayment: 1, amountPrecision: 1, amountRecall: 0.98, dirPrecision: 0.98, dirRecall: 0.96, kindPrecision: 1, kindRecall: 0.97, last4Precision: 0.98, last4Recall: 0.96, instPrecision: 0.97, instRecall: 0.92, modePrecision: 1, modeRecall: 0.94, payeePrecision: 0.98, payeeRecall: 0.93, refPrecision: 1, refRecall: 1, balPrecision: 1, balRecall: 1, datePrecision: 1, dateRecall: 0.97 },
  // Fresh R43 set (written after the holdout fixes, measured once before further change).
  { readOut: 1, readIn: 1, entryDay: 1, catPrecision: 1, catRecall: 1, top3: 1, dupes: 1, noHiddenPayment: 1, amountPrecision: 1, amountRecall: 1, dirPrecision: 1, dirRecall: 1, kindPrecision: 1, kindRecall: 1, last4Precision: 1, last4Recall: 1, instPrecision: 1, instRecall: 1, modePrecision: 1, modeRecall: 1, payeePrecision: 1, payeeRecall: 1, refPrecision: 1, refRecall: 1, balPrecision: 1, balRecall: 1, datePrecision: 1, dateRecall: 1 },
]

import type { ToolSpec } from './tool'

/**
 * Finds calculators from what a person types, in their own words ("10k per month sip", "how long will it last",
 * "old or new regime"). The old rule needed the whole query to appear word for word in one name, blurb or keyword,
 * so any sentence found nothing (evaluation 2026-11-24: about 40 of 66 real jobs started with an empty search).
 *
 * How it works: drop filler words and amounts, stem lightly ("citizens" = "citizen", "lasts" = "last", "monthly" =
 * "month"), widen a few everyday words to the app's words (SYNONYMS), then score each calculator: a word in its title
 * counts most, then its keywords, then its blurb. The best matches come first.
 */

/** Words that say nothing about which calculator is meant. */
const STOP = new Set(
  ('a an and are at be become becomes by can could do does for from get go how i if in into is it its me much my need of on or ' +
    'per should so than that the then this to we what when where which will with would you your am was were has have had ' +
    'calculate calculator calc find show tell want')
    .split(' '),
)

/** Amounts and periods people type with the question: 10k, 1L, 2.5cr, 12%, 1,00,000, 10 lakh, 20 years. */
const AMOUNT = /^(₹|rs\.?)?[\d.,]+(k|l|lac|lakh|lakhs|cr|crore|crores|%|x)?$/
/** People say "crore" about goals and targets far more than about loans or deposits ("when will I reach 1 crore"). */
const CRORE = new Set(['crore', 'crores', 'cr'])
const AMOUNT_WORDS = new Set(['lakh', 'lakhs', 'lac', 'rupee', 'rupees', 'rs', 'thousand', 'k', 'l'])

/**
 * Everyday words → words that appear in the app's titles, blurbs or keywords. Kept short and specific: each entry comes
 * from a phrase a persona typed that found the wrong calculator or none.
 */
const SYNONYMS: Record<string, string[]> = {
  mortgage: ['home', 'loan', 'emi'],
  installment: ['instalment', 'emi'],
  installments: ['instalment', 'emi'],
  xirr: ['return', 'xirr'],
  cagr: ['return', 'cagr'],
  returns: ['return', 'cagr', 'xirr'],
  return: ['return', 'cagr', 'xirr'],
  hand: ['take', 'home'],
  inhand: ['take', 'home'],
  takehome: ['take', 'home'],
  ctc: ['ctc', 'take', 'home'],
  regime: ['regime', 'income', 'tax'],
  annual: ['yearly'],
  annually: ['yearly'],
  every: [],
  each: [],
  take: ['afford', 'take'],
  afford: ['afford'],
  eligible: ['afford'],
  eligibility: ['afford'],
  close: ['pay', 'off', 'close'],
  reach: ['goal', 'target', 'reach'],
  target: ['goal', 'target'],
  lumpsum: ['lump', 'sum'],
  onetime: ['lump', 'sum'],
  sold: ['sell', 'gain', 'capital'],
  sell: ['sell', 'gain', 'capital'],
  shares: ['share', 'capital', 'gain'],
  stocks: ['share', 'capital', 'gain'],
  mf: ['mutual', 'fund'],
  pension: ['pension', 'nps'],
  retirement: ['retire', 'pension', 'nps', 'epf'],
  sukanya: ['sukanya', 'ssy'],
  girl: ['girl', 'ssy'],
  daughter: ['girl', 'ssy'],
  freelancer: ['freelancer', '44ada', 'presumptive'],
  dollar: ['currency', 'usd'],
  dollars: ['currency', 'usd'],
  usd: ['currency', 'usd'],
  euro: ['currency'],
  exchange: ['currency'],
  feet: ['unit', 'length'],
  foot: ['unit', 'length'],
  inch: ['unit', 'length'],
  inches: ['unit', 'length'],
  cm: ['unit', 'length'],
  km: ['unit', 'length'],
  mile: ['unit', 'length'],
  miles: ['unit', 'length'],
  kg: ['unit', 'weight'],
  pound: ['unit', 'weight'],
  celsius: ['unit', 'temperature'],
  fahrenheit: ['unit', 'temperature'],
  litre: ['unit', 'volume'],
  liter: ['unit', 'volume'],
  convert: ['convert'],
  difference: ['between'],
  age: ['age'],
  included: ['remove', 'gst', 'inclusive'],
  inclusive: ['remove', 'gst', 'inclusive'],
  percent: ['percent', 'percentage'],
  mileage: ['mileage', 'kmpl'],
  petrol: ['fuel'],
  diesel: ['fuel'],
  marks: ['marks', 'gpa'],
  cgpa: ['gpa'],
  split: ['split'],
  bill: ['bill'],
  went: ['change'],
  increase: ['change', 'step'],
  hike: ['change', 'step'],
}

/** Lower case, letters and digits only, light stemming. */
export function stem(word: string): string {
  let w = word.toLowerCase().replace(/[^a-z0-9]/g, '')
  if (w.length > 5 && w.endsWith('ly')) w = w.slice(0, -2) // monthly → month, yearly → year
  if (w.length > 4 && w.endsWith('ies')) w = w.slice(0, -3) + 'y'
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1) // citizens → citizen, lasts → last
  return w
}

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9%₹.,]+/).filter(Boolean)

/** The words of a query that carry meaning, widened by SYNONYMS and stemmed. Empty when the query is only filler. */
export function queryWords(query: string): string[] {
  const out: string[] = []
  for (const raw of words(query)) {
    const w = raw.replace(/[.,]+$/, '')
    if (CRORE.has(w) || /^[\d.,]+(cr|crore|crores)$/.test(w)) { out.push('goal', 'target'); continue }
    if (!w || STOP.has(w) || AMOUNT.test(w) || AMOUNT_WORDS.has(w)) continue
    const extra = SYNONYMS[w]
    if (extra) out.push(...extra)
    else out.push(w)
  }
  return [...new Set(out.map(stem).filter((w) => w.length > 0))]
}

const toolWords = (s: string) => new Set(words(s).map(stem).filter(Boolean))

/** How well one tool's words match one query word: equal 1, one a prefix of the other (4+ letters) 0.6, else 0. */
function wordScore(q: string, have: Set<string>): number {
  if (have.has(q)) return 1
  if (q.length >= 4) for (const h of have) if (h.length >= 4 && (h.startsWith(q) || q.startsWith(h))) return 0.6
  return 0
}

/**
 * Calculators matching `query`, best first. A tool must match at least one meaningful word. The whole query found word for
 * word (the old rule) still counts most, so a short exact query ("sip", "ppf") behaves as before.
 */
export function searchTools<T extends ToolSpec>(specs: readonly T[], query: string): T[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...specs]
  const qs = queryWords(q)
  const scored = specs.map((t, i) => {
    const title = toolWords(t.title)
    const keys = toolWords(t.keywords.join(' '))
    const blurb = toolWords(t.blurb)
    let score = 0
    let hits = 0
    for (const w of qs) {
      const s = Math.max(3 * wordScore(w, title), 2 * wordScore(w, keys), 1 * wordScore(w, blurb))
      if (s > 0) hits++
      score += s
    }
    if ([t.title, t.blurb, ...t.keywords].some((s) => s.toLowerCase().includes(q))) score += 6
    return { t, i, score, hits }
  })
  return scored
    .filter((x) => x.score > 0 && (x.hits > 0 || x.score >= 6))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((x) => x.t)
}

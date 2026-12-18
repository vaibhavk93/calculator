import { D } from '../engine'
import {
  MAX_HOLDINGS,
  MAX_VALUES,
  STALE_DAYS,
  NEW_OWE_KINDS,
  OWE_KINDS,
  OWE_TYPES,
  OWN_TYPES,
  daysBetween,
  isAmount,
  isDay,
  isHoldingKind,
  isTypedCardDue,
  oweGroupOf,
  sideOf,
  withValue,
  type ChangeSince,
  type Holding,
  type HoldingKind,
  type HoldingSide,
  type HoldingValue,
  type NetWorthParts,
  type NetWorthSplit,
  type OweGroup,
} from '../engine/investments/portfolio'

/**
 * Portfolio data on the phone: the types, the words, the form checks and the sanitiser. The maths is in
 * engine/investments/portfolio.ts. docs/THE-PLAN.md, "Portfolio P1". Rupees only; there is no currency field.
 */
export type { ChangeSince, Holding, HoldingKind, HoldingSide, HoldingValue, NetWorthParts, NetWorthSplit, OweGroup }
export { MAX_HOLDINGS, MAX_VALUES, NEW_OWE_KINDS, OWE_KINDS, OWE_TYPES, OWN_TYPES, STALE_DAYS, isTypedCardDue, oweGroupOf, sideOf }

export const MAX_HOLDING_NAME = 60
export const MIN_VALUE_DAY = '2000-01-01'
const MAX_AMOUNT = new D('1000000000000') // 1,00,000 crore: far above anything real, keeps the maths bounded

/** What each kind is called on screen. */
export const KIND_LABEL: Record<HoldingKind, string> = {
  bank: 'Bank accounts',
  fd_rd: 'Fixed and recurring deposits',
  stocks: 'Stocks',
  mutual_funds: 'Mutual funds',
  reits: 'REITs and InvITs',
  bonds: 'Bonds',
  sgb: 'Sovereign gold bonds',
  gold: 'Gold',
  property: 'Property',
  nps: 'NPS',
  epf: 'EPF',
  ppf: 'PPF',
  stocks_mf: 'Stocks and mutual funds (old group)',
  retirement: 'EPF, PPF, NPS (old group)',
  other: 'Other',
  loan: 'Loans',
  card_debt: 'Card dues',
  home_loan: 'Home loans',
  car_loan: 'Car loans',
  personal_loan: 'Personal loans',
  education_loan: 'Education loans',
  gold_loan: 'Gold loans',
  owed_person: 'Owed to people',
}
/** The short, singular form for the add form's picker ("Bank account", "Loan"). */
export const KIND_ONE: Record<HoldingKind, string> = {
  bank: 'Bank account',
  fd_rd: 'Fixed or recurring deposit',
  stocks: 'Stocks (shares)',
  mutual_funds: 'Mutual funds',
  reits: 'REITs or InvITs',
  bonds: 'Bonds',
  sgb: 'Sovereign gold bonds (SGB)',
  gold: 'Gold',
  property: 'Property',
  nps: 'NPS',
  epf: 'EPF',
  ppf: 'PPF',
  stocks_mf: 'Stocks and mutual funds (old group)',
  retirement: 'EPF, PPF, NPS (old group)',
  other: 'Other thing I own',
  loan: 'Loan (I owe this)',
  card_debt: 'Card due (I owe this)',
  home_loan: 'Home loan (I owe this)',
  car_loan: 'Car loan (I owe this)',
  personal_loan: 'Personal loan (I owe this)',
  education_loan: 'Education loan (I owe this)',
  gold_loan: 'Gold loan (I owe this)',
  owed_person: 'Owed to a person (I owe this)',
}

/**
 * The type names the Design R1 Net worth pages use ("type", never "kind"; docs/budget/27-net-worth-flow.md section 8).
 * 'loan' is the owe side's "Other" and is named "Other loan" wherever it appears outside its own chip list.
 */
export const TYPE_NAME: Record<HoldingKind, string> = {
  bank: 'Bank account',
  fd_rd: 'Fixed or recurring deposit',
  stocks: 'Stocks',
  mutual_funds: 'Mutual funds',
  reits: 'REITs and InvITs',
  bonds: 'Bonds',
  sgb: 'Sovereign gold bonds',
  gold: 'Gold',
  property: 'Property',
  nps: 'NPS',
  epf: 'EPF',
  ppf: 'PPF',
  other: 'Other',
  stocks_mf: 'Stocks and mutual funds (old group)',
  retirement: 'EPF, PPF, NPS (old group)',
  home_loan: 'Home loan',
  car_loan: 'Car loan',
  personal_loan: 'Personal loan',
  education_loan: 'Education loan',
  gold_loan: 'Gold loan',
  owed_person: 'Owed to a person',
  loan: 'Other loan',
  card_debt: 'Card due',
}

/** The word on a type chip: inside the own or owe chip list, both "Other" types are just "Other". */
export const typeChip = (kind: HoldingKind): string => (kind === 'loan' ? 'Other' : TYPE_NAME[kind])

/** The two groups under "What you owe". */
export const OWE_GROUP_LABEL: Record<OweGroup, string> = { loans: 'Loans', card_bills: 'Card bills' }
/** The note on a card due the person typed in by hand (gap 15). */
export const TYPED_BY_YOU = 'typed by you'

/** A real day, today at most. Used by the add and update forms and by the store. `today` is 'YYYY-MM-DD'. */
export function validateValueDay(day: string, today: string): string | null {
  if (!isDay(day)) return 'Pick a date'
  if (day < MIN_VALUE_DAY) return 'Pick a date from the year 2000 onward'
  if (day > today) return 'A value cannot be dated in the future'
  return null
}

/** A positive amount in rupees, up to 2 decimals. Accepts what the money box produces (commas and the rupee sign are dropped first). */
export function validateHoldingAmount(text: string): string | null {
  const clean = text.replace(/[,₹\s]/g, '')
  if (!/^(\d+\.?\d*|\.\d+)$/.test(clean)) return 'Enter an amount above zero'
  const v = new D(clean)
  if (v.isZero()) return 'Enter an amount above zero'
  if (v.decimalPlaces() > 2) return 'Use up to 2 decimal places'
  if (v.gt(MAX_AMOUNT)) return 'That amount is too large'
  return null
}

/** The clean plain string for an amount that passed `validateHoldingAmount`. */
export const cleanHoldingAmount = (text: string): string => new D(text.replace(/[,₹\s]/g, '')).toFixed()

export const cleanHoldingName = (name: string): string => name.replace(/\s+/g, ' ').trim().slice(0, MAX_HOLDING_NAME)

export function validateHolding(d: { name: string; kind: string; amount: string; date: string }, today: string): { name?: string; kind?: string; amount?: string; date?: string } {
  const out: { name?: string; kind?: string; amount?: string; date?: string } = {}
  if (!cleanHoldingName(d.name)) out.name = 'Give it a name'
  if (!isHoldingKind(d.kind)) out.kind = 'Pick what kind it is'
  const amount = validateHoldingAmount(d.amount)
  if (amount) out.amount = amount
  const date = validateValueDay(d.date, today)
  if (date) out.date = date
  return out
}

export type ValueUpdate = { id: string; amount: string }
export type ValueUpdatesResult = { ok: true; portfolio: Holding[] } | { ok: false; id: string | null; error: string }

/**
 * "Update N values": every listed holding gets a value on `date`, all or nothing. An amount equal to the current one is saved too,
 * so it is re-dated ("the rest are saved as checked today"). A value already on `date` is replaced. Fails, changing nothing, on an
 * empty list, a bad day, a day before a holding's latest value, a repeated id, a holding that is missing or deleted, or a bad
 * amount; `id` names the holding at fault.
 */
export function applyValueUpdates(portfolio: readonly Holding[], updates: readonly ValueUpdate[], date: string, today: string): ValueUpdatesResult {
  if (updates.length === 0) return { ok: false, id: null, error: 'Nothing to save' }
  const dayError = validateValueDay(date, today)
  if (dayError) return { ok: false, id: null, error: dayError }
  const next = new Map<string, HoldingValue[]>()
  for (const u of updates) {
    if (next.has(u.id)) return { ok: false, id: u.id, error: 'Each holding can be updated once at a time' }
    const h = portfolio.find((x) => x.id === u.id && x.deletedAt === null)
    if (!h) return { ok: false, id: u.id, error: 'That holding is no longer here' }
    // A day before its current value would invent a past value and leave the current one as it was.
    const latest = h.values.reduce((a, v) => (v.date > a ? v.date : a), '')
    if (date < latest) return { ok: false, id: u.id, error: 'Pick a day on or after its latest value' }
    const bad = typeof u.amount === 'string' ? validateHoldingAmount(u.amount) : 'Enter an amount above zero'
    if (bad) return { ok: false, id: u.id, error: bad }
    next.set(u.id, withValue(h.values, { date, amount: cleanHoldingAmount(u.amount) }))
  }
  return { ok: true, portfolio: portfolio.map((h) => (next.has(h.id) ? { ...h, values: next.get(h.id)! } : h)) }
}

/** "updated today", "updated yesterday", "updated 41 days ago". Never colour alone: the word "old" is added by the screen past STALE_DAYS. */
export function updatedWords(date: string, today: string): string {
  const n = daysBetween(date, today)
  if (n <= 0) return 'updated today'
  if (n === 1) return 'updated yesterday'
  return `updated ${n} days ago`
}

export const isOld = (date: string, today: string): boolean => daysBetween(date, today) > STALE_DAYS

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** A value saved in a time zone ahead of this one can look a day early or late; one day of room, so it is never thrown away. */
const dayAfter = (today: string): string => {
  const [y = 1970, m = 1, d = 1] = today.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + 1))
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`
}
const localToday = (): string => {
  const n = new Date()
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`
}

/**
 * Whatever was in storage or a backup, turned into valid holdings. Never throws; old data with no portfolio gives [].
 * Drops: junk, unknown kinds, repeated ids, holdings with no name or no good value, values with a bad date, a future date, or
 * an amount that is not a positive plain number. On one day the LATER value in the list wins. Values are put in date order and
 * capped (the oldest go). Only live holdings count toward MAX_HOLDINGS (the ones in Trash do not), with a hard stop for damaged files.
 */
export function sanitizePortfolio(raw: unknown, today: string = localToday()): Holding[] {
  if (!Array.isArray(raw)) return []
  const latestDay = dayAfter(today)
  const out: Holding[] = []
  const seen = new Set<string>()
  let liveCount = 0
  for (const item of raw) {
    if (!isObject(item)) continue
    const { id, kind } = item
    if (typeof id !== 'string' || id === '' || id.length > 64 || seen.has(id) || !isHoldingKind(kind)) continue
    const name = typeof item.name === 'string' ? cleanHoldingName(item.name) : ''
    if (!name) continue
    let values: HoldingValue[] = []
    // Newest-capped inside withValue; a long junk list is cut first so one damaged holding cannot cost time.
    for (const v of (Array.isArray(item.values) ? item.values : []).slice(0, MAX_VALUES * 4)) {
      if (!isObject(v) || !isDay(v.date) || v.date < MIN_VALUE_DAY || v.date > latestDay || !isAmount(v.amount) || new D(v.amount).gt(MAX_AMOUNT)) continue
      values = withValue(values, { date: v.date, amount: v.amount })
    }
    if (values.length === 0) continue
    const deletedAt = typeof item.deletedAt === 'number' && Number.isFinite(item.deletedAt) ? item.deletedAt : null
    seen.add(id)
    out.push({ id, name, kind, deletedAt, values })
    if (deletedAt === null) liveCount++
    if (liveCount >= MAX_HOLDINGS || out.length >= MAX_HOLDINGS * 2) break
  }
  return out
}

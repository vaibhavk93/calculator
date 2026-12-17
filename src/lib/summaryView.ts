import { D, type Dec } from '../engine'
import { cardBill } from './cardBill'
import { entryKind } from './dayView'
import {
  SETTLEMENT_LABEL,
  categoryName,
  countsAsSpend,
  daysInMonth,
  instrumentLabel,
  limitState,
  monthKey,
  signedAmount,
  summarise,
  type BudgetData,
  type BudgetExpense,
} from './budget'

/** One day of the month with what it cost, for the Summary's "Day" section. */
export interface TopDay {
  date: string
  total: Dec
  count: number
  /** The notes (or category names) of its biggest entries, biggest first, at most two. */
  names: string[]
}

/** The `n` most expensive days of the entries given (spending only; a refund lowers its day). Ties: newest day first. */
export function topDays(budget: Pick<BudgetData, 'categories'>, entries: readonly BudgetExpense[], n: number): TopDay[] {
  const byDay = new Map<string, BudgetExpense[]>()
  for (const e of entries) if (countsAsSpend(e)) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e])
  const out: TopDay[] = []
  for (const [date, list] of byDay) {
    const total = list.reduce((t, e) => t.plus(signedAmount(e)), new D(0))
    const names = [...list]
      .sort((a, b) => new D(b.amount).comparedTo(new D(a.amount)))
      .slice(0, 2)
      .map((e) => e.note || categoryName(budget, e.categoryId))
    out.push({ date, total, count: list.length, names })
  }
  return out.filter((d) => d.total.gt(0)).sort((a, b) => b.total.comparedTo(a.total) || (a.date < b.date ? 1 : -1)).slice(0, n)
}

/** "Nykaa, Blinkit", "Swiggy and 1 more", or "1 entry": the line under a day on the Summary. */
export function dayNames(d: TopDay): string {
  if (d.count === 1 && d.names[0] === '') return '1 entry'
  if (d.count <= 2) return d.names.join(', ')
  return `${d.names[0]} and ${d.count - 1} more`
}

/**
 * What an even spread of the limit would have cost by today ("Fair share so far"): limit x day of the month / days in the month.
 * Only for the month it is now; null for any other month or without a limit.
 */
export function fairShare(limit: Dec | null, month: string, now: Date): Dec | null {
  if (limit === null || month !== monthKey(now)) return null
  return limit.times(now.getDate()).div(daysInMonth(month)).toDecimalPlaces(0)
}

/** The track a category's spending is drawn on: it ends a quarter past the limit (or the spend, when that is more), so the limit tick sits at four fifths. */
export function limitTrack(spent: Dec, limit: Dec): { ceiling: Dec; fillPct: number; tickPct: number } {
  const quarter = limit.times(1.25)
  const ceiling = spent.gt(quarter) ? spent : quarter
  if (ceiling.lte(0)) return { ceiling: new D(0), fillPct: 0, tickPct: 100 }
  const pct = (v: Dec) => Math.max(0, Math.min(100, v.div(ceiling).times(100).toNumber()))
  return { ceiling, fillPct: pct(spent), tickPct: pct(limit) }
}

export interface EntryMoves {
  /** What the entry does to the figures today, one plain sentence each, before anyone edits or deletes it. */
  lines: string[]
  /** What deleting it takes back. */
  ifDeleted: string
}

/**
 * The entry read view's "what this moves": which month and category total it sits in, how its category stands against the limit,
 * and, for a credit card, what it adds to the bill. Worked out from the entries; nothing is stored.
 */
export function entryMoves(
  budget: BudgetData,
  e: BudgetExpense,
  today: string,
  f: { money: (v: Dec) => string; date: (key: string) => string; month: (key: string) => string },
): EntryMoves {
  const amount = new D(e.amount)
  const inst = e.instrumentId === null ? undefined : budget.instruments.find((i) => i.id === e.instrumentId)
  if (e.settlement === 'cardBill') {
    const name = inst ? instrumentLabel(inst) : 'the card'
    return { lines: [`Lowers what you owe on ${name} by ${f.money(amount)}`, 'Not counted as spending'], ifDeleted: `${name} shows ${f.money(amount)} more owed again.` }
  }
  if (e.settlement) {
    return { lines: [`${SETTLEMENT_LABEL[e.settlement]}: money moved, not spent`, 'Not counted as spending'], ifDeleted: 'No total changes; only this record goes.' }
  }
  if (entryKind(e) === 'income') return { lines: ['Money in, not counted as spending'], ifDeleted: 'No spending total changes; only this record goes.' }
  const mk = e.date.slice(0, 7)
  const refund = e.refund === true
  const name = categoryName(budget, e.categoryId)
  const lines: string[] = [`${refund ? 'Takes' : 'Counts'} ${f.money(amount)} ${refund ? 'off' : 'in'} ${f.month(mk)}${e.categoryId === null ? '' : ` and in ${name}`}`]
  if (e.categoryId !== null) {
    const s = summarise(budget, mk)
    const line = s.lines.flatMap((l) => [l, ...l.children]).find((l) => l.id === e.categoryId)
    if (line?.limit) {
      const state = limitState(line.spent, line.limit)
      lines.push(`${name} stands at ${f.money(line.spent)} of ${f.money(line.limit)}${state === 'over' ? ', over its limit' : ''}`)
    }
  }
  if (inst?.kind === 'credit') {
    const b = cardBill(budget, inst.id, today)
    const name2 = instrumentLabel(inst)
    if (b && b.state !== 'noCycle') {
      // Three bands: the open cycle (the next bill), the cycle that closed last (that bill), or older (an earlier bill,
      // whose dates this view does not hold, so none are named).
      if (b.openFrom !== null && e.date >= b.openFrom) lines.push(`${refund ? 'Lowers' : 'Adds to'} the next bill of ${name2}${b.nextDueOn ? `, due ${f.date(b.nextDueOn)}` : ''}`)
      else if (b.cycleFrom !== null && b.closedOn !== null && e.date >= b.cycleFrom && e.date <= b.closedOn) lines.push(`${refund ? 'Lowers' : 'Is part of'} the bill of ${name2} that closed ${f.date(b.closedOn)}${b.dueOn ? `, due ${f.date(b.dueOn)}` : ''}`)
      else lines.push(`${refund ? 'Lowered' : 'Was on'} an earlier bill of ${name2}`)
    } else {
      lines.push(`${refund ? 'Lowers' : 'Adds to'} what you owe on ${name2}`)
    }
  }
  const ifDeleted = refund
    ? `${f.month(mk)}${e.categoryId === null ? '' : ` and ${name}`} go back up by ${f.money(amount)}${inst?.kind === 'credit' ? `, and ${instrumentLabel(inst)} owes more` : ''}.`
    : `${f.month(mk)}${e.categoryId === null ? '' : ` and ${name}`} go down by ${f.money(amount)}${inst?.kind === 'credit' ? `, and ${instrumentLabel(inst)} owes less` : ''}.`
  return { lines, ifDeleted }
}

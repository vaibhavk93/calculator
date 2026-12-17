import { useMemo, useState } from 'react'
import { ScreenHeader } from '../../components/ScreenHeader'
import { useApp } from '../../components/StoreProvider'
import { useBackHandler } from '../../components/useBackHandler'
import { D } from '../../engine'
import { SETTLEMENT_LABEL, categoryName, dayKey, dayLongLabel, editWords, instrumentLabel, modeLabel, monthLabel } from '../../lib/budget'
import { entryKind } from '../../lib/dayView'
import { entryMoves } from '../../lib/summaryView'
import { ExpenseSheet } from './sheets'
import { shortDate, useMoney } from './SpendSummary'

/**
 * One entry, read first (board F4-4, as a full page: owner's rule 2026-12-13). What it is, how it was paid, when, and what it
 * moves, then Edit, Duplicate and Delete. Delete removes it at once and the Undo bar brings it back.
 */
export function EntryView({ id, onClose, onEdit }: { id: string; onClose: () => void; onEdit: (id: string) => void }) {
  const budget = useApp((s) => s.budget)
  const remove = useApp((s) => s.deleteExpense)
  const money = useMoney()
  const [copying, setCopying] = useState(false)
  const e = budget.expenses.find((x) => x.id === id && x.deletedAt === null)
  // A deleted entry draws nothing, so it must not hold Back either: the next Back would do nothing on screen.
  useBackHandler(!copying && e !== undefined, onClose)
  const moves = useMemo(
    () => (e ? entryMoves(budget, e, dayKey(new Date()), { money, date: shortDate, month: monthLabel }) : null),
    // `money` changes only with the number settings; the budget decides the rest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [budget, e],
  )
  if (!e || !moves) return null

  const kind = entryKind(e)
  const inst = e.instrumentId === null ? undefined : budget.instruments.find((i) => i.id === e.instrumentId)
  const cat = kind === 'spend' ? categoryName(budget, e.categoryId) : null
  const name = e.settlement ? SETTLEMENT_LABEL[e.settlement] : kind === 'income' ? 'Money in' : categoryName(budget, e.categoryId)
  const title = e.note || name
  const amount = new D(e.amount)
  const sign = kind === 'income' || e.refund ? '+' : ''
  const when = `${dayLongLabel(e.date)} ${e.date.slice(0, 4)}`
  const added = e.auto ? 'Auto-added from a bank message' : e.recurringId ? 'By a repeating bill' : 'By you'
  const facts: [string, string][] = [
    ...(cat !== null ? ([['Category', cat]] as [string, string][]) : []),
    ...(e.mode ? ([['Paid how', modeLabel(e.mode)]] as [string, string][]) : []),
    ...(inst ? ([[e.settlement === 'cardBill' ? 'Card' : 'From', instrumentLabel(inst)]] as [string, string][]) : []),
    ['When', when],
    ...(e.refund ? ([['Kind', 'Refund, money back']] as [string, string][]) : []),
    ['Added', added],
  ]
  const trail = (e.edits ?? []).slice(-3).reverse().map((t) => editWords(t, (v) => money(new D(v)), (cid) => (cid === null ? 'Uncategorised' : categoryName(budget, cid))))

  return (
    <div className="screen" role="dialog" aria-modal="true" aria-label={`Entry: ${title}`}>
      <ScreenHeader title={title} onBack={onClose} />
      <div className="screen__body">
        <div className="entv__amount">
          <span className="entv__big" aria-label={`${e.refund ? 'Refund of ' : ''}${money(amount)}`}>{sign}{money(amount)}</span>
        </div>
        <dl className="entv__facts">
          {facts.map(([k, v]) => (
            <div className="entv__fact" key={k}>
              <dt className="entv__k">{k}</dt>
              <dd className="entv__v">{v}</dd>
            </div>
          ))}
        </dl>
        <section className="sect" aria-label="What this moves">
          <h2 className="sect__head"><span>What this moves</span></h2>
          <ul className="entv__moves">
            {moves.lines.map((l) => <li key={l}>{l}</li>)}
          </ul>
          {trail.length > 0 && <div className="entv__trail">{trail.map((t) => <p key={t} className="budget__note">{t}</p>)}</div>}
        </section>
        <div className="entv__actions">
          <button type="button" className="btn btn--primary" onClick={() => onEdit(e.id)}>Edit</button>
          <button type="button" className="btn" onClick={() => setCopying(true)}>Duplicate</button>
          <button type="button" className="btn btn--danger" aria-describedby="entv-del" onClick={() => { remove(e.id); onClose() }}>Delete</button>
        </div>
        <p id="entv-del" className="budget__note entv__del">If you delete it: {moves.ifDeleted}</p>
      </div>
      {copying && (
        <ExpenseSheet
          prefill={{ amount: e.amount, note: e.note, categoryId: e.categoryId, mode: e.mode, instrumentId: e.instrumentId, settlement: e.settlement ?? null, refund: e.refund === true, income: kind === 'income' }}
          title="Duplicate entry"
          onClose={() => setCopying(false)}
        />
      )}
    </div>
  )
}

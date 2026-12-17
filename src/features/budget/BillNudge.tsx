import { useMemo, useState } from 'react'
import { Collapse } from '../../components/Collapse'
import { Icon } from '../../components/Icon'
import { SlimRow } from '../../components/Section'
import { useApp } from '../../components/StoreProvider'
import { Toast } from '../../components/Toast'
import { HOME_NUDGE_DAYS, homeBillNudge, type CardBellBill } from '../../lib/bell'
import { dayKey, instrumentLabel } from '../../lib/budget'
import { D } from '../../engine'
import { shortDate, useMoney } from './SpendSummary'

const dueWord = (n: number) => (n <= 0 ? 'due today' : n === 1 ? 'due tomorrow' : `due in ${n} days`)

/**
 * The Home bill row (F3-15, D6): one slim row from 3 days before a card bill's due date, once per bill and due date.
 * The cross moves it to the bell (F3-16): the row collapses, then a 3 second notice says so, with Undo. Data: lib/bell.ts.
 * Opening it goes to the bill (one bill) or to the notifications (several).
 */
export function BillNudge({ onBill, onNotifications }: { onBill: () => void; onNotifications: () => void }) {
  const budget = useApp((s) => s.budget)
  const dismiss = useApp((s) => s.dismissBillNudge)
  const restore = useApp((s) => s.restoreBillNudge)
  const money = useMoney()
  const [moved, setMoved] = useState<{ id: number; bills: CardBellBill[] } | null>(null)
  // The row that was just dismissed stays drawn while it collapses, then the notice takes its place.
  const [ghost, setGhost] = useState<CardBellBill[] | null>(null)
  const nudge = useMemo(() => homeBillNudge(budget, dayKey(new Date())), [budget])
  const bills = nudge?.bills ?? ghost
  const cardName = (id: string) => {
    const i = budget.instruments.find((x) => x.id === id)
    return i ? instrumentLabel(i) : 'Card'
  }

  const row = bills && (
    <SlimRow className="nudge">
      <button type="button" className="nudge__open" onClick={() => (bills.length === 1 ? onBill() : onNotifications())}>
        <Icon name="card" size={20} className="nudge__icon" />
        <span className="nudge__text">
          {bills.length === 1 ? (
            <>
              <span className="nudge__title">{cardName(bills[0]!.instrumentId)} bill {dueWord(bills[0]!.daysLeft)}</span>
              <span className="nudge__sub mn">{money(bills[0]!.amount)} · due {shortDate(bills[0]!.dueOn)}</span>
            </>
          ) : (
            <>
              <span className="nudge__title">{bills.length} bills due in {HOME_NUDGE_DAYS} days</span>
              <span className="nudge__sub mn">{money(bills.reduce((t, b) => t.plus(b.amount), new D(0)))} in all</span>
            </>
          )}
        </span>
        <Icon name="chevron" size={14} className="navrow__chev" />
      </button>
      <button
        type="button"
        className="icon-btn nudge__x"
        aria-label="Move to notifications"
        title="Move to notifications"
        onClick={() => {
          if (!nudge) return
          for (const b of nudge.bills) dismiss(b.instrumentId, b.dueOn)
          setGhost(nudge.bills)
          setMoved({ id: (moved?.id ?? 0) + 1, bills: nudge.bills })
        }}
      >
        <Icon name="close" size={18} />
      </button>
    </SlimRow>
  )

  return (
    <>
      {nudge && row}
      {!nudge && ghost && <Collapse open={false} onCollapsed={() => setGhost(null)}>{row}</Collapse>}
      {!nudge && !ghost && moved && (
        <Toast
          id={moved.id}
          text="Bill reminder moved to notifications"
          action={{ label: 'Undo', run: () => { for (const b of moved.bills) restore(b.instrumentId, b.dueOn); setMoved(null) } }}
          onDone={() => setMoved(null)}
        />
      )}
    </>
  )
}

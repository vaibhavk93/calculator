import { useEffect, useMemo, useRef } from 'react'
import { Icon } from '../../components/Icon'
import { ScreenHeader } from '../../components/ScreenHeader'
import { Section } from '../../components/Section'
import { useApp } from '../../components/StoreProvider'
import { useBackHandler } from '../../components/useBackHandler'
import { bellList, type BellBill, type BellLimit } from '../../lib/bell'
import { dayKey, instrumentLabel, type BudgetData } from '../../lib/budget'
import { shortDate, useMoney } from './SpendSummary'

/** "Due in 3 days", "Due tomorrow", "Due today", "2 days overdue". */
export function dueIn(daysLeft: number): string {
  if (daysLeft < 0) return `${-daysLeft} ${daysLeft === -1 ? 'day' : 'days'} overdue`
  if (daysLeft === 0) return 'Due today'
  if (daysLeft === 1) return 'Due tomorrow'
  return `Due in ${daysLeft} days`
}

const REPEAT_WORDS: Record<string, string> = { weekly: 'Every week', monthly: 'Every month', quarterly: 'Every 3 months', yearly: 'Every year', custom: 'Repeats' }

function billName(budget: BudgetData, b: BellBill, titles: ReadonlyMap<string, string>): string {
  if (b.kind === 'card') {
    const i = budget.instruments.find((x) => x.id === b.instrumentId)
    return i ? instrumentLabel(i) : 'Card'
  }
  return titles.get(b.recurringId) ?? 'Bill'
}

/**
 * The bell page (F3-7): limits that need a look, bills due in 3 days, bank messages to review. Each row opens the screen
 * that deals with it. Data: lib/bell.ts. A bill still showing on Home is not listed until it is moved here (F3-15/16).
 */
export function NotificationsScreen({ onBack, onLimit, onBills, onInbox, focusRow = null }: {
  onBack: () => void
  /** A category id, or 'overall'. */
  onLimit: (id: string) => void
  /** Gets the tapped row's key, so focus can return to it. */
  onBills: (row: string) => void
  onInbox: () => void
  /** The row that opened the page Back came from: it takes the focus when this page draws again. */
  focusRow?: string | null
}) {
  useBackHandler(true, onBack)
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (focusRow === null) return
    const row = Array.from(body.current?.querySelectorAll<HTMLElement>('[data-row]') ?? []).find((el) => el.dataset.row === focusRow)
    row?.focus()
    // Only when the page first draws: later changes to the list must not move the focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const budget = useApp((s) => s.budget)
  const reminders = useApp((s) => s.reminders)
  const cards = useApp((s) => s.cards)
  const money = useMoney()
  const list = useMemo(() => bellList({ budget, reminders, cards, today: dayKey(new Date()) }), [budget, reminders, cards])
  const bills = list.bills.filter((b) => !b.onHome)
  const titles = useMemo(() => new Map((budget.recurring ?? []).map((r) => [r.id, r.title])), [budget.recurring])
  const empty = list.limits.length === 0 && bills.length === 0 && list.toReview === 0

  const limitRow = (l: BellLimit) => {
    const over = l.state === 'over'
    const tone = over ? 'notif__over' : 'notif__close'
    const words = l.state === 'over'
      ? `Over its ${money(l.limit)} limit by ${money(l.left.abs())}`
      : l.state === 'reached'
        ? `Reached its ${money(l.limit)} limit`
        : `Close to its ${money(l.limit)} limit · ${money(l.left)} left`
    return (
      <button key={l.id} type="button" className="navrow tap-row" data-row={`limit-${l.id}`} onClick={() => onLimit(l.id)}>
        <span className="row__text">
          <span className={`row__label ${tone}`}>{l.name}</span>
          <span className={`row__hint ${tone}`}>{words}</span>
        </span>
        <span className={`row__value ${tone}`}>{money(l.spent)}</span>
        <Icon name="chevron" size={18} className="navrow__chev" />
      </button>
    )
  }

  const billRow = (b: BellBill) => {
    const key = b.kind === 'card' ? `c-${b.instrumentId}-${b.dueOn}` : `r-${b.recurringId}-${b.dueOn}`
    const due = shortDate(b.dueOn)
    const hint = b.kind === 'card' && b.state === 'partPaid'
      ? `Part paid · due ${due}`
      : b.kind === 'recurring'
        ? `${REPEAT_WORDS[b.repeat] ?? 'Repeats'} · due ${due}`
        : `${dueIn(b.daysLeft)} · ${due}`
    const amount = b.amount
    return (
      <button key={key} type="button" className="navrow tap-row" data-row={key} onClick={() => onBills(key)}>
        <span className="row__text">
          <span className="row__label">{billName(budget, b, titles)}</span>
          <span className={b.pastDue ? 'row__hint notif__close' : 'row__hint'}>{hint}</span>
        </span>
        {amount !== null && <span className="row__value">{money(amount)}</span>}
        <Icon name="chevron" size={18} className="navrow__chev" />
      </button>
    )
  }

  return (
    <div className="screen" role="dialog" aria-modal="true" aria-label="Notifications">
      <ScreenHeader title="Notifications" onBack={onBack} />
      <div className="screen__body" ref={body}>
        {empty && (
          <p className="budget__none notif__empty">Nothing needs a look.</p>
        )}
        {list.limits.length > 0 && <Section title="Needs a look" count={list.limits.length}>{list.limits.map(limitRow)}</Section>}
        {bills.length > 0 && <Section title="Bills" count={bills.length}>{bills.map(billRow)}</Section>}
        {list.toReview > 0 && (
          <Section title="Bank messages" count={1}>
            <button type="button" className="navrow tap-row" data-row="inbox" onClick={onInbox}>
              <span className="row__text">
                <span className="row__label">To review</span>
                <span className="row__hint">{list.toReview} {list.toReview === 1 ? 'payment' : 'payments'} waiting</span>
              </span>
              <span className="row__value">{list.toReview}</span>
              <Icon name="chevron" size={18} className="navrow__chev" />
            </button>
          </Section>
        )}
      </div>
    </div>
  )
}

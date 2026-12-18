import { useEffect, useRef, useState } from 'react'
import { Collapse } from '../../components/Collapse'
import { Icon } from '../../components/Icon'
import { ScreenHeader } from '../../components/ScreenHeader'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { D, type Dec } from '../../engine'
import { DATE_LOCALE } from '../../lib/dateLocale'
import { magnitudeWords } from '../../lib/format'
import { billSubline, billTotals, dayMonth, liveBills, monthPlan, paidFromWords, paymentsLeftText, planSplit, rhythmOnWords, type PlanRow } from '../../lib/recurring'
import { dueLabel } from '../../lib/reminders'
import { monthKey, monthLabel, type BudgetExpense, type RecurringItem } from '../../lib/budget'
import { RecurringForm } from './RecurringForm'
import { FitHero, useMoney } from './SpendSummary'

const MONTH_SHORT = new Intl.DateTimeFormat(DATE_LOCALE, { month: 'short' })
/** The empty page's starting points: tap one and Add opens with the name filled in (Electricity also varies each time). */
const STARTS: { label: string; name: string; varies?: true }[] = [
  { label: 'Rent', name: 'Rent' },
  { label: 'EMI', name: 'EMI' },
  { label: 'Netflix', name: 'Netflix' },
  { label: 'Electricity', name: 'Electricity', varies: true },
  { label: 'Insurance', name: 'Insurance' },
  { label: 'Something else', name: '' },
]

type FormState = null | { kind: 'add'; name?: string; varies?: boolean } | { kind: 'edit'; id: string }

/** One bill in Coming up or Later: when it is next due, what it is expected to cost, and what state it is in. */
interface BillLine {
  item: RecurringItem
  /** Next due (a running bill's reminder, or where a paused bill left off). Undefined: no reminder and not paused. */
  dueAt: number | undefined
  amount: Dec | null
  estimate: boolean
}

/**
 * Step 5.1 (boards F7-1, F10-6 to F10-7b): the Recurring page. Planned this month (added, still to come, estimates "about"), then
 * Coming up and Already added. A tap on a bill opens its Pause or Resume, Edit and Stop in place; Stop asks first, and its 6-second
 * Undo is the bottom bar. Add and Edit are full pages (RecurringForm). Reached from the month menu and from Paid with.
 */
export function BillsScreen({ onBack, month }: { onBack: () => void; month?: string }) {
  const budget = useApp((s) => s.budget)
  const reminders = useApp((s) => s.reminders)
  const system = useApp((s) => s.settings.numberSystem)
  const pause = useApp((s) => s.pauseBill)
  const resume = useApp((s) => s.resumeBill)
  const stop = useApp((s) => s.stopBill)
  const store = useAppStore()
  const money = useMoney()
  const [form, setForm] = useState<FormState>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [asking, setAsking] = useState<string | null>(null)
  // A stopped bill collapses out of its list instead of vanishing (everything below slides up); Undo before that puts it back.
  const [ghosts, setGhosts] = useState<BillLine[]>([])
  const screenRef = useRef<HTMLDivElement>(null)
  // Focus never drops to the page when the panel's buttons are swapped or removed: asking goes to Keep it, Keep it back to the bill,
  // Stop to the next bill (or the one before, or the page).
  const keepRef = useRef<HTMLButtonElement>(null)
  const [focusRow, setFocusRow] = useState<string | null>(null)
  useEffect(() => { if (asking) keepRef.current?.focus() }, [asking])
  useEffect(() => {
    if (focusRow === null) return
    const row = [...(screenRef.current?.querySelectorAll<HTMLElement>('[data-bill-row]') ?? [])].find((r) => r.dataset.billRow === focusRow)
    ;(row ?? screenRef.current)?.focus()
    setFocusRow(null)
  }, [focusRow])

  const now = Date.now()
  const shownMonth = month ?? monthKey(new Date(now))
  const current = shownMonth >= monthKey(new Date(now))
  const items = liveBills(budget)
  const bills = items.filter((i) => i.kind === 'bill')
  const cardBills = items.filter((i) => i.kind === 'cardBill')
  const totals = billTotals(items)
  const plan = monthPlan(budget, reminders, shownMonth, now)
  const split = planSplit(plan)
  const remOf = (i: RecurringItem) => reminders.find((r) => r.cardId === i.cardId)

  // Coming up: each bill's next payment this month, soonest first, with the paused ones (where they left off). Later: the rest.
  const firstRow = new Map<string, PlanRow>()
  for (const r of plan.coming) if (!firstRow.has(r.itemId)) firstRow.set(r.itemId, r)
  const monthEnd = new Date(Number(shownMonth.slice(0, 4)), Number(shownMonth.slice(5, 7)), 1).getTime()
  const lineOf = (i: RecurringItem): BillLine => {
    const row = firstRow.get(i.id)
    const rem = remOf(i)
    const dueAt = row?.dueAt ?? rem?.dueAt ?? i.pausedDue
    return { item: i, dueAt, amount: row ? row.amount : i.varies ? null : new D(i.amount ?? 0), estimate: !!i.varies }
  }
  const lines = [...bills.map(lineOf), ...ghosts.filter((g) => !bills.some((b) => b.id === g.item.id))]
  const inMonth = (l: BillLine) => l.dueAt !== undefined && l.dueAt < monthEnd && (current ? true : firstRow.has(l.item.id))
  const comingUp = lines.filter(inMonth).sort((a, b) => a.dueAt! - b.dueAt!)
  const later = lines.filter((l) => !inMonth(l)).sort((a, b) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity))
  const added = plan.addedEntries

  const planned = split.firm
  const pct = planned.gt(0) ? Math.min(100, Math.max(0, Number(plan.added.div(planned.plus(0)).times(100).toFixed(0)))) : 0
  const perYearWords = magnitudeWords(totals.perYear, system)

  const nameOf = (e: BudgetExpense) => (budget.recurring ?? []).find((r) => r.id === e.recurringId)?.title ?? e.note

  // ---- one bill row
  const chipFor = (l: BillLine): { text: string; kind: 'est' | 'soon' | 'late' | 'paused' } | null => {
    if (l.item.paused) return { text: 'Paused', kind: 'paused' }
    if (l.estimate) return { text: 'Estimate', kind: 'est' }
    if (l.dueAt === undefined) return null
    const w = dueLabel(l.dueAt, now)
    return { text: w, kind: w.endsWith('overdue') ? 'late' : 'soon' }
  }
  const subOf = (l: BillLine): string => {
    const i = l.item
    if (i.paused) return ['Paused', l.dueAt !== undefined ? `was due ${dayMonth(l.dueAt)}` : '', paidFromWords(budget, i)].filter(Boolean).join(' · ')
    if (l.dueAt === undefined) return 'No reminder is set'
    return [billSubline(budget, i, money), i.remaining !== undefined ? paymentsLeftText(i.remaining) : ''].filter(Boolean).join(' · ')
  }
  const captionOf = (l: BillLine): string => {
    const i = l.item
    if (i.paused) return 'No reminder and no entry until you resume'
    if (l.dueAt === undefined) return 'Resume to turn the reminder on'
    const rem = remOf(i)
    return [rhythmOnWords(i, l.dueAt, rem?.anchorDay ?? new Date(l.dueAt).getDate()), paidFromWords(budget, i)].filter(Boolean).join(' · ')
  }
  const resumeIt = (i: RecurringItem) => {
    resume(i.id)
    const rem = store.getState().reminders.find((r) => r.cardId === store.getState().budget.recurring?.find((x) => x.id === i.id)?.cardId)
    if (rem) store.getState().toast(`Resumed ${i.title} · next entry ${dayMonth(rem.dueAt)}`)
  }
  const stopIt = (l: BillLine) => {
    const rows = [...(screenRef.current?.querySelectorAll<HTMLElement>('[data-bill-row]') ?? [])].map((r) => r.dataset.billRow!)
    const live = rows.filter((id) => id === l.item.id || bills.some((b) => b.id === id))
    const at = live.indexOf(l.item.id)
    const nextRow = live[at + 1] ?? live[at - 1] ?? null
    setAsking(null)
    setOpen(null)
    setFocusRow(nextRow ?? '')
    setGhosts((g) => [...g.filter((x) => x.item.id !== l.item.id), l])
    stop(l.item.id)
  }

  const billRow = (l: BillLine) => {
    const i = l.item
    const chip = chipFor(l)
    const isOpen = open === i.id
    const ghost = !bills.some((b) => b.id === i.id)
    const body = (
      <div className="rec__item" key={i.id}>
        <button type="button" className="rec__row tap-row" data-bill-row={i.id} aria-expanded={isOpen} aria-label={`${i.title}, ${subOf(l)}`} onClick={() => { setAsking(null); setOpen(isOpen ? null : i.id) }}>
          <span className="rec__date mn" aria-hidden="true">
            <b>{l.dueAt === undefined ? '' : new Date(l.dueAt).getDate()}</b>
            <i>{l.dueAt === undefined ? '' : MONTH_SHORT.format(l.dueAt)}</i>
          </span>
          <span className="row__text">
            <span className="row__label">{i.title}</span>
            <span className="row__hint">{subOf(l)}</span>
          </span>
          <span className="rec__end">
            <span className="rec__amt mn">{l.amount === null ? 'Varies' : money(l.amount)}</span>
            {chip && <span className={`rec__chip rec__chip--${chip.kind}`}>{chip.text}</span>}
          </span>
        </button>
        {isOpen && !ghost && (
          <div className="rec__panel">
            {asking === i.id ? (
              <>
                <p className="rec__ask" role="alert"><b>Stop {i.title}?</b> Its reminder and future entries stop. Entries already added stay.</p>
                <div className="rec__acts">
                  <button type="button" className="btn" ref={keepRef} onClick={() => { setAsking(null); setFocusRow(i.id) }}>Keep it</button>
                  <button type="button" className="btn btn--danger" onClick={() => stopIt(l)}>Stop</button>
                </div>
              </>
            ) : (
              <>
                <p className="rec__cap">{captionOf(l)}</p>
                <div className="rec__acts">
                  {i.paused || l.dueAt === undefined ? (
                    <button type="button" className="btn" aria-label={`Resume ${i.title}`} onClick={() => resumeIt(i)}>Resume</button>
                  ) : (
                    <button type="button" className="btn" aria-label={`Pause ${i.title}`} onClick={() => pause(i.id)}>Pause</button>
                  )}
                  <button type="button" className="btn" aria-label={`Edit ${i.title}`} onClick={() => setForm({ kind: 'edit', id: i.id })}>Edit</button>
                  <button type="button" className="btn btn--danger" aria-label={`Stop ${i.title}`} onClick={() => setAsking(i.id)}>Stop</button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    )
    return ghost ? (
      <Collapse key={i.id} open={false} onCollapsed={() => setGhosts((g) => g.filter((x) => x.item.id !== i.id))}>{body}</Collapse>
    ) : (
      body
    )
  }

  const group = (title: string, list: BillLine[], label: string) =>
    list.length > 0 && (
      <section className="rec__group" aria-label={label}>
        <h2 className="sect__head">
          <span>{title}</span>
          <span className="sect__count">{list.filter((l) => bills.some((b) => b.id === l.item.id)).length}</span>
        </h2>
        {list.map(billRow)}
      </section>
    )

  const empty = bills.length === 0 && ghosts.length === 0

  // Card bill reminders have no page of their own (their day is set from the card), so Pause, Resume and Stop stay on the row.
  const cardBillSection = cardBills.length > 0 && (
    <section className="rec__group" aria-label="Card bill reminders">
      <h2 className="sect__head">
        <span>Card bill reminders</span>
        <span className="sect__count">{cardBills.length}</span>
      </h2>
      {cardBills.map((i) => {
        const at = remOf(i)?.dueAt
        const day = budget.instruments.find((c) => c.id === i.instrumentId)?.dueDay
        return (
          <div key={i.id} className="rec__item">
            <div className="rec__row rec__row--plain">
              <span className="row__text">
                <span className="row__label">{i.title}{i.paused ? ' (paused)' : ''}</span>
                <span className="row__hint">{i.paused ? 'Paused: no reminder' : at === undefined ? 'No reminder is set' : `Next due ${dayMonth(at)} · ${dueLabel(at, now).toLowerCase()}`}{day ? ` · day ${day} of every month` : ''}</span>
              </span>
            </div>
            <div className="rec__acts rec__acts--row">
              {i.paused || at === undefined ? (
                <button type="button" className="btn" aria-label={`Resume ${i.title}`} onClick={() => resume(i.id)}>Resume</button>
              ) : (
                <button type="button" className="btn" aria-label={`Pause ${i.title}`} onClick={() => pause(i.id)}>Pause</button>
              )}
              <button type="button" className="btn btn--danger" aria-label={`Stop ${i.title}`} onClick={() => stop(i.id)}>Stop</button>
            </div>
          </div>
        )
      })}
    </section>
  )

  return (
    <div className="screen rec" role="dialog" aria-modal="true" aria-label="Recurring" ref={screenRef} tabIndex={-1}>
      <ScreenHeader title="Recurring" onBack={onBack} />
      <div className="screen__body">
        {empty ? (
          <div className="rec__empty">
            <span className="pw__icon" aria-hidden="true"><Icon name="calendar" size={26} /></span>
            <h2 className="pw__h">No recurring bills yet</h2>
            <p className="pw__p">Rent, EMIs and subscriptions add themselves each period, and Calc reminds you before they are due.</p>
            <div className="rec__start">
              <h3 className="rec__starth">Start with one</h3>
              <p className="rec__startp">Tap one. It opens Add with the name filled in.</p>
              <div className="chips" role="group" aria-label="Start with one">
                {STARTS.map((s) => (
                  <button key={s.label} type="button" className="chip pill" onClick={() => setForm({ kind: 'add', name: s.name, varies: s.varies })}>{s.label}</button>
                ))}
              </div>
            </div>
            {cardBillSection}
          </div>
        ) : (
          <>
            <section className="rec__hero" aria-label={current ? 'Planned this month' : `Planned in ${monthLabel(shownMonth)}`}>
              <span className="result__label">{current ? 'Planned this month' : `Planned in ${monthLabel(shownMonth)}`}</span>
              <span className="rec__big">
                <FitHero text={money(planned)} />
                {totals.count > 0 && <span className="rec__count mn">· {totals.count} {totals.count === 1 ? 'bill' : 'bills'}</span>}
              </span>
              <span className="rec__bar" role="img" aria-label={`${money(plan.added)} added, ${money(split.firmToCome)} still to come`}><i style={{ width: `${pct}%` }} /></span>
              <span className="rec__figs">
                <span className="mn">{money(plan.added)} added</span>
                <span className="mn">{money(split.firmToCome)} still to come</span>
              </span>
              <span className="budget__note">
                {split.estimate.gt(0) ? `Plus about ${money(split.estimate)} estimated · ` : ''}
                {totals.count > 0 ? `about ${perYearWords ? `₹${perYearWords}` : money(totals.perYear)} a year` : ''}
              </span>
            </section>
            {group('Coming up', comingUp, 'Coming up')}
            {group(current ? 'Later' : 'Running', later, current ? 'Later' : 'Running')}
            {added.length > 0 && (
              <section className="rec__group" aria-label="Already added">
                <h2 className="sect__head">
                  <span>Already added</span>
                  <span className="sect__count">{added.length}</span>
                </h2>
                {added.map((e) => {
                  const d = new Date(`${e.date}T00:00:00`)
                  const it = (budget.recurring ?? []).find((r) => r.id === e.recurringId)
                  return (
                    <div key={e.id} className="rec__item">
                      <div className="rec__row rec__row--plain">
                        <span className="rec__date mn" aria-hidden="true"><b>{d.getDate()}</b><i>{MONTH_SHORT.format(d)}</i></span>
                        <span className="row__text">
                          <span className="row__label">{nameOf(e)}</span>
                          <span className="row__hint">{[it ? paidFromWords(budget, it) : '', it?.remaining !== undefined ? paymentsLeftText(it.remaining) : ''].filter(Boolean).join(' · ')}</span>
                        </span>
                        <span className="rec__end">
                          <span className="rec__amt mn">{money(new D(e.amount))}</span>
                          <span className="rec__chip rec__chip--added"><Icon name="check" size={12} />Added</span>
                        </span>
                      </div>
                    </div>
                  )
                })}
              </section>
            )}
            {cardBillSection}
          </>
        )}
        <div className="rec__gap" aria-hidden="true" />
      </div>
      <div className="rec__foot lifts-with-snack">
        <button type="button" className="btn btn--primary" onClick={() => setForm({ kind: 'add' })}>Add a recurring bill</button>
      </div>
      {form?.kind === 'add' && <RecurringForm name={form.name} varies={form.varies} onClose={() => setForm(null)} returnFocus={() => screenRef.current} />}
      {form?.kind === 'edit' && <RecurringForm id={form.id} onClose={() => setForm(null)} returnFocus={() => screenRef.current} />}
    </div>
  )
}

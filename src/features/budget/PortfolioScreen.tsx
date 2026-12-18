import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { FormField } from '../../components/FormField'
import { Icon } from '../../components/Icon'
import { FormPage } from '../../components/FormPage'
import { Toast } from '../../components/Toast'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { D, type Dec } from '../../engine'
import { changeSinceLastUpdate, isLiability, latestValue, monthlySeries, netWorthParts, splitForNetWorth } from '../../engine/investments/portfolio'
import { KIND_LABEL, TYPED_BY_YOU, TYPE_NAME, isOld, validateHoldingAmount, validateValueDay, type Holding, type HoldingKind } from '../../lib/portfolio'
import { dayText } from '../../lib/tasks'
import { monthShortLabel, netWorthCardBills, type CardBillLine } from '../../lib/budget'
import { DATE_LOCALE } from '../../lib/dateLocale'
import { MoneyInput, focusField } from './formKit'
import { AddHoldingPage, HoldingPage, dayShort, dayShortYear, deltaWords, owed } from './NetWorthForms'
import { FitHero, useMoney } from './SpendSummary'

const HIDDEN = '••••'
/** A trend column's label: just the month ("Jun"); the full month and year are in the chart's spoken label. */
const MONTH = new Intl.DateTimeFormat(DATE_LOCALE, { month: 'short' })
type SheetState = null | { kind: 'add'; preset?: HoldingKind } | { kind: 'holding'; id: string } | { kind: 'update' }

/** The starter chips on the first visit page (F11-1): one tap opens Add with that type chosen. */
const STARTERS: HoldingKind[] = ['bank', 'fd_rd', 'stocks', 'mutual_funds', 'epf', 'gold', 'property', 'home_loan', 'other']

const pctOf = (part: Dec, whole: Dec): number => (whole.isZero() ? 0 : part.div(whole).times(100).toNumber())

/**
 * The Net worth page (R1 boards F11-3 to F11-3f). A list of what you own and what you owe, each with one current value and the
 * day it was set; the total, the change since the last update and the own and owe columns are worked out from that
 * (engine/investments/portfolio.ts), never stored. Rupees only.
 *
 * `hidden` ("hide amounts", the eye in the page's header) belongs to BudgetScreen: never saved, never in a backup, never
 * logged, and it starts hidden. Hidden also hides the bars and the change line, because they give the amounts away.
 *
 * The region fills the screen: the list scrolls and the one main button stays at the foot ("Update N values" while any value is
 * older than a month, otherwise "Add to net worth").
 */
export function PortfolioView({ hidden, onOpenCard, focusCard = null }: {
  hidden: boolean
  /** Opens that card's page (a Card bills row). */
  onOpenCard?: (instrumentId: string) => void
  /** Back from a card opened here: that card's bill row takes the focus again (or the region, when the row has gone). */
  focusCard?: string | null
}) {
  const portfolio = useApp((s) => s.portfolio)
  const budget = useApp((s) => s.budget)
  const money = useMoney()
  const [sheet, setSheet] = useState<SheetState>(null)
  const [saved, setSaved] = useState<{ id: number; n: number } | null>(null)
  const regionRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (focusCard === null) return
    const region = regionRef.current
    const row = Array.from(region?.querySelectorAll<HTMLElement>('[data-card]') ?? []).find((el) => el.dataset.card === focusCard)
    ;(row ?? region)?.focus()
    // Only when the page first draws: later changes to the list must not move the focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const today = dayText(Date.now())
  const live = portfolio.filter((h) => h.deletedAt === null)
  // Card bills come from Budget, one per live credit card that owes something; never typed, never stored.
  const cardLines = useMemo(() => netWorthCardBills(budget), [budget])
  const shown = (v: Dec) => (hidden ? HIDDEN : money(v))

  const sheets = (
    <>
      {sheet?.kind === 'add' && <AddHoldingPage preset={sheet.preset} onClose={() => setSheet(null)} returnFocus={() => regionRef.current} />}
      {sheet?.kind === 'holding' && <HoldingPage id={sheet.id} onClose={() => setSheet(null)} returnFocus={() => regionRef.current} />}
      {sheet?.kind === 'update' && <UpdateValuesPage onClose={() => setSheet(null)} onSaved={(n) => setSaved({ id: Date.now(), n })} returnFocus={() => regionRef.current} />}
    </>
  )

  if (live.length === 0 && cardLines.length === 0) {
    return (
      <div className="networth" role="region" aria-label="Net worth" ref={regionRef} tabIndex={-1}>
        <div className="networth__scroll nwfirst">
          <h2 className="nwfirst__head">Everything you own, minus what you owe</h2>
          <p className="budget__note">You type each value yourself. Calc never connects to your bank. Updating once a month is enough, and it all stays on this phone.</p>
          <h3 className="group__title">Start with one thing</h3>
          <div className="chips">
            {STARTERS.map((k) => (
              <button key={k} type="button" className="chip pill" onClick={() => setSheet({ kind: 'add', preset: k })}>{TYPE_NAME[k]}</button>
            ))}
          </div>
          <p className="budget__note">Card bills come in on their own from Budget.</p>
        </div>
        <div className="formpage__foot">
          <button type="button" className="btn btn--primary" onClick={() => setSheet({ kind: 'add' })}>Add your first</button>
        </div>
        {sheets}
      </div>
    )
  }

  const parts = netWorthParts(live, cardLines.map((l) => l.owed))
  const total = parts.total
  const old = oldValues(live, today)
  const split = splitForNetWorth(live)
  const names = new Map(live.map((h) => [h.id, h.name]))
  // The newest month is today's: its bar carries the card bills too, so it matches the total above.
  const months = monthlySeries(live, today)
    .filter((m) => m.included > 0)
    .map((m) => (m.month === today.slice(0, 7) ? { ...m, total: m.total.minus(parts.cardBills) } : m))
  const peak = months.reduce((a, m) => (m.total.abs().gt(a) ? m.total.abs() : a), new D(0))
  const holdings = [...live].sort((a, b) => (latestValue(b)?.date ?? '').localeCompare(latestValue(a)?.date ?? '') || a.name.localeCompare(b.name))
  const negative = !hidden && total.isNegative()
  const since = hidden ? null : changeSinceLastUpdate(live)
  const sinceWhen = since ? dayShort(since.lastUpdate, today) : ''
  const open = (id: string) => () => setSheet({ kind: 'holding', id })
  const rows = (kinds: readonly HoldingKind[]) =>
    holdings.filter((h) => kinds.includes(h.kind)).map((h) => <HoldingRow key={h.id} h={h} today={today} shown={shown} hidden={hidden} onOpen={open(h.id)} />)
  const loanKinds = split.loans.byKind.map((r) => r.kind)

  return (
    <div className="networth" role="region" aria-label="Net worth" ref={regionRef} tabIndex={-1}>
      <div className="networth__scroll">
        <div className="budget__sum">
          <span className="result__label">Net worth</span>
          <FitHero text={negative ? `−${money(total.abs())}` : shown(total)} negative={negative} positive={!hidden && total.gt(0)} />
          {since && (
            <p className="networth__since">
              {since.change.isZero() ? (
                <>No change since the last update, {sinceWhen}</>
              ) : (
                <>
                  <span className={`budget__amt ${since.change.gt(0) ? 'networth__up' : 'networth__down'}`}>{since.change.gt(0) ? '+' : '−'}{money(since.change.abs())}</span> since the last update, {sinceWhen}
                </>
              )}
            </p>
          )}
        </div>
        <div className="networth__cols">
          <div className="networth__col2">
            <span className="budget__note">You own</span>
            <span className="budget__amt">{shown(parts.own)}</span>
          </div>
          <div className="networth__col2">
            <span className="budget__note">You owe</span>
            <span className="budget__amt">{shown(parts.owe)}</span>
          </div>
        </div>

        {months.length > 0 && !hidden && (
          <>
            <h2 className="group__title">Last 6 months</h2>
            <TrendChart months={months} peak={peak} money={money} />
            {months.map((m) => {
              const left = m.excluded.map((id) => names.get(id)).filter((n): n is string => !!n)
              return left.length > 0 && <p key={m.month} className="budget__note networth__gap">Leaves out {left.length > 2 ? `${left.length} holdings` : left.join(' and ')} in {monthShortLabel(m.month)}: no value yet</p>
            })}
          </>
        )}

        {split.own.length > 0 && <h2 className="group__title">What you own</h2>}
        {split.own.map((r) => (
          <TypeGroup key={r.kind} name={KIND_LABEL[r.kind]} count={r.count} total={shown(r.total)}>{rows([r.kind])}</TypeGroup>
        ))}
        {(split.loans.count > 0 || split.typedCardDues.count > 0 || cardLines.length > 0) && <h2 className="group__title">What you owe</h2>}
        {split.loans.count > 0 && (
          <TypeGroup name="Loans" count={split.loans.count} total={owed(shown(split.loans.total), hidden)}>{rows(loanKinds)}</TypeGroup>
        )}
        {(split.typedCardDues.count > 0 || cardLines.length > 0) && (
          <TypeGroup name="Card bills" count={split.typedCardDues.count + cardLines.length} total={owed(shown(split.typedCardDues.total.plus(parts.cardBills)), hidden)}>
            {cardLines.map((l) => <CardBillRow key={l.instrumentId} line={l} shown={shown} hidden={hidden} onOpen={onOpenCard ? () => onOpenCard(l.instrumentId) : undefined} />)}
            {rows(['card_debt'])}
            {split.typedCardDues.count > 0 && cardLines.length > 0 && <p className="budget__note networth__gap">Typed by you and from Budget both count. Remove yours if it is the same bill.</p>}
          </TypeGroup>
        )}
        {old.length > 0 && (
          <div className="networth__more">
            <button type="button" className="link-btn" onClick={() => setSheet({ kind: 'add' })}>Add to net worth</button>
          </div>
        )}
      </div>
      {saved && (
        <div className="networth__toast">
          <Toast id={saved.id} text={`Saved ${saved.n} ${saved.n === 1 ? 'value' : 'values'}`} onDone={() => setSaved(null)} />
        </div>
      )}
      <div className="formpage__foot">
        {old.length > 0 ? (
          <button type="button" className="btn btn--primary" onClick={() => setSheet({ kind: 'update' })}>Update {old.length} {old.length === 1 ? 'value' : 'values'}</button>
        ) : (
          <button type="button" className="btn btn--primary" onClick={() => setSheet({ kind: 'add' })}>Add to net worth</button>
        )}
      </div>
      {sheets}
    </div>
  )
}

/**
 * The trend chart. With every month above ₹0 it is plain bars from one baseline; the moment any month is ₹0 or less it gets a ₹0 line:
 * months above rise from it in the accent colour, months below hang under it in red. No caption: the meaning is the spoken label.
 */
function TrendChart({ months, peak, money }: { months: readonly { month: string; total: Dec }[]; peak: Dec; money: (v: Dec) => string }) {
  const zero = months.some((m) => !m.total.gt(0))
  const last = months[months.length - 1]!
  const below = months.filter((m) => !m.total.gt(0))
  const label = zero
    ? `Net worth by month: ${months.map((m) => `${monthShortLabel(m.month)} ${m.total.isNegative() ? `${money(m.total.abs())} below zero` : m.total.isZero() ? 'zero' : money(m.total)}`).join(', ')}. ${below.length} of ${months.length} months at or below zero.`
    : `Net worth by month: ${months.map((m) => `${monthShortLabel(m.month)} ${money(m.total)}`).join(', ')}. Now ${money(last.total)}.`
  return (
    <div className={`networth__trend${zero ? ' networth__trend--zero' : ''}`} role="img" aria-label={label}>
      <div className="networth__plot">
        {zero && <span className="networth__zeroline" aria-hidden="true" />}
        {months.map((m, i) => {
          const h = `${Math.max(4, pctOf(m.total.abs(), peak))}%`
          const neg = m.total.isNegative()
          return (
            <span key={m.month} className="networth__col">
              {zero ? (
                <>
                  <span className="networth__well networth__well--up">{m.total.gt(0) && <span className="networth__bar networth__bar--above" style={{ height: h }} />}</span>
                  <span className="networth__well networth__well--down">{neg && <span className="networth__bar networth__bar--negative networth__bar--under" style={{ height: h }} />}</span>
                </>
              ) : (
                <span className="networth__well networth__well--up networth__well--full">
                  <span className={`networth__bar${i === months.length - 1 ? ' networth__bar--now' : ''}`} style={{ height: h }} />
                </span>
              )}
            </span>
          )
        })}
      </div>
      <div className="networth__months" aria-hidden="true">
        {months.map((m) => <span key={m.month} className="networth__month">{MONTH.format(new Date(`${m.month}-15T00:00:00`))}</span>)}
      </div>
      {/* Not a caption: it names the line for the eye. The spoken label already says which months are below zero. */}
      {zero && <span className="networth__zerolabel" aria-hidden="true">Line is ₹0</span>}
    </div>
  )
}

/** One credit card's bill, worked out from Budget (never typed). It says so, and opens the card. */
function CardBillRow({ line, shown, hidden, onOpen }: { line: CardBillLine; shown: (v: Dec) => string; hidden: boolean; onOpen?: () => void }) {
  const name = line.last4 ? `${line.name} ${line.last4}` : line.name
  const body = (
    <>
      <span className="row__text">
        <span className="row__label">{line.name}</span>
        <span className="row__hint">from Budget · match it to your statement</span>
      </span>
      <span className="budget__amt">{owed(shown(line.owed), false)}</span>
      {onOpen && <Icon name="chevron" size={16} className="networth__go" />}
    </>
  )
  const aria = `${name}. Card bill from Budget, ${hidden ? 'amount hidden' : shown(line.owed)}, you owe this. Match it to your statement`
  return onOpen ? (
    <button type="button" className="networth__row tap-row" aria-label={aria} data-card={line.instrumentId} onClick={onOpen}>{body}</button>
  ) : (
    <div className="networth__row" aria-label={aria}>{body}</div>
  )
}

/** The holdings whose latest value is older than a month, oldest first: what "Update N values" lists. */
function oldValues(live: readonly Holding[], today: string): Holding[] {
  return live
    .filter((h) => {
      const v = latestValue(h)
      return v !== null && isOld(v.date, today)
    })
    .sort((a, b) => (latestValue(a)?.date ?? '').localeCompare(latestValue(b)?.date ?? '') || a.name.localeCompare(b.name))
}

/** One type's band (name, how many, their total) and its rows under it. */
function TypeGroup({ name, count, total, children }: { name: string; count: number; total: string; children: ReactNode }) {
  return (
    <section className="networth__cat" aria-label={name}>
      <div className="networth__cathead">
        <h3 className="networth__catname">{name} <span className="networth__count">{count}</span></h3>
        <span className="budget__amt">{total}</span>
      </div>
      <div className="group">{children}</div>
    </section>
  )
}

function HoldingRow({ h, today, shown, hidden, onOpen }: { h: Holding; today: string; shown: (v: Dec) => string; hidden: boolean; onOpen: () => void }) {
  const v = latestValue(h)
  if (!v) return null
  const old = isOld(v.date, today)
  const words = `updated ${dayShort(v.date, today)}${old ? ' · old' : ''}`
  const owe = isLiability(h.kind)
  // A loan group holds several types, so each of its rows names its own; an own type is already the band's name.
  const lead = h.kind === 'card_debt' ? `${TYPED_BY_YOU} · ` : owe && h.name.trim().toLowerCase() !== TYPE_NAME[h.kind].toLowerCase() ? `${TYPE_NAME[h.kind]} · ` : ''
  const amount = shown(new D(v.amount))
  return (
    <button type="button" className="networth__row tap-row" aria-label={`Update value of ${h.name}. ${TYPE_NAME[h.kind]}, ${hidden ? 'amount hidden' : amount}${owe ? ', you owe this' : ''}. ${words}`} onClick={onOpen}>
      <span className="row__text">
        <span className="row__label">{h.name}</span>
        <span className={`row__hint networth__age${old ? ' networth__age--old' : ''}`}>{old && <Icon name="clock" size={14} />}{lead}{words}</span>
      </span>
      <span className="budget__amt">{owe ? owed(amount, false) : amount}</span>
      <Icon name="chevron" size={16} className="networth__go" />
    </button>
  )
}

/**
 * "Update N values" (boards F11-4, F11-4b): every value older than a month, one box each, pre-filled with the value it has.
 * Save writes all of them on the chosen day in one go (updateHoldingValues); a box left alone is saved as "checked today".
 * The day can go back, but not before the newest value in the list: each saved value then becomes that holding's current one, so
 * the change shown under a box is the change the total gets. All or nothing: when the save fails, nothing was written, what was
 * typed stays, the store's reason is shown, and the list is drawn again from the holdings still here, so Try again can work.
 */
function UpdateValuesPage({ onClose, onSaved, returnFocus }: { onClose: () => void; onSaved: (n: number) => void; returnFocus: () => HTMLElement | null }) {
  const portfolio = useApp((s) => s.portfolio)
  const money = useMoney()
  const store = useAppStore()
  const today = dayText(Date.now())
  // The list is fixed when the page opens (saving moves a holding out of "old"), and drawn again only after a failed save.
  const [list, setList] = useState(() => oldValues(portfolio.filter((h) => h.deletedAt === null), today))
  const [start] = useState(() => Object.fromEntries(list.map((h) => [h.id, latestValue(h)?.amount ?? ''])))
  const [amounts, setAmounts] = useState<Record<string, string>>(start)
  const [date, setDate] = useState(today)
  const [pickDate, setPickDate] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const dirty = date !== today || list.some((h) => amounts[h.id] !== start[h.id])
  // The newest current value in the list: a day before it would only add a past value to that holding.
  const earliest = list.reduce((a, h) => { const d = latestValue(h)?.date ?? ''; return d > a ? d : a }, '')
  const dayRule = (d: string) => validateValueDay(d, today) ?? (d < earliest ? `Pick a day on or after ${dayShort(earliest, today)}` : null)

  const rowError = (id: string) => (submitted ? validateHoldingAmount(amounts[id] ?? '') : null)
  const dateError = submitted ? dayRule(date) : null

  const save = () => {
    setSubmitted(true)
    const bad = list.find((h) => validateHoldingAmount(amounts[h.id] ?? ''))
    if (bad) return focusField(`uv-${bad.id}`)
    if (dayRule(date)) return focusField('uv-date')
    const replaced = list.some((h) => h.values.some((v) => v.date === date))
    if (store.getState().updateHoldingValues(list.map((h) => ({ id: h.id, amount: amounts[h.id] ?? '' })), date)) {
      // A save that replaced a day's value raises the Undo bar instead (the store); this note would only repeat it.
      if (!replaced) onSaved(list.length)
      return onClose()
    }
    setFailed(store.getState().notice?.text ?? 'Something went wrong')
    const live = new Map(store.getState().portfolio.filter((h) => h.deletedAt === null).map((h) => [h.id, h]))
    const next = list.flatMap((h) => live.get(h.id) ?? [])
    if (next.length === 0) return onClose()
    setList(next)
  }

  return (
    <FormPage
      title="Update values"
      onClose={onClose}
      returnFocus={returnFocus}
      dirty={dirty}
      discardQuestion="Discard what you typed?"
      onSubmit={save}
      footer={<button type="submit" className="btn btn--primary">{failed ? 'Try again' : `Save ${list.length} ${list.length === 1 ? 'value' : 'values'}`}</button>}
    >
      <div className="uv">
        {failed && (
          <div className="uv__fail" role="alert">
            <p className="ffield__error uv__failhead">Couldn't save</p>
            <p className="budget__note">{failed}. Nothing was saved. Your entries are still here.</p>
          </div>
        )}
        <p className="budget__note">Change what moved. The rest are saved as checked today.</p>
        <div className="uv__when">
          <span className="budget__note">Values as of {date === today ? `today, ${dayShortYear(date)}` : dayShortYear(date)}</span>
          <button type="button" className="link-btn" aria-expanded={pickDate} onClick={() => setPickDate((p) => !p)}>Change</button>
        </div>
        {(pickDate || dateError) && (
          <FormField label="As of" htmlFor="uv-date" error={dateError} hint="The day these values are from">
            <input id="uv-date" className="field field--mono field--date" type="date" min={earliest || undefined} max={today} value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={dateError ? true : undefined} aria-describedby="uv-date-msg" />
          </FormField>
        )}
        {list.map((h) => {
          const v = latestValue(h)!
          const err = rowError(h.id)
          const delta = deltaWords(start[h.id] ?? '', amounts[h.id] ?? '', money)
          const replaces = h.values.some((x) => x.date === date)
          return (
            <div key={h.id} className="uv__row">
              <FormField label={h.name} htmlFor={`uv-${h.id}`} hint={`${TYPE_NAME[h.kind]} · was ${money(new D(v.amount))} on ${dayShort(v.date, today)}`} error={err}>
                <MoneyInput id={`uv-${h.id}`} value={amounts[h.id] ?? ''} onChange={(x) => setAmounts((a) => ({ ...a, [h.id]: x }))} invalid={!!err} describedBy={`uv-${h.id}-msg`} />
              </FormField>
              {delta && <p className="budget__note uv__delta">{delta}</p>}
              {replaces && <p className="budget__note uv__delta">This day already has a value. Saving replaces it</p>}
            </div>
          )
        })}
      </div>
    </FormPage>
  )
}

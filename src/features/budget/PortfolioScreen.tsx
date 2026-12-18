import { useRef, useState, type ReactNode } from 'react'
import { EmptyState } from '../../components/EmptyState'
import { FormField, RequiredNote } from '../../components/FormField'
import { Icon } from '../../components/Icon'
import { PickerSelect, type PickOption } from '../../components/PickerSelect'
import { FormPage } from '../../components/FormPage'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { tintStyle } from '../../components/tint'
import { D, type Dec } from '../../engine'
import {
  ASSET_KINDS,
  isLegacyKind,
  LIABILITY_KINDS,
  changeSinceLastUpdate,
  isLiability,
  latestValue,
  monthlySeries,
  netWorthParts,
  splitForNetWorth,
} from '../../engine/investments/portfolio'
import { KIND_LABEL, KIND_ONE, TYPED_BY_YOU, TYPE_NAME, cleanHoldingAmount, cleanHoldingName, isOld, validateHolding, validateHoldingAmount, validateValueDay, type Holding, type HoldingKind } from '../../lib/portfolio'
import { dayText, shortDate } from '../../lib/tasks'
import { monthShortLabel } from '../../lib/budget'
import { DATE_LOCALE } from '../../lib/dateLocale'
import { MoneyInput, focusField } from './formKit'
import { FitHero, useMoney } from './SpendSummary'

const HIDDEN = '••••'
/** A trend column's label: just the month ("Jun"); the full month and year are in the chart's spoken label. */
const MONTH = new Intl.DateTimeFormat(DATE_LOCALE, { month: 'short' })
type SheetState = null | { kind: 'add' } | { kind: 'edit'; id: string } | { kind: 'update' }

/** The kinds the form offers: the old bundled groups stay valid for saved data but are not offered for new holdings. */
const KIND_OPTIONS: PickOption[] = [
  ...ASSET_KINDS.filter((k) => !isLegacyKind(k)).map((k) => ({ value: k, label: KIND_ONE[k], group: 'I own this' })),
  ...LIABILITY_KINDS.map((k) => ({ value: k, label: KIND_ONE[k], group: 'I owe this' })),
]

const pctOf = (part: Dec, whole: Dec): number => (whole.isZero() ? 0 : part.div(whole).times(100).toNumber())
/** "2 Oct", and "2 Oct 2025" when it is not this year. `day` and `today` are 'YYYY-MM-DD'. */
const dayShort = (day: string, today: string): string => {
  const [y = 1970, m = 1, d = 1] = day.split('-').map(Number)
  const words = `${d} ${MONTH_WORDS[m - 1] ?? ''}`
  return String(y) === today.slice(0, 4) ? words : `${words} ${y}`
}
const MONTH_WORDS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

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
export function PortfolioView({ hidden }: { hidden: boolean }) {
  const portfolio = useApp((s) => s.portfolio)
  const money = useMoney()
  const [sheet, setSheet] = useState<SheetState>(null)
  const regionRef = useRef<HTMLDivElement>(null)

  const today = dayText(Date.now())
  const live = portfolio.filter((h) => h.deletedAt === null)
  const shown = (v: Dec) => (hidden ? HIDDEN : money(v))

  const sheets = (
    <>
      {sheet?.kind === 'add' && <AddSheet onClose={() => setSheet(null)} returnFocus={() => regionRef.current} />}
      {sheet?.kind === 'edit' && <UpdateSheet id={sheet.id} onClose={() => setSheet(null)} returnFocus={() => regionRef.current} />}
      {sheet?.kind === 'update' && <UpdateValuesPage onClose={() => setSheet(null)} returnFocus={() => regionRef.current} />}
    </>
  )

  if (live.length === 0) {
    return (
      <div className="networth" role="region" aria-label="Net worth" ref={regionRef} tabIndex={-1}>
        <div className="networth__scroll">
          <EmptyState title="Nothing listed yet" level="h2" action={<button type="button" className="btn btn--primary" onClick={() => setSheet({ kind: 'add' })}>Add</button>}>
            List what you own and what you owe, and this page works out your net worth. It is in rupees and stays on this phone.
          </EmptyState>
        </div>
        {sheets}
      </div>
    )
  }

  const parts = netWorthParts(live, [])
  const total = parts.total
  const old = oldValues(live, today)
  const split = splitForNetWorth(live)
  const names = new Map(live.map((h) => [h.id, h.name]))
  const months = monthlySeries(live, today).filter((m) => m.included > 0)
  const peak = months.reduce((a, m) => (m.total.abs().gt(a) ? m.total.abs() : a), new D(0))
  const holdings = [...live].sort((a, b) => (latestValue(b)?.date ?? '').localeCompare(latestValue(a)?.date ?? '') || a.name.localeCompare(b.name))
  const negative = !hidden && total.isNegative()
  const since = hidden ? null : changeSinceLastUpdate(live)
  const sinceWhen = since ? dayShort(since.lastUpdate, today) : ''
  const open = (id: string) => () => setSheet({ kind: 'edit', id })
  const rows = (kinds: readonly HoldingKind[]) =>
    holdings.filter((h) => kinds.includes(h.kind)).map((h) => <HoldingRow key={h.id} h={h} today={today} shown={shown} onOpen={open(h.id)} />)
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

        {months.length > 1 && !hidden && (
          <>
            <h2 className="group__title">Last 6 months</h2>
            <div className="networth__trend" role="img" aria-label={`Net worth by month: ${months.map((m) => `${monthShortLabel(m.month)} ${money(m.total)}`).join(', ')}`}>
              {months.map((m, i) => (
                <span key={m.month} className="networth__col">
                  <span className="networth__well">
                    <span
                      className={`networth__bar${m.total.isNegative() ? ' networth__bar--negative' : i === months.length - 1 ? ' networth__bar--now' : ''}`}
                      style={{ height: `${Math.max(4, pctOf(m.total.abs(), peak))}%` }}
                    />
                  </span>
                  <span className="networth__month">{MONTH.format(new Date(`${m.month}-15T00:00:00`))}</span>
                </span>
              ))}
            </div>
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
        {(split.loans.count > 0 || split.typedCardDues.count > 0) && <h2 className="group__title">What you owe</h2>}
        {split.loans.count > 0 && (
          <TypeGroup name="Loans" count={split.loans.count} total={owed(shown(split.loans.total), hidden)}>{rows(loanKinds)}</TypeGroup>
        )}
        {split.typedCardDues.count > 0 && (
          <TypeGroup name="Card bills" count={split.typedCardDues.count} total={owed(shown(split.typedCardDues.total), hidden)}>{rows(['card_debt'])}</TypeGroup>
        )}
        {old.length > 0 && (
          <div className="networth__more">
            <button type="button" className="link-btn" onClick={() => setSheet({ kind: 'add' })}>Add to net worth</button>
          </div>
        )}
      </div>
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

/** An owed amount reads with a minus ("−₹3,10,000"); hidden amounts stay dots. Neutral ink, never red: owing is not an error. */
const owed = (text: string, hidden: boolean): string => (hidden || text === HIDDEN ? text : `−${text}`)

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

function HoldingRow({ h, today, shown, onOpen }: { h: Holding; today: string; shown: (v: Dec) => string; onOpen: () => void }) {
  const v = latestValue(h)
  if (!v) return null
  const old = isOld(v.date, today)
  const words = `updated ${dayShort(v.date, today)}${old ? ' · old' : ''}`
  const owe = isLiability(h.kind)
  // A loan group holds several types, so each of its rows names its own; an own type is already the band's name.
  const lead = h.kind === 'card_debt' ? `${TYPED_BY_YOU} · ` : owe && h.name.trim().toLowerCase() !== TYPE_NAME[h.kind].toLowerCase() ? `${TYPE_NAME[h.kind]} · ` : ''
  const amount = shown(new D(v.amount))
  return (
    <button type="button" className="networth__row tap-row" aria-label={`Update value of ${h.name}. ${TYPE_NAME[h.kind]}${owe ? ', you owe this' : ''}. ${words}`} onClick={onOpen}>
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
 * All or nothing: when the save fails, nothing was written and what was typed stays.
 */
function UpdateValuesPage({ onClose, returnFocus }: { onClose: () => void; returnFocus: () => HTMLElement | null }) {
  const portfolio = useApp((s) => s.portfolio)
  const money = useMoney()
  const store = useAppStore()
  const today = dayText(Date.now())
  // The list is fixed when the page opens: saving moves a holding out of "old", and the page closes on success anyway.
  const [list] = useState(() => oldValues(portfolio.filter((h) => h.deletedAt === null), today))
  const [start] = useState(() => Object.fromEntries(list.map((h) => [h.id, latestValue(h)?.amount ?? ''])))
  const [amounts, setAmounts] = useState<Record<string, string>>(start)
  const [date, setDate] = useState(today)
  const [pickDate, setPickDate] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [failed, setFailed] = useState(false)
  const dirty = date !== today || list.some((h) => amounts[h.id] !== start[h.id])

  const rowError = (id: string) => (submitted ? validateHoldingAmount(amounts[id] ?? '') : null)
  const dateError = submitted ? validateValueDay(date, today) : null

  const save = () => {
    setSubmitted(true)
    const bad = list.find((h) => validateHoldingAmount(amounts[h.id] ?? ''))
    if (bad) return focusField(`uv-${bad.id}`)
    if (validateValueDay(date, today)) return focusField('uv-date')
    if (store.getState().updateHoldingValues(list.map((h) => ({ id: h.id, amount: amounts[h.id] ?? '' })), date)) return onClose()
    setFailed(true)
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
            <p className="budget__note">Nothing was saved. Your entries are still here.</p>
          </div>
        )}
        <p className="budget__note">Change what moved. The rest are saved as checked today.</p>
        <div className="uv__when">
          <span className="budget__note">Values as of {date === today ? `today, ${dayShortYear(date)}` : dayShortYear(date)}</span>
          <button type="button" className="link-btn" aria-expanded={pickDate} onClick={() => setPickDate((p) => !p)}>Change</button>
        </div>
        {(pickDate || dateError) && (
          <FormField label="As of" htmlFor="uv-date" error={dateError} hint="The day these values are from">
            <input id="uv-date" className="field field--mono field--date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={dateError ? true : undefined} aria-describedby="uv-date-msg" />
          </FormField>
        )}
        {list.map((h) => {
          const v = latestValue(h)!
          const err = rowError(h.id)
          const delta = deltaWords(start[h.id] ?? '', amounts[h.id] ?? '', money)
          return (
            <div key={h.id} className="uv__row">
              <FormField label={h.name} htmlFor={`uv-${h.id}`} hint={`${TYPE_NAME[h.kind]} · was ${money(new D(v.amount))} on ${dayShort(v.date, today)}`} error={err}>
                <MoneyInput id={`uv-${h.id}`} value={amounts[h.id] ?? ''} onChange={(x) => setAmounts((a) => ({ ...a, [h.id]: x }))} invalid={!!err} describedBy={`uv-${h.id}-msg`} />
              </FormField>
              {delta && <p className="budget__note uv__delta">{delta}</p>}
            </div>
          )
        })}
      </div>
    </FormPage>
  )
}

const dayShortYear = (day: string): string => {
  const [y = 1970, m = 1, d = 1] = day.split('-').map(Number)
  return `${d} ${MONTH_WORDS[m - 1] ?? ''} ${y}`
}

/** "Up ₹35,000" / "Down ₹5,000" once the typed amount differs from the old value; nothing while it is the same or not a number yet. */
function deltaWords(before: string, now: string, money: (v: Dec) => string): string | null {
  if (validateHoldingAmount(now)) return null
  const diff = new D(cleanHoldingAmount(now)).minus(before)
  if (diff.isZero()) return null
  return `${diff.gt(0) ? 'Up' : 'Down'} ${money(diff.abs())}`
}


/** Name, kind, first value and its day. */
function AddSheet({ onClose, returnFocus }: { onClose: () => void; returnFocus: () => HTMLElement | null }) {
  const store = useAppStore()
  const today = dayText(Date.now())
  const [name, setName] = useState('')
  const [kind, setKind] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(today)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [submitted, setSubmitted] = useState(false)
  const [storeError, setStoreError] = useState<string | null>(null)
  const dirty = name !== '' || kind !== '' || amount !== '' || date !== today

  const errors = validateHolding({ name, kind, amount, date }, today)
  const shownErr = (f: keyof typeof errors) => (submitted || touched[f] ? errors[f] : undefined)
  const touch = (f: string) => () => setTouched((t) => ({ ...t, [f]: true }))
  const aria = (f: keyof typeof errors) => ({ 'aria-invalid': shownErr(f) ? (true as const) : undefined, 'aria-describedby': shownErr(f) ? `pf-${f}-msg` : undefined })

  const save = () => {
    setSubmitted(true)
    const first = (['name', 'kind', 'amount', 'date'] as const).find((f) => errors[f])
    if (first) return focusField(`pf-${first}`)
    if (store.getState().addHolding({ name, kind: kind as HoldingKind, amount, date })) return onClose()
    setStoreError(store.getState().notice?.text ?? 'Could not save this')
  }

  return (
    <FormPage
      title="Add to portfolio"
      onClose={onClose}
      returnFocus={returnFocus}
      dirty={dirty}
      discardQuestion="Discard what you typed?"
      onSubmit={save}
      footer={<button type="submit" className="btn btn--primary">Add</button>}
    >
      <div className="save">
        <RequiredNote />
        {storeError && <p className="ffield__error" role="alert">{storeError}</p>}
        <div className="save__card" style={tintStyle(7)}>
          <FormField label="Name" htmlFor="pf-name" required error={shownErr('name')}>
            <input id="pf-name" className="field" value={name} maxLength={60} autoComplete="off" aria-required="true" onChange={(e) => setName(e.target.value)} onBlur={touch('name')} {...aria('name')} />
          </FormField>
          <FormField label="Kind" htmlFor="pf-kind" required error={shownErr('kind')}>
            <PickerSelect id="pf-kind" label="Kind" title="What kind is it?" value={kind} placeholder="Choose" options={KIND_OPTIONS} invalid={!!shownErr('kind')} describedBy={shownErr('kind') ? 'pf-kind-msg' : undefined} onChange={(v) => { setKind(v); touch('kind')() }} />
          </FormField>
          <FormField label="Value today, in rupees" htmlFor="pf-amount" required error={shownErr('amount')} hint="For a loan or card due, the amount you owe">
            <MoneyInput id="pf-amount" value={amount} onChange={setAmount} onBlur={touch('amount')} invalid={!!shownErr('amount')} describedBy={shownErr('amount') ? 'pf-amount-msg' : undefined} />
          </FormField>
          <FormField label="As of" htmlFor="pf-date" required error={shownErr('date')} hint="The day this value is from">
            <input id="pf-date" className="field field--mono field--date" type="date" max={today} aria-required="true" value={date} onChange={(e) => setDate(e.target.value)} onBlur={touch('date')} {...aria('date')} />
          </FormField>
        </div>
      </div>
    </FormPage>
  )
}

/** A new value for one holding: the number is the last one, the day is today. A value on a day that already has one replaces it. */
function UpdateSheet({ id, onClose, returnFocus }: { id: string; onClose: () => void; returnFocus: () => HTMLElement | null }) {
  const holding = useApp((s) => s.portfolio.find((h) => h.id === id && h.deletedAt === null))
  const store = useAppStore()
  const today = dayText(Date.now())
  const last = holding ? latestValue(holding) : null
  const [start] = useState(() => ({ name: holding?.name ?? '', amount: last?.amount ?? '' }))
  const [amount, setAmount] = useState(start.amount)
  const [date, setDate] = useState(today)
  const [name, setName] = useState(start.name)
  const [kind, setKind] = useState<string>(holding?.kind ?? '')
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [submitted, setSubmitted] = useState(false)
  const [storeError, setStoreError] = useState<string | null>(null)
  const dirty = amount !== start.amount || date !== today || name !== start.name || kind !== holding?.kind
  if (!holding || !last) return null

  const errors = validateHolding({ name, kind: holding.kind, amount, date }, today)
  const shownErr = (f: 'name' | 'amount' | 'date') => (submitted || touched[f] ? errors[f] : undefined)
  const touch = (f: string) => () => setTouched((t) => ({ ...t, [f]: true }))
  const aria = (f: 'name' | 'amount' | 'date') => ({ 'aria-invalid': shownErr(f) ? (true as const) : undefined, 'aria-describedby': shownErr(f) ? `pfu-${f}-msg` : undefined })
  const replaces = holding.values.some((v) => v.date === date)
  // Same side only (own to own, owe to owe), so net worth never flips sign. The current kind stays listed even if it is an old group.
  const sameSide = KIND_OPTIONS.filter((o) => isLiability(o.value as HoldingKind) === isLiability(holding.kind)).concat(isLegacyKind(holding.kind) ? [{ value: holding.kind, label: KIND_ONE[holding.kind], group: 'I own this' }] : [])

  const save = () => {
    setSubmitted(true)
    const first = (['amount', 'date', 'name'] as const).find((f) => errors[f])
    if (first) return focusField(`pfu-${first}`)
    const s = store.getState()
    if (cleanHoldingName(name) !== holding.name && !s.renameHolding(id, name)) return setStoreError(store.getState().notice?.text ?? 'Could not rename this')
    if (kind !== holding.kind && !s.setHoldingKind(id, kind as HoldingKind)) return setStoreError(store.getState().notice?.text ?? 'Could not change the kind')
    if (s.updateHoldingValue(id, { amount, date })) return onClose()
    setStoreError(store.getState().notice?.text ?? 'Could not save this value')
  }

  return (
    <FormPage
      title="Update value"
      onClose={onClose}
      dirty={dirty}
      discardQuestion="Discard your changes?"
      onSubmit={save}
      returnFocus={returnFocus}
      footer={<button type="submit" className="btn btn--primary">Save</button>}
    >
      <div className="save">
        <RequiredNote />
        {storeError && <p className="ffield__error" role="alert">{storeError}</p>}
        <div className="save__card" style={tintStyle(7)}>
          <FormField label={`Value of ${holding.name}, in rupees`} htmlFor="pfu-amount" required error={shownErr('amount')} hint={`Last value was from ${shortDate(Date.parse(`${last.date}T00:00:00`))}`}>
            <MoneyInput id="pfu-amount" value={amount} onChange={setAmount} onBlur={touch('amount')} invalid={!!shownErr('amount')} describedBy={shownErr('amount') ? 'pfu-amount-msg' : undefined} />
          </FormField>
          <FormField label="As of" htmlFor="pfu-date" required error={shownErr('date')} hint={replaces ? 'This day already has a value. Saving replaces it' : 'The day this value is from'}>
            <input id="pfu-date" className="field field--mono field--date" type="date" max={today} aria-required="true" value={date} onChange={(e) => setDate(e.target.value)} onBlur={touch('date')} {...aria('date')} />
          </FormField>
          <FormField label="Kind" htmlFor="pfu-kind" hint={isLegacyKind(holding.kind) ? 'This is an old group. Pick the exact kind' : undefined}>
            <PickerSelect id="pfu-kind" label="Kind" title="What kind is it?" value={kind} options={sameSide} onChange={setKind} />
          </FormField>
          <FormField label="Name" htmlFor="pfu-name" required error={shownErr('name')}>
            <input id="pfu-name" className="field" value={name} maxLength={60} autoComplete="off" aria-required="true" onChange={(e) => setName(e.target.value)} onBlur={touch('name')} {...aria('name')} />
          </FormField>
        </div>
        <div>
          <button type="button" className="link-btn link-btn--danger" onClick={() => { store.getState().deleteHolding(id); onClose() }}>Remove this from the list</button>
        </div>
      </div>
    </FormPage>
  )
}

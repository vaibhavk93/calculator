import { useState } from 'react'
import { FormField } from '../../components/FormField'
import { FormPage } from '../../components/FormPage'
import { Icon } from '../../components/Icon'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { D, type Dec } from '../../engine'
import { OWE_TYPES, OWN_TYPES, isLiability, latestValue, sideOf } from '../../engine/investments/portfolio'
import { TYPE_NAME, cleanHoldingAmount, cleanHoldingName, typeChip, validateHolding, validateHoldingAmount, validateValueDay, type Holding, type HoldingKind } from '../../lib/portfolio'
import { dayText } from '../../lib/tasks'
import { ChipChoice } from './addKit'
import { MoneyInput, focusField } from './formKit'
import { FitHero, useMoney } from './SpendSummary'

/**
 * The Net worth forms (R1 boards F11-2, F11-2b, F11-5, F11-6, F11-7): Add, one holding, Edit name or type, Past values.
 * All full pages (owner's rule 2026-12-13). Wording follows docs/budget/27-net-worth-flow.md section 8: "type", never "kind".
 */

const MONTH_WORDS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2 Oct", and "2 Oct 2025" when it is not this year. `day` and `today` are 'YYYY-MM-DD'. */
export function dayShort(day: string, today: string): string {
  const [y = 1970, m = 1, d = 1] = day.split('-').map(Number)
  const words = `${d} ${MONTH_WORDS[m - 1] ?? ''}`
  return String(y) === today.slice(0, 4) ? words : `${words} ${y}`
}

/** "2 Oct 2026". */
export const dayShortYear = (day: string): string => {
  const [y = 1970, m = 1, d = 1] = day.split('-').map(Number)
  return `${d} ${MONTH_WORDS[m - 1] ?? ''} ${y}`
}

/** "Up ₹35,000" / "Down ₹5,000" once the typed amount differs from the old one; nothing while it is the same or not a number yet. */
export function deltaWords(before: string, now: string, money: (v: Dec) => string): string | null {
  if (validateHoldingAmount(now)) return null
  const diff = new D(cleanHoldingAmount(now)).minus(before)
  if (diff.isZero()) return null
  return `${diff.gt(0) ? 'Up' : 'Down'} ${money(diff.abs())}`
}

/** An owed amount reads with a minus ("−₹3,10,000"); hidden amounts stay dots. Neutral ink, never red: owing is not an error. */
export const owed = (text: string, hidden: boolean): string => (hidden || text === '••••' ? text : `−${text}`)

type Side = 'own' | 'owe'
const typesOf = (side: Side): readonly HoldingKind[] => (side === 'own' ? OWN_TYPES : OWE_TYPES)
const chipOptions = (side: Side, extra?: HoldingKind) => {
  const kinds = typesOf(side)
  const all = extra && !kinds.includes(extra) ? [...kinds, extra] : kinds
  return all.map((k) => ({ value: k, label: typeChip(k), id: `pf-kind-${k}` }))
}

/** "Own or owe": two pills, one chosen. Locked (Edit) it is read only and the other side is dimmed. */
function SideToggle({ side, onChange, locked }: { side: Side; onChange?: (s: Side) => void; locked?: boolean }) {
  const opts: { value: Side; label: string }[] = [{ value: 'own', label: 'I own' }, { value: 'owe', label: 'I owe' }]
  return (
    <div className="nwside" role="radiogroup" aria-label="Own or owe" aria-disabled={locked ? true : undefined}>
      {opts.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={side === o.value} disabled={locked && side !== o.value} className="nwside__opt" onClick={() => !locked && onChange?.(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** The one quiet date line: "As of today, 14 Dec 2026  Change". The box opens only on Change (or when it has an error). */
function AsOf({ id, date, today, onChange, error, note }: { id: string; date: string; today: string; onChange: (d: string) => void; error?: string | null; note?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="uv__when">
        <span className="budget__note">As of {date === today ? `today, ${dayShortYear(date)}` : dayShortYear(date)}</span>
        <button type="button" className="link-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>Change</button>
      </div>
      {(open || error) && (
        <FormField label="As of" htmlFor={id} error={error}>
          <input id={id} className="field field--mono field--date" type="date" max={today} value={date} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-msg` : undefined} />
        </FormField>
      )}
      {note && <p className="budget__note">{note}</p>}
    </>
  )
}

/** Add to net worth (F11-2, F11-2b). `preset` is a starter chip from the first visit page. */
export function AddHoldingPage({ preset, onClose, returnFocus }: { preset?: HoldingKind; onClose: () => void; returnFocus: () => HTMLElement | null }) {
  const store = useAppStore()
  const today = dayText(Date.now())
  const [side, setSide] = useState<Side>(preset ? sideOf(preset) : 'own')
  const [kind, setKind] = useState<string>(preset ?? '')
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(today)
  const [submitted, setSubmitted] = useState(false)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [storeError, setStoreError] = useState<string | null>(null)
  const dirty = name !== '' || amount !== '' || date !== today || kind !== (preset ?? '') || side !== (preset ? sideOf(preset) : 'own')
  const owe = side === 'owe'

  const raw = validateHolding({ name, kind, amount, date }, today)
  const errors = {
    name: raw.name ? 'Add a name' : undefined,
    kind: raw.kind ? 'Pick a type' : undefined,
    amount: raw.amount ? (raw.amount === 'Enter an amount above zero' ? `Enter an amount above ₹0${owe ? ', without future interest' : ''}` : raw.amount) : undefined,
    date: raw.date,
  }
  const shown = (f: keyof typeof errors) => (submitted || touched[f] ? errors[f] : undefined)
  const touch = (f: string) => () => setTouched((t) => ({ ...t, [f]: true }))

  const pickSide = (s: Side) => {
    if (s === side) return
    setSide(s)
    setKind('')
  }
  const save = () => {
    setSubmitted(true)
    const first = (['name', 'kind', 'amount', 'date'] as const).find((f) => errors[f])
    if (first) return focusField(first === 'kind' ? `pf-kind-${typesOf(side)[0]}` : `pf-${first}`)
    if (store.getState().addHolding({ name, kind: kind as HoldingKind, amount, date })) return onClose()
    setStoreError(store.getState().notice?.text ?? 'Could not save this')
  }

  return (
    <FormPage title="Add to net worth" onClose={onClose} returnFocus={returnFocus} dirty={dirty} discardQuestion="Discard what you typed?" onSubmit={save} footer={<button type="submit" className="btn btn--primary">Add</button>}>
      <div className="nwform">
        {storeError && <p className="ffield__error" role="alert">{storeError}</p>}
        <div className="ffield">
          <span className="ffield__label" id="pf-side-l">Own or owe <span className="req" aria-hidden="true">*</span></span>
          <SideToggle side={side} onChange={pickSide} />
        </div>
        <div className="ffield" data-invalid={shown('kind') ? '' : undefined}>
          <span className="ffield__label" id="pf-kind-l">Type <span className="req" aria-hidden="true">*</span><span className="sr-only"> (required)</span></span>
          <ChipChoice labelledBy="pf-kind-l" value={(kind || null) as HoldingKind | null} options={chipOptions(side)} onChange={(v) => { setKind(v); touch('kind')() }} />
          {shown('kind') && <p className="ffield__error" role="alert">{shown('kind')}</p>}
        </div>
        <FormField label="Name" htmlFor="pf-name" required error={shown('name')}>
          <input id="pf-name" className="field" value={name} maxLength={60} placeholder={owe ? 'e.g. HDFC home loan' : 'e.g. HDFC Savings'} autoComplete="off" aria-required="true" onChange={(e) => setName(e.target.value)} onBlur={touch('name')} aria-invalid={shown('name') ? true : undefined} aria-describedby={shown('name') ? 'pf-name-msg' : undefined} />
        </FormField>
        <FormField label={owe ? 'Amount still owed' : 'Value today'} htmlFor="pf-amount" required error={shown('amount')} hint={owe ? 'Without future interest' : undefined}>
          <MoneyInput id="pf-amount" value={amount} onChange={setAmount} onBlur={touch('amount')} invalid={!!shown('amount')} describedBy={shown('amount') || owe ? 'pf-amount-msg' : undefined} />
        </FormField>
        <AsOf id="pf-date" date={date} today={today} onChange={setDate} error={shown('date')} />
      </div>
    </FormPage>
  )
}

/** Edit name or type (F11-6). Own or owe is locked: past values would flip sign. */
export function EditDetailsPage({ id, onClose }: { id: string; onClose: () => void }) {
  const holding = useApp((s) => s.portfolio.find((h) => h.id === id && h.deletedAt === null))
  const store = useAppStore()
  const [start] = useState(() => ({ name: holding?.name ?? '', kind: holding?.kind ?? '' }))
  const [name, setName] = useState(start.name)
  const [kind, setKind] = useState<string>(start.kind)
  const [submitted, setSubmitted] = useState(false)
  const [storeError, setStoreError] = useState<string | null>(null)
  if (!holding) return null
  const side = sideOf(holding.kind)
  const dirty = name !== start.name || kind !== start.kind
  const nameError = submitted && !cleanHoldingName(name) ? 'Add a name' : undefined

  const save = () => {
    setSubmitted(true)
    if (!cleanHoldingName(name)) return focusField('pfe-name')
    const s = store.getState()
    if (cleanHoldingName(name) !== holding.name && !s.renameHolding(id, name)) return setStoreError(store.getState().notice?.text ?? 'Could not rename this')
    if (kind !== holding.kind && !s.setHoldingKind(id, kind as HoldingKind)) return setStoreError(store.getState().notice?.text ?? 'Could not change the type')
    onClose()
  }

  return (
    <FormPage title="Edit name or type" onClose={onClose} dirty={dirty} discardQuestion="Discard your changes?" onSubmit={save} footer={<button type="submit" className="btn btn--primary">Save</button>}>
      <div className="nwform">
        {storeError && <p className="ffield__error" role="alert">{storeError}</p>}
        <div className="ffield">
          <span className="ffield__label">Own or owe</span>
          <SideToggle side={side} locked />
          <p className="ffield__hint">This can't switch to {side === 'own' ? 'I owe' : 'I own'}, or its past values would flip. Remove it and add it again instead.</p>
        </div>
        <div className="ffield">
          <span className="ffield__label" id="pfe-kind-l">Type</span>
          <ChipChoice labelledBy="pfe-kind-l" value={kind as HoldingKind} options={chipOptions(side, holding.kind).map((o) => ({ ...o, id: `pfe-kind-${o.value}` }))} onChange={setKind} />
        </div>
        <FormField label="Name" htmlFor="pfe-name" required error={nameError}>
          <input id="pfe-name" className="field" value={name} maxLength={60} autoComplete="off" aria-required="true" onChange={(e) => setName(e.target.value)} aria-invalid={nameError ? true : undefined} aria-describedby={nameError ? 'pfe-name-msg' : undefined} />
        </FormField>
      </div>
    </FormPage>
  )
}

/** One holding (F11-5): its current value, a box for the new one, three past values, Edit and Remove. */
export function HoldingPage({ id, onClose, returnFocus }: { id: string; onClose: () => void; returnFocus: () => HTMLElement | null }) {
  const holding = useApp((s) => s.portfolio.find((h) => h.id === id && h.deletedAt === null))
  const store = useAppStore()
  const money = useMoney()
  const today = dayText(Date.now())
  const last = holding ? latestValue(holding) : null
  const [start] = useState(() => last?.amount ?? '')
  const [amount, setAmount] = useState(start)
  const [date, setDate] = useState(today)
  const [touched, setTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [storeError, setStoreError] = useState<string | null>(null)
  const [sub, setSub] = useState<null | 'edit' | 'past'>(null)
  if (!holding || !last) return null

  const owe = isLiability(holding.kind)
  const dirty = amount !== start || date !== today
  const amountError = submitted || touched ? validateHoldingAmount(amount) : null
  const dateError = submitted ? validateValueDay(date, today) : null
  const replaces = holding.values.some((v) => v.date === date)
  // A day before the current value goes into past values: the current value (and the total) stay, so no change is shown.
  const older = date < last.date
  const delta = older ? null : deltaWords(start, amount, money)
  const recent = [...holding.values].reverse().slice(0, 3)
  const shownAmount = (v: string) => (owe ? owed(money(new D(v)), false) : money(new D(v)))

  const save = () => {
    setSubmitted(true)
    if (validateHoldingAmount(amount)) return focusField('pfu-amount')
    if (validateValueDay(date, today)) return focusField('pfu-date')
    if (store.getState().updateHoldingValue(id, { amount, date })) return onClose()
    setStoreError(store.getState().notice?.text ?? 'Could not save this value')
  }
  const remove = () => {
    store.getState().deleteHolding(id)
    onClose()
  }

  return (
    <>
      <FormPage title={holding.name} onClose={onClose} returnFocus={returnFocus} dirty={dirty} discardQuestion="Discard your changes?" onSubmit={save} footer={<button type="submit" className="btn btn--primary">Update value</button>}>
        <div className="nwform">
          {storeError && <p className="ffield__error" role="alert">{storeError}</p>}
          <div className="nwhold">
            <span className="budget__note">{TYPE_NAME[holding.kind]}{owe ? ', you owe this' : ''}</span>
            <FitHero text={shownAmount(last.amount)} maxRem={1.75} className="nwhold__amt" />
            <span className="budget__note">Updated {dayShort(last.date, today)}</span>
          </div>
          <FormField label="New value" htmlFor="pfu-amount" required error={amountError}>
            <MoneyInput id="pfu-amount" value={amount} onChange={setAmount} onBlur={() => setTouched(true)} invalid={!!amountError} describedBy={amountError ? 'pfu-amount-msg' : undefined} />
          </FormField>
          {delta && <p className="budget__note uv__delta">{delta}</p>}
          <AsOf id="pfu-date" date={date} today={today} onChange={setDate} error={dateError} note={replaces ? 'This day already has a value. Saving replaces it' : older ? 'Older than the current value, so it is saved as a past value' : undefined} />
          <h2 className="group__title">Past values <span className="networth__count">{holding.values.length}</span></h2>
          <div className="group">
            {recent.map((v) => (
              <div key={v.date} className="nwpast">
                <span>{dayShort(v.date, today)}</span>
                <span className="budget__amt">{shownAmount(v.amount)}</span>
              </div>
            ))}
          </div>
          {holding.values.length > 3 && (
            <div>
              <button type="button" className="link-btn" onClick={() => setSub('past')}>See all {holding.values.length}</button>
            </div>
          )}
          <div className="group">
            <button type="button" className="row row--button tap-row" onClick={() => setSub('edit')}>
              <span className="row__text"><span className="row__label">Edit name or type</span></span>
              <Icon name="chevron" size={16} className="networth__go" />
            </button>
          </div>
          <div>
            <button type="button" className="link-btn link-btn--danger" onClick={remove}>Remove from net worth</button>
          </div>
        </div>
      </FormPage>
      {sub === 'edit' && <EditDetailsPage id={id} onClose={() => setSub(null)} />}
      {sub === 'past' && <PastValuesPage holding={holding} onClose={() => setSub(null)} />}
    </>
  )
}

/** Past values (F11-7): read only. The chart, the change since the first value, and every value newest first with its change. */
export function PastValuesPage({ holding, onClose }: { holding: Holding; onClose: () => void }) {
  const money = useMoney()
  const today = dayText(Date.now())
  const owe = isLiability(holding.kind)
  const values = holding.values
  const first = values[0]
  const last = values[values.length - 1]
  if (!first || !last) return null
  const net = new D(last.amount).minus(first.amount)
  const peak = values.reduce((a, v) => (new D(v.amount).gt(a) ? new D(v.amount) : a), new D(0))
  const bars = values.slice(-12)
  const words = (d: Dec) => (d.isZero() ? 'No change' : `${d.gt(0) ? 'Up' : 'Down'} ${money(d.abs())}`)
  const tone = (d: Dec) => (owe || d.isZero() ? '' : d.gt(0) ? ' networth__up' : ' networth__down')
  const month = (day: string) => MONTH_WORDS[Number(day.slice(5, 7)) - 1] ?? ''
  const shownAmount = (v: string) => (owe ? owed(money(new D(v)), false) : money(new D(v)))

  return (
    <FormPage title="Past values" onClose={onClose}>
      <div className="nwform">
        <div className="nwhold">
          <span className="budget__note">{holding.name} · {TYPE_NAME[holding.kind]}</span>
          <FitHero text={shownAmount(last.amount)} maxRem={1.75} className="nwhold__amt" />
        </div>
        {values.length > 1 && (
          <>
            <div className="networth__trend nwpast__chart" role="img" aria-label={`Values from ${dayShort(bars[0]!.date, today)} to ${dayShort(last.date, today)}: ${bars.map((v) => `${dayShort(v.date, today)} ${money(new D(v.amount))}`).join(', ')}`}>
              <div className="networth__plot">
                {bars.map((v, i) => (
                  <span key={v.date} className="networth__col">
                    <span className="networth__well networth__well--up networth__well--full">
                      <span className={`networth__bar${i === bars.length - 1 ? ' networth__bar--now' : ''}`} style={{ height: `${Math.max(4, peak.isZero() ? 0 : new D(v.amount).div(peak).times(100).toNumber())}%` }} />
                    </span>
                  </span>
                ))}
              </div>
              <div className="networth__months" aria-hidden="true">
                {bars.map((v, i) => <span key={v.date} className="networth__month">{i === 0 || i === bars.length - 1 ? month(v.date) : ''}</span>)}
              </div>
            </div>
            <p className="networth__since">
              <span className={`budget__amt${tone(net)}`}>{words(net)}</span> since {dayShort(first.date, today)} · {values.length} values
            </p>
          </>
        )}
        <h2 className="group__title">All values <span className="networth__count">{values.length}</span></h2>
        <div className="group">
          {[...values].reverse().map((v, from) => {
            const i = values.length - 1 - from
            const prev = values[i - 1]
            const d = prev ? new D(v.amount).minus(prev.amount) : null
            const note = d ? words(d) : 'First value'
            return (
              <div key={v.date} className="nwpast nwpast--tall">
                <span className="row__text">
                  <span className="row__label">{dayShortYear(v.date)}</span>
                  <span className={`row__hint${d ? tone(d) : ''}`}>{i === values.length - 1 && values.length > 1 ? `Current value · ${note}` : note}</span>
                </span>
                <span className="budget__amt">{shownAmount(v.amount)}</span>
              </div>
            )
          })}
        </div>
      </div>
    </FormPage>
  )
}

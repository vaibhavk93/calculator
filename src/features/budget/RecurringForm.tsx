import { useMemo, useState } from 'react'
import { FormField, RequiredNote } from '../../components/FormField'
import { FormPage } from '../../components/FormPage'
import type { PickOption } from '../../components/PickerSelect'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { activeCategories, categoryName, cleanPaymentCount, instrumentLabel, MAX_PAYMENTS, monthKey, recentCategoryIds, validateCategoryName, validateDate, type BillRepeat, type PresetRepeat, type RecurringItem } from '../../lib/budget'
import type { Every, EveryUnit } from '../../lib/memory'
import { dayMonth, lastPaymentAt, modeForInstrument, validateBill, validateDueDate } from '../../lib/recurring'
import { dayText, parseDay } from '../../lib/tasks'
import { parseNum } from '../../lib/tool'
import { Toggle } from '../settings/controls'
import { ChipChoice } from './addKit'
import { focusField, MoneyInput } from './formKit'
import { PickView } from './pick'
import { useMoney } from './SpendSummary'

/** The most a person can say for "Another rhythm": days, weeks or months (spec gap 7). */
const EVERY_CAP: Record<EveryUnit, number> = { day: 365, week: 52, month: 60 }
const CHIPS_MAX = 4

const RHYTHMS: { value: BillRepeat; label: string }[] = [
  { value: 'weekly', label: 'Every week' },
  { value: 'monthly', label: 'Every month' },
  { value: 'quarterly', label: 'Every 3 months' },
  { value: 'halfYearly', label: 'Every 6 months' },
  { value: 'yearly', label: 'Every year' },
  { value: 'custom', label: 'Another rhythm…' },
]

type View = 'form' | 'category' | 'account'

/**
 * Step 5.1 (boards F7-2, F10-6c, F10-6e): one full page to add a recurring bill or edit one. Amount and Name, how often it repeats
 * (the rhythms of Step 1.4, "Another rhythm" being every N days, weeks or months), the next due date, Category, Paid from, how it
 * ends (decision D3: never, or after N payments) and the next entry. Pause, Resume and Stop are on the Recurring page, in place.
 */
export function RecurringForm({ id, name, varies, onClose, returnFocus }: {
  /** Edit this bill; absent: add a new one. */
  id?: string
  /** Add only: the name to start with (a chip on the empty page). */
  name?: string
  /** Add only: the amount changes each time (the Electricity chip). */
  varies?: boolean
  onClose: () => void
  returnFocus?: () => HTMLElement | null
}) {
  const budget = useApp((s) => s.budget)
  const reminders = useApp((s) => s.reminders)
  const store = useAppStore()
  const money = useMoney()
  const item: RecurringItem | undefined = id ? (budget.recurring ?? []).find((i) => i.id === id && i.deletedAt === null) : undefined
  const rem = item ? reminders.find((r) => r.cardId === item.cardId) : undefined
  const editing = id !== undefined
  // A paused bill has no date to change: Resume brings it back first.
  const showDate = !editing || (!!item && !item.paused && rem !== undefined)

  const [start] = useState(() => ({
    title: item?.title ?? name ?? '',
    amount: item?.amount ?? '',
    repeat: (item?.repeat ?? 'monthly') as BillRepeat,
    n: item?.every ? String(item.every.n) : '2',
    unit: (item?.every?.unit ?? 'week') as EveryUnit,
    date: rem ? dayText(rem.dueAt) : editing ? '' : dayText(Date.now()),
    categoryId: item?.categoryId ?? null,
    instrumentId: item?.instrumentId ?? null,
    cash: item?.mode === 'cash',
    ends: item?.remaining !== undefined,
    left: item?.remaining === undefined ? '' : String(item.remaining),
    varies: item?.varies ?? varies ?? false,
    autopay: item?.autopay ?? false,
  }))
  const [title, setTitle] = useState(start.title)
  const [amount, setAmount] = useState(start.amount)
  const [repeat, setRepeat] = useState<BillRepeat>(start.repeat)
  const [everyN, setEveryN] = useState(start.n)
  const [everyUnit, setEveryUnit] = useState<EveryUnit>(start.unit)
  const [date, setDate] = useState(start.date)
  const [categoryId, setCategoryId] = useState<string | null>(start.categoryId)
  const [instrumentId, setInstrumentId] = useState<string | null>(start.instrumentId)
  const [cash, setCash] = useState(start.cash)
  const [ends, setEnds] = useState(start.ends)
  const [left, setLeft] = useState(start.left)
  const [isVaries, setVaries] = useState(start.varies)
  const [autopay, setAutopay] = useState(start.autopay)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [submitted, setSubmitted] = useState(false)
  const [storeError, setStoreError] = useState<string | null>(null)
  const [view, setView] = useState<View>('form')

  const touch = (f: string) => () => setTouched((t) => ({ ...t, [f]: true }))
  const dirty = title !== start.title || amount !== start.amount || repeat !== start.repeat || (repeat === 'custom' && (everyN !== start.n || everyUnit !== start.unit)) || date !== start.date || categoryId !== start.categoryId || instrumentId !== start.instrumentId || cash !== start.cash || ends !== start.ends || left !== start.left || isVaries !== start.varies || autopay !== start.autopay

  // ---- errors, in words
  const base = validateBill({ title, amount, date: null })
  // A new bill's first date is today or later; an old one that is already overdue keeps its date until the person changes it.
  const dueProblem = !showDate ? null : !editing || date !== start.date ? validateDueDate(date) : validateDate(date)
  const errors = { ...base, ...(dueProblem ? { date: dueProblem } : {}) }
  const everyNum = Number(everyN)
  const everyError = repeat === 'custom' && !(Number.isInteger(everyNum) && everyNum >= 1 && everyNum <= EVERY_CAP[everyUnit]) ? `Use a whole number from 1 to ${EVERY_CAP[everyUnit]}` : undefined
  const count = ends ? cleanPaymentCount(left) : null
  const leftError = ends && (count === null || count === undefined) ? `Use a whole number from 1 to ${MAX_PAYMENTS}` : undefined
  const shown = (f: 'title' | 'amount' | 'date') => (submitted || touched[f] ? errors[f] : undefined)
  const aria = (f: 'title' | 'amount' | 'date') => ({ 'aria-invalid': shown(f) ? (true as const) : undefined, 'aria-describedby': shown(f) ? `bill-${f}-msg` : undefined })

  const cadence: PresetRepeat | Every = repeat === 'custom' ? { n: Number.isFinite(everyNum) ? everyNum : 1, unit: everyUnit } : repeat
  const dateTs = showDate && !errors.date ? parseDay(date) : (item?.pausedDue ?? null)
  const anchor = dateTs === null ? null : new Date(dateTs).getDate()
  const last = ends && typeof count === 'number' && dateTs !== null && anchor !== null && !everyError ? lastPaymentAt(dateTs, cadence, anchor, count) : null
  const amt = errors.amount ? null : parseNum(amount)
  const nextText = dateTs === null ? null : amt ? `${dayMonth(dateTs)} · ${money(amt)}` : dayMonth(dateTs)

  // ---- Category: the most recent as chips, "+ New" opens the full list (where a new one can be named)
  const month = monthKey(new Date())
  const usable = useMemo(() => activeCategories(budget, month), [budget, month])
  const catChips = useMemo(() => {
    const recent = recentCategoryIds(budget, CHIPS_MAX, month)
    const fill = usable.filter((c) => c.parentId === null && !recent.includes(c.id)).map((c) => c.id)
    let ids = [...recent, ...fill].slice(0, CHIPS_MAX)
    if (categoryId !== null && !ids.includes(categoryId)) ids = [categoryId, ...ids].slice(0, CHIPS_MAX)
    return ids
  }, [budget, month, usable, categoryId])
  const categoryOptions = useMemo<PickOption[]>(() => {
    const out: PickOption[] = [{ value: '', label: 'Uncategorised' }]
    for (const top of usable.filter((c) => c.parentId === null)) {
      out.push({ value: top.id, label: top.name })
      for (const sub of usable.filter((c) => c.parentId === top.id)) out.push({ value: sub.id, label: categoryName(budget, sub.id) })
    }
    return out
  }, [budget, usable])
  const addCategory = useApp((s) => s.addCategory)
  const checkNewCategory = (n: string) => (budget.categories.some((c) => c.deletedAt === null && c.parentId === null && c.name.toLowerCase() === n.toLowerCase()) ? null : validateCategoryName(n, budget, null))

  // ---- Paid from: the accounts and cards as chips, then Cash
  const accounts = budget.instruments.filter((i) => i.deletedAt === null)
  const accChips = useMemo(() => {
    let ids = accounts.slice(0, CHIPS_MAX).map((i) => i.id)
    if (instrumentId !== null && !ids.includes(instrumentId) && accounts.some((i) => i.id === instrumentId)) ids = [instrumentId, ...ids.slice(0, CHIPS_MAX - 1)]
    return ids
  }, [accounts, instrumentId])
  const chosenInstrument = accounts.find((i) => i.id === instrumentId)
  const pickAccount = (v: string | null) => { setInstrumentId(v); setCash(false); if (v === null) setAutopay(false) }

  const save = () => {
    setSubmitted(true)
    const first = (['title', 'amount', 'date'] as const).find((f) => errors[f])
    if (first) return focusField(`bill-${first}`)
    if (everyError) return focusField('bill-every')
    if (leftError) return focusField('bill-left')
    const mode = chosenInstrument ? modeForInstrument(chosenInstrument) : cash ? ('cash' as const) : null
    const remaining = ends ? (count as number) : null
    const ok = editing
      ? store.getState().updateBill(id!, { title, amount, repeat: cadence, remaining, varies: isVaries, autopay, categoryId, mode, instrumentId: chosenInstrument ? chosenInstrument.id : null, ...(showDate && date !== start.date ? { date } : {}) })
      : store.getState().addBill({ title, amount, repeat: cadence, date, remaining, categoryId, mode, instrumentId: chosenInstrument ? chosenInstrument.id : null, ...(isVaries ? { varies: true } : {}), ...(autopay ? { autopay: true } : {}) })
    if (ok) return onClose()
    setStoreError(store.getState().notice?.text ?? 'Could not save this bill')
  }

  if (editing && !item) return null

  const overlay =
    view === 'category' ? (
      <PickView
        title="Category"
        options={categoryOptions}
        value={categoryId ?? ''}
        onBack={() => setView('form')}
        onPick={(v) => { setCategoryId(v === '' ? null : v); setView('form') }}
        onAddName={(n) => addCategory(n)}
        validateAdd={checkNewCategory}
        addLabel="Add category"
      />
    ) : view === 'account' ? (
      <PickView
        title="Paid from"
        options={[{ value: '', label: 'None' }, ...accounts.map((i) => ({ value: i.id, label: instrumentLabel(i) }))]}
        value={instrumentId ?? ''}
        onBack={() => setView('form')}
        onPick={(v) => { pickAccount(v === '' ? null : v); setView('form') }}
      />
    ) : null

  return (
    <>
      <FormPage
        title={editing ? 'Edit recurring bill' : 'Add recurring bill'}
        onClose={onClose}
        dirty={dirty}
        discardQuestion="Discard your changes?"
        returnFocus={returnFocus}
        footer={<button type="button" className="btn btn--primary" onClick={save}>{editing ? 'Save' : 'Add recurring bill'}</button>}
      >
        <div className="rec__form">
          <RequiredNote />
          {storeError && <p className="ffield__error" role="alert">{storeError}</p>}
          <div className="rec__pair">
            <FormField label="Amount" htmlFor="bill-amount" required error={shown('amount')}>
              <MoneyInput id="bill-amount" value={amount} onChange={setAmount} onBlur={touch('amount')} invalid={!!shown('amount')} describedBy={shown('amount') ? 'bill-amount-msg' : undefined} />
            </FormField>
            <FormField label="Name" htmlFor="bill-title" required error={shown('title')}>
              <input id="bill-title" className="field" value={title} maxLength={120} autoComplete="off" aria-required="true" onChange={(e) => setTitle(e.target.value)} onBlur={touch('title')} {...aria('title')} />
            </FormField>
          </div>

          <div className="ffield">
            <span className="ffield__label" id="bill-repeat-label">Repeats</span>
            <ChipChoice<BillRepeat> id="bill-repeat" labelledBy="bill-repeat-label" value={repeat} onChange={setRepeat} options={RHYTHMS} />
            {repeat === 'custom' && (
              <div className="addx__every">
                <input id="bill-every" className="field field--mono" inputMode="numeric" aria-label="Every how many" autoComplete="off" value={everyN} onChange={(e) => setEveryN(e.target.value.replace(/\D/g, '').slice(0, 3))} aria-invalid={everyError ? true : undefined} aria-describedby={everyError ? 'bill-every-msg' : undefined} />
                <ChipChoice<EveryUnit> label="Unit" value={everyUnit} onChange={setEveryUnit} options={[{ value: 'day', label: 'Days' }, { value: 'week', label: 'Weeks' }, { value: 'month', label: 'Months' }]} />
              </div>
            )}
            {everyError && (submitted || everyN !== start.n) ? <p className="ffield__error" id="bill-every-msg" role="alert">{everyError}</p> : null}
          </div>

          {showDate ? (
            <FormField label="Next due" htmlFor="bill-date" required error={shown('date')} hint={editing ? 'Changes apply from the next entry. Entries already added stay.' : 'It repeats from this date'}>
              <input id="bill-date" className="field field--mono field--date" type="date" aria-required="true" value={date} min={editing ? undefined : dayText(Date.now())} onChange={(e) => setDate(e.target.value)} onBlur={touch('date')} {...aria('date')} />
            </FormField>
          ) : (
            <p className="ffield__hint">{item?.paused ? 'Resume the bill to pick its next due date.' : 'There is no reminder for this bill. Resume it to turn the reminder on.'}</p>
          )}

          <div className="ffield">
            <span className="ffield__label" id="bill-cat-label">Category</span>
            <div className="chips" role="group" aria-labelledby="bill-cat-label" id="bill-cat">
              {catChips.map((cid) => (
                <button key={cid} type="button" className="chip pill" aria-pressed={categoryId === cid} onClick={() => setCategoryId(categoryId === cid ? null : cid)}>{categoryName(budget, cid)}</button>
              ))}
              <button type="button" className="chip pill pill--add" aria-haspopup="dialog" onClick={() => setView('category')}>+ New</button>
            </div>
          </div>

          <div className="ffield">
            <span className="ffield__label" id="bill-from-label">Paid from</span>
            <div className="chips" role="group" aria-labelledby="bill-from-label" id="bill-from">
              {accChips.map((aid) => {
                const a = accounts.find((i) => i.id === aid)!
                return <button key={aid} type="button" className="chip pill" aria-pressed={instrumentId === aid} onClick={() => pickAccount(instrumentId === aid ? null : aid)}>{instrumentLabel(a)}</button>
              })}
              {accounts.length > CHIPS_MAX && <button type="button" className="chip pill pill--more" aria-haspopup="dialog" onClick={() => setView('account')}>More</button>}
              <button type="button" className="chip pill" aria-pressed={cash} onClick={() => { setCash(!cash); if (!cash) { setInstrumentId(null); setAutopay(false) } }}>Cash</button>
            </div>
          </div>

          <div className="rec__switch">
            <span>Amount changes each time</span>
            <Toggle label="Amount changes each time" checked={isVaries} onChange={setVaries} />
          </div>
          {chosenInstrument && (
            <div className="rec__switch">
              <span>Paid on the due day by itself</span>
              <Toggle label="Paid on the due day by itself" checked={autopay} onChange={setAutopay} />
            </div>
          )}

          <div className="ffield">
            <div className="rec__endsrow">
              <span className="ffield__label" id="bill-ends-label">Ends</span>
              {last !== null && <span className="rec__endsnote mn">Last payment {dayMonth(last)} {new Date(last).getFullYear()}</span>}
            </div>
            <ChipChoice<'never' | 'after'>
              id="bill-ends"
              labelledBy="bill-ends-label"
              value={ends ? 'after' : 'never'}
              onChange={(v) => { setEnds(v === 'after'); if (v === 'never') setLeft('') }}
              options={[{ value: 'never', label: 'Never' }, { value: 'after', label: ends && typeof count === 'number' ? `After ${count} payments` : 'After N payments' }]}
            />
            {ends && (
              <div className="rec__left"><FormField label={editing ? 'Payments left' : 'Number of payments'} htmlFor="bill-left" error={submitted || left !== start.left ? leftError : undefined}>
                <input id="bill-left" className="field field--mono" inputMode="numeric" value={left} autoComplete="off" onChange={(e) => setLeft(e.target.value.replace(/\D/g, '').slice(0, 3))} aria-invalid={leftError && (submitted || left !== start.left) ? true : undefined} aria-describedby={leftError && (submitted || left !== start.left) ? 'bill-left-msg' : undefined} />
              </FormField></div>
            )}
          </div>

          {nextText !== null && (
            <div className="rec__next">
              <span className="rec__nextlabel">Next entry</span>
              <span className="mn" data-testid="next-entry">{nextText}</span>
            </div>
          )}
        </div>
      </FormPage>
      {overlay}
    </>
  )
}

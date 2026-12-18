import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/Icon'
import { ScreenHeader } from '../../components/ScreenHeader'
import { PickerSelect } from '../../components/PickerSelect'
import { Sheet } from '../../components/Sheet'
import { Toast } from '../../components/Toast'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { useBackHandler } from '../../components/useBackHandler'
import { D, type Dec } from '../../engine'
import { isIgnored } from '../../lib/smsIgnore'
import { categoryFor } from '../../lib/importGroups'
import { MSG_FILTERS, RANGE_DAYS, agoText, classify, countsOf, notExpenseView, rangeLabel, showsClass, type MsgClass, type MsgFilter } from '../../lib/messageList'
import { isPerson } from '../../lib/inbox'
import { INSTRUMENT_KINDS, categoryName, instrumentLabel, modeLabel, ruleFor, ruleTextFromMerchant, suggestFor } from '../../lib/budget'
import { buildStatementCandidates } from '../../lib/statementParse'
import { copyText } from '../../lib/device'
import { addToParseLog, clearParseLog, loadParseLog, logSalt, readBankMessages, smsSupported } from '../../lib/sms'
import { attachInstrument, buildCandidates, logAsText, maskedSamplesText, newInstruments, seenIdsOf, type Candidate, type ParseLogEntry, type ScanResult } from '../../lib/smsParse'
import { payeeKey, payeeKindFor } from '../../lib/payeeKey'
import { Segmented } from '../settings/controls'
import { Row, Section } from '../../components/Section'
import { IgnoreSheet, canIgnore, type IgnoreTarget } from './IgnoreSheet'
import { ExpenseSheet } from './sheets'
import { ReviewPaymentsPage } from './ReviewPaymentsPage'
import { reviewQueue } from '../../lib/messageReview'
import { ActRow, MoreSheet, PayeeKindChoice, RvMain, isOwnMoney, isOwnMoneyRow, mergedOf, ownWhyOf, plural } from './ReviewKit'
import { shortDate, useMoney } from './SpendSummary'

const DAYS = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
]

/**
 * "Add from messages": reads bank text messages ON THIS PHONE when the user taps Scan, lists the payments it found and lets
 * the user add or skip each one. Nothing is saved without a tap. The message text is never stored; see docs/SMS-CAPTURE.md.
 */
export function ImportScreen({ onBack }: { onBack: () => void }) {
  useBackHandler(true, onBack)
  const budget = useApp((s) => s.budget)
  const add = useApp((s) => s.addExpense)
  const markSeen = useApp((s) => s.markSmsSeen)
  const toast = useApp((s) => s.toast)
  const store = useAppStore()
  const money = useMoney()

  const [days, setDays] = useState('30')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [result, setResult] = useState<ScanResult | null>(null)
  const [edit, setEdit] = useState<Candidate | null>(null)
  const [showDupes, setShowDupes] = useState(false)
  const [logOpen, setLogOpen] = useState(false)
  const [logCount, setLogCount] = useState(0)
  const [stmtFor, setStmtFor] = useState('')
  // An own-money payment the person chose to count as income instead: the add sheet, opened as income.
  const [incomeFor, setIncomeFor] = useState<Candidate | null>(null)
  const [ignoring, setIgnoring] = useState<IgnoreTarget | null>(null)
  const capture = useApp((st) => st.settings.smsCapture)
  // Checking: how many messages have been read so far, of how many (the parser walks them in steps), and what it has found.
  const [progress, setProgress] = useState<{ n: number; m: number; found: number } | null>(null)
  const [checked, setChecked] = useState<{ n: number; m: number; at: number; stopped: boolean } | null>(null)
  const stopRef = useRef(false)
  const [filter, setFilter] = useState<MsgFilter>('all')
  // Recognised payments are all ticked to begin with; these are the ones the person unticked.
  const [off, setOff] = useState<ReadonlySet<string>>(new Set())
  const [showAllRec, setShowAllRec] = useState(false)
  const [rangeOpen, setRangeOpen] = useState(false)
  // Review payments (Step 5.3): a snapshot of what needs a person, and where to start in it.
  const [review, setReview] = useState<{ queue: Candidate[]; start: number } | null>(null)
  const [added, setAdded] = useState<{ id: number; text: string; undo: () => void } | null>(null)
  const addFromMessages = useApp((st) => st.addFromMessages)
  const ignored = useApp((st) => st.settings.smsIgnored)
  const updateSettings = useApp((st) => st.updateSettings)
  const [more, setMore] = useState<Candidate | null>(null)
  const [sessionAdded, setSessionAdded] = useState<{ n: number; total: Dec }>({ n: 0, total: new D(0) })
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => { void loadParseLog().then((l) => setLogCount(l.length)) }, [logOpen])

  const CONSENT_KEY = 'vkcalc.smsConsent'
  const [consent, setConsent] = useState(false)
  const wantScan = () => {
    let known = false
    try { known = localStorage.getItem(CONSENT_KEY) === '1' } catch { /* ask again */ }
    if (known || capture || !smsSupported()) void scan()
    else setConsent(true)
  }

  /** Reads the messages, then walks them in steps so the page can say "18 of 41" and what it has found so far. `quiet`: the automatic check on opening says nothing when this is not a phone. */
  const scan = async (quiet = false, d = days) => {
    if (progress) return
    setBusy(true)
    setMessage(null)
    stopRef.current = false
    const r = await readBankMessages(Number(d))
    if (!r.ok) {
      setBusy(false)
      if (quiet && r.reason === 'unsupported') return
      setResult(null)
      setMessage(
        r.reason === 'unsupported' ? 'Reading messages works only in the Android app.' : r.reason === 'denied'
          ? 'Calc was not allowed to read messages. You can allow it in Android Settings > Apps > Calc > Permissions, then check again.'
          : 'Could not read the messages. Try again.',
      )
      return
    }
    const s = store.getState()
    const suggest = (note: string) => ruleFor(s.budget, note) ?? suggestFor(s.budget, note)
    const salt = await logSalt()
    const m = r.messages.length
    const step = Math.max(10, Math.ceil(m / 20))
    let res = buildCandidates([], s.budget, suggest, salt, s.settings.smsIgnored)
    let n = 0
    let stopped = false
    while (n < m) {
      n = Math.min(m, n + step)
      res = buildCandidates(r.messages.slice(0, n), s.budget, suggest, salt, s.settings.smsIgnored)
      if (n >= m) break
      setProgress({ n, m, found: res.found.length + res.own.length })
      setResult(res)
      await new Promise<void>((done) => setTimeout(done, 0))
      if (stopRef.current) { stopped = true; break }
    }
    setResult(res)
    setOff(new Set())
    setShowAllRec(false)
    setChecked({ n, m, at: Date.now(), stopped })
    void addToParseLog(res.log).then((l) => setLogCount(l.length))
    setProgress(null)
    setBusy(false)
  }

  // Opening the page checks for anything new when capture is on: the person already allowed reading when they turned it on.
  useEffect(() => { if (capture) void scan(true) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setMessage(null)
    if (file.size > 5_000_000) return setMessage('That file is too big for a statement (over 5 MB).')
    if (/\.pdf$/i.test(file.name)) return setMessage('PDF statements are not supported yet. Download the statement as CSV from your bank site and pick that.')
    const s = store.getState()
    const r = buildStatementCandidates(await file.text(), s.budget, stmtFor || null, (note) => ruleFor(s.budget, note) ?? suggestFor(s.budget, note))
    if (!r.ok) { setResult(null); return setMessage(r.message) }
    setResult(r.result)
  }

  const addInstrument = useApp((s) => s.addInstrument)
  const addCard = (n: { bank: string; last4: string; kind: 'credit' | 'debit' | 'bank' | 'wallet' }) => {
    const id = addInstrument({ name: n.bank, kind: n.kind, bank: n.bank, last4: n.last4 })
    const inst = id ? store.getState().budget.instruments.find((i) => i.id === id) : undefined
    if (!inst) return
    setResult((r) => (r ? { ...r, found: attachInstrument(r.found, inst, n.bank, n.last4) } : r))
    toast(`Added ${instrumentLabel(inst)}`)
  }

  // The category a found payment goes under: your own history or rule, else a keyword guess onto your own categories, else none.
  const pickOf = (c: Candidate) => categoryFor(c, isPerson(c.mode, c.merchant, ''), budget.categories)
  const drop = (id: string) => setResult((r) => (r ? { ...r, found: r.found.filter((c) => c.id !== id), own: r.own.filter((c) => c.id !== id) } : r))
  const draftOf = (c: Candidate) => ({
    amount: c.amount,
    categoryId: pickOf(c).categoryId,
    mode: c.mode,
    instrumentId: c.kind === 'cardBill' ? null : c.instrumentId,
    date: c.date,
    note: c.merchant || (c.bank ? `${c.bank} payment` : 'Bank payment'),
    settlement: c.kind === 'cardBill' ? ('cardBill' as const) : null,
  })
  // One tap adds it when everything needed is known. A card bill needs the card picked, so it opens the sheet.
  const quickAdd = (c: Candidate) => {
    if (c.kind === 'cardBill' || !add(draftOf(c))) return setEdit(c)
    markSeen(seenIdsOf(c))
    drop(c.id)
    toast(`Added ${money(new D(c.amount))}`)
  }
  // A merged twin message is remembered too (seenIdsOf), so it does not come back on the next scan.
  const skip = (c: Candidate, said = 'Skipped. It will not show again.') => {
    markSeen(seenIdsOf(c))
    drop(c.id)
    toast(said)
  }

  // A payee the person has said is their own account is their own money, whatever the message looked like. Derived from the store, so Undo puts it back.
  const asSelf = (c: Candidate): Candidate => {
    const k = c.kind === 'spend' && c.nature !== 'ownMoney' ? payeeKey(c.merchant) : null
    return k !== null && payeeKindFor(budget.payeeKinds, k) === 'self' ? { ...c, nature: 'ownMoney', ownKind: 'selfTransfer', ownWhy: 'You told the app this payee is your own account.' } : c
  }
  // What the person already added or skipped (here or by Undo) comes from the store, so Undo on "Added N" brings the payments back.
  const handled = new Set(budget.smsSeen ?? [])
  const live = (c: Candidate) => !handled.has(c.id)
  const fresh = (result?.found.filter((c) => !c.duplicateOfExisting && live(c)) ?? []).map(asSelf)
  const dupes = result?.found.filter((c) => c.duplicateOfExisting && live(c)) ?? []
  const skippedText = result
    ? [result.skipped.credit ? plural(result.skipped.credit, 'money-in message', 'money-in messages') : '', result.skipped.unsure || result.skipped['no-amount'] ? plural((result.skipped.unsure ?? 0) + (result.skipped['no-amount'] ?? 0), 'message', 'messages') + ' could not be read' : ''].filter(Boolean).join(' · ')
    : ''

  // Every payment found, sorted into Needs a look, Recognised or Not an expense (lib/messageList). Money that came back in is never spending.
  const items = [
    ...fresh.map((c) => ({ c, cls: classify(c, pickOf(c), isPerson(c.mode, c.merchant, '')) })),
    ...(result?.own ?? []).filter(live).map((c) => ({ c, cls: 'notExpense' as MsgClass })),
  ]
  const counts = countsOf(items.map((i) => i.cls))
  const of = (k: MsgClass) => items.filter((i) => i.cls === k).map((i) => i.c)
  const lookList = of('look')
  const recList = of('recognised')
  const notList = of('notExpense')
  const ticked = recList.filter((c) => !off.has(c.id))
  const tickedTotal = ticked.reduce((t, c) => t.plus(new D(c.amount)), new D(0))
  const RECENT = 4
  const openReview = (from?: Candidate) => {
    const queue = reviewQueue(items)
    if (queue.length === 0) return
    setReview({ queue, start: Math.max(0, from ? queue.findIndex((q) => q.id === from.id) : 0) })
  }

  // One payment. `kid` = it sits under a repeat payee, so the date leads (the name is already in the header above).
  const row = (c: Candidate, o: { dupe?: boolean; kid?: boolean } = {}) => {
    const { dupe = false, kid = false } = o
    const inst = c.instrumentId ? budget.instruments.find((i) => i.id === c.instrumentId) : undefined
    const how = [c.mode ? modeLabel(c.mode) : '', inst ? instrumentLabel(inst) : c.bank && c.last4 ? `${c.bank} ••${c.last4}` : ''].filter(Boolean).join(' · ')
    // Says why when a rule of yours chose the category, so a wrong rule is easy to spot.
    const rule = c.kind === 'spend' && c.categoryId && c.merchant ? ruleFor(budget, c.merchant) : null
    const pick = pickOf(c)
    const what = c.kind === 'cardBill' ? 'Credit card bill payment' : pick.categoryId ? `${categoryName(budget, pick.categoryId)}${pick.guess ? ' · guess' : rule && rule.categoryId === c.categoryId ? ` (rule: ${rule.match})` : ''}` : 'Not sure'
    const name = c.merchant || 'Bank payment'
    const own = isOwnMoneyRow(c)
    const cameIn = c.direction === 'in'
    const amount = `${cameIn ? '+' : '−'}${money(new D(c.amount))}`
    const askWho = !kid && !cameIn && c.kind === 'spend' && (own ? c.ownKind === 'selfTransfer' : isPerson(c.mode, c.merchant, ''))
    const meta = [kid ? '' : shortDate(c.date), how, dupe ? 'Looks like one you already added' : '', isOwnMoney(c) ? ownWhyOf(c) : ''].filter(Boolean).join(' · ')
    return (
      <div key={c.id} className="rv__item import__row">
        <RvMain
          hook="import__main"
          name={kid ? shortDate(c.date) : name}
          amount={amount}
          meta={meta}
          merged={mergedOf(c)}
          chip={!kid && (pick.categoryId !== null || c.kind === 'cardBill') ? what : undefined}
          label={`Review ${money(new D(c.amount))} ${name}`}
          onClick={() => (c.kind === 'cardBill' ? openReview(c) : setEdit(c))}
        />
        <ActRow>
          {own ? (
            <>
              <button type="button" className="btn btn--primary" aria-label={`${money(new D(c.amount))} ${name} is not a spend`} onClick={() => skip(c, 'Marked as not a spend. It will not show again.')}>Not a spend</button>
              {cameIn ? <button type="button" className="btn" onClick={() => setIncomeFor(c)}>Count as income</button> : <button type="button" className="btn" onClick={() => quickAdd(c)}>Add</button>}
            </>
          ) : (
            <>
              <button type="button" className={dupe ? 'btn' : 'btn btn--primary'} onClick={() => (c.kind === 'cardBill' && !dupe ? openReview(c) : quickAdd(c))}>{dupe ? 'Add anyway' : c.kind === 'cardBill' ? 'Review' : 'Add'}</button>
              <button type="button" className="btn" aria-label={`${dupe ? 'Hide' : 'Skip'} ${money(new D(c.amount))} ${name}`} onClick={() => skip(c)}>{dupe ? 'Hide' : 'Skip'}</button>
            </>
          )}
          {canIgnore({ last4: c.last4, bank: c.bank, sender: c.sender ?? null }) && (
            <button type="button" className="btn" aria-label={`Ignore messages like ${money(new D(c.amount))} ${name}`} onClick={() => setIgnoring({ last4: c.last4, bank: c.bank, sender: c.sender ?? null, cardName: inst ? instrumentLabel(inst) : undefined })}>Ignore</button>
          )}
        </ActRow>
        {askWho && <PayeeKindChoice merchant={c.merchant} />}
      </div>
    )
  }

  const addTicked = () => {
    // Each shop's category is learned, as approving from To review does; a person never is.
    const r = addFromMessages(ticked.map((c) => ({ draft: draftOf(c), seen: seenIdsOf(c), learn: isPerson(c.mode, c.merchant, '') ? null : c.merchant || null })))
    if (r.added === 0) return toast('Could not add these. Open one and try again.')
    const total = r.added === ticked.length ? ` · ${money(tickedTotal)}` : ''
    setSessionAdded((a) => ({ n: a.n + r.added, total: a.total.plus(r.added === ticked.length ? tickedTotal : 0) }))
    setAdded({ id: Date.now(), text: r.added === ticked.length ? `Added ${r.added}${total}` : `Added ${r.added} of ${ticked.length}`, undo: () => { r.undo(); setSessionAdded((a) => ({ n: Math.max(0, a.n - r.added), total: a.total.minus(r.added === ticked.length ? tickedTotal : 0) })) } })
  }
  const whyLook = (c: Candidate): string => {
    const pick = pickOf(c)
    return c.unnamed || !c.merchant ? 'no name' : isPerson(c.mode, c.merchant, '') ? 'looks like a person' : pick.categoryId === null ? 'unknown shop' : pick.guess ? 'category is a guess' : ''
  }
  // One recognised payment: a tick to include it, the rest opens it to look at or change.
  const recRow = (c: Candidate) => {
    const inst = c.instrumentId ? budget.instruments.find((i) => i.id === c.instrumentId) : undefined
    const how = inst ? instrumentLabel(inst) : c.bank && c.last4 ? `${c.bank} ••${c.last4}` : c.mode ? modeLabel(c.mode) : ''
    const pick = pickOf(c)
    const name = c.merchant || 'Bank payment'
    const amt = money(new D(c.amount))
    const on = !off.has(c.id)
    return (
      <div key={c.id} className="msg__row">
        <button type="button" className="msg__tick" role="checkbox" aria-checked={on} aria-label={`Add ${amt} ${name}`} onClick={() => setOff((o) => { const n = new Set(o); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n })}>
          <span className={on ? 'msg__box msg__box--on' : 'msg__box'}>{on && <Icon name="check" size={14} />}</span>
        </button>
        <button type="button" className="msg__main tap-row" aria-label={`Review ${amt} ${name}`} onClick={() => setEdit(c)}>
          <span className="msg__txt">
            <span className="msg__name">{name}</span>
            <span className="msg__meta">{[pick.categoryId ? categoryName(budget, pick.categoryId) : '', how, shortDate(c.date)].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="msg__amt">{amt}</span>
        </button>
      </div>
    )
  }
  // One payment that needs a decision: a warm dot, the reason in words, tap to open it. Skip and the other answers live in the review (Step 5.3).
  const lookRow = (c: Candidate) => {
    const inst = c.instrumentId ? budget.instruments.find((i) => i.id === c.instrumentId) : undefined
    const how = c.mode ? modeLabel(c.mode) : inst ? instrumentLabel(inst) : ''
    const name = c.merchant || 'Bank payment'
    const amt = money(new D(c.amount))
    return (
      <div key={c.id} className="msg__row">
        <span className="msg__dot" aria-hidden="true" />
        <button type="button" className="msg__main tap-row" aria-label={`Review ${amt} ${name}`} onClick={() => openReview(c)}>
          <span className="msg__txt">
            <span className="msg__name">{name}</span>
            <span className="msg__meta">{[how, shortDate(c.date), whyLook(c)].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="msg__amt">{amt}</span>
          <Icon name="chevron" size={18} className="tap-row__chev" />
        </button>
      </div>
    )
  }
  const head = (title: string, n: number, link?: { label: string; run: () => void }) => (
    <h2 className="msg__head">
      <span>{title}</span>
      <span className="msg__count">{n}</span>
      {link && <button type="button" className="link-btn msg__link" onClick={link.run}>{link.label}</button>}
    </h2>
  )
  const lookSection = lookList.length > 0 && (
    <section key="look" aria-label="Needs a look" className="msg__sect rv__section">
      {head('Needs a look', lookList.length, { label: 'Review one by one', run: () => openReview() })}
      <div className="msg__list">{lookList.map(lookRow)}</div>
    </section>
  )
  const shown = showAllRec || filter === 'recognised' ? recList : recList.slice(0, RECENT)
  const recSection = recList.length > 0 && (
    <section key="rec" aria-label="Recognised" className="msg__sect rv__section">
      {head('Recognised', recList.length, { label: ticked.length === 0 ? 'Select all' : 'Select none', run: () => setOff(ticked.length === 0 ? new Set() : new Set(recList.map((c) => c.id))) })}
      <div className="msg__list">
        {shown.map(recRow)}
        {shown.length < recList.length && <button type="button" className="msg__more link-btn" onClick={() => setShowAllRec(true)}>Show {recList.length - shown.length} more</button>}
      </div>
    </section>
  )
  // One row of "Not an expense" (R1 board F7-5e): an icon, what it is in words, the amount, and the one thing to do. Tap the row for the rarer answers.
  const addNot = (c: Candidate) => {
    const v = notExpenseView(c)
    if (v.act === 'markPaid') return openReview(c)
    // Money that came in from your own account is never saved as spending: it is only left out.
    if (v.act === 'leave') return skip(c, 'Left out. It will not show again.')
    const base = draftOf(c)
    const draft = v.act === 'addRefund' ? { ...base, categoryId: null, instrumentId: c.instrumentId, note: c.merchant || 'Refund', refund: true }
      : v.act === 'addIncome' ? { ...base, categoryId: null, mode: null, instrumentId: c.instrumentId, note: c.merchant || 'Income', income: true }
      : base
    const r = addFromMessages([{ draft, seen: seenIdsOf(c) }])
    if (r.added === 0) return toast('Could not add this. Tap it for more.')
    const amt = money(new D(c.amount))
    setAdded({ id: Date.now(), text: v.act === 'addRefund' ? `Added refund ${amt}` : v.act === 'addIncome' ? `Added income ${amt}` : `Added ${amt}`, undo: r.undo })
  }
  const cardNameOf = (c: Candidate) => { const i = c.instrumentId ? budget.instruments.find((x) => x.id === c.instrumentId) : undefined; return i ? instrumentLabel(i) : undefined }
  const notRow = (c: Candidate) => {
    const v = notExpenseView(c)
    const inst = c.instrumentId ? budget.instruments.find((i) => i.id === c.instrumentId) : undefined
    const how = inst ? instrumentLabel(inst) : c.bank && c.last4 ? `${c.bank} ••${c.last4}` : c.bank ?? ''
    const amt = money(new D(c.amount))
    return (
      <div key={c.id} className="msg__row msg__row--wrap">
        <button type="button" className="msg__main msg__main--not tap-row" aria-label={`More for ${amt} ${v.title}`} aria-haspopup="dialog" onClick={() => setMore(c)}>
          <span className="msg__ico" aria-hidden="true"><Icon name={v.icon} size={18} /></span>
          <span className="msg__txt">
            <span className="msg__name">{v.title}</span>
            <span className="msg__meta">{[how, shortDate(c.date)].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="msg__amt">{amt}</span>
        </button>
        <button type="button" className="link-btn msg__go" aria-label={`${v.actLabel} ${amt} ${v.title}`} onClick={() => addNot(c)}>{v.actLabel}</button>
      </div>
    )
  }
  const stopIgnoring = (r: (typeof ignored)[number]) => {
    store.getState().removeIgnore(r.key)
    setAdded({ id: Date.now(), text: `Stopped ignoring ${r.kind === 'sender' ? r.sender : r.label}`, undo: () => { const cur = store.getState().settings.smsIgnored; if (!cur.some((x) => x.key === r.key)) updateSettings({ smsIgnored: [r, ...cur] }) } })
  }
  const notSection = notList.length > 0 && (
    <section key="not" aria-label="Not an expense" className="msg__sect rv__section">
      <h2 className="msg__head">
        <span>Not an expense</span>
        <span className="msg__count">{notList.length}</span>
        <span className="msg__hint">Not in your spending</span>
      </h2>
      <div className="msg__list">{notList.map(notRow)}</div>
    </section>
  )
  const ignoredSection = ignored.length > 0 && (
    <section key="ign" aria-label="Ignored senders" className="msg__sect rv__section">
      {head(ignored.every((r) => r.kind === 'sender') ? 'Ignored senders' : 'Ignored', ignored.length)}
      <div className="msg__list">
        {ignored.map((r) => (
          <div key={r.key} className="msg__row msg__row--wrap">
            <span className="msg__main msg__main--not">
              <span className="msg__txt">
                <span className="msg__name">{r.kind === 'sender' ? r.sender : r.label}</span>
                <span className="msg__meta">{r.kind === 'sender' ? 'Every message from it is dropped' : 'Every message that names it is dropped'}</span>
              </span>
            </span>
            <button type="button" className="link-btn msg__go" aria-label={`Stop ignoring ${r.kind === 'sender' ? r.sender : r.label}`} onClick={() => stopIgnoring(r)}>Stop ignoring</button>
          </div>
        ))}
      </div>
    </section>
  )
  const checking = progress !== null
  const doneCheck = result !== null && !checking
  const caughtUp = doneCheck && counts.all === 0
  const allReviewedHere = filter === 'all' || filter === 'look' || filter === 'recognised'
  const footer = filter !== 'notExpense' && ticked.length > 0 && showsClass(filter, 'recognised') ? (
    <>
      <button type="button" className="btn btn--primary" onClick={addTicked}>Add {ticked.length} recognised · {money(tickedTotal)}</button>
    </>
  ) : filter !== 'notExpense' && lookList.length > 0 && showsClass(filter, 'look') ? (
    <>
      <button type="button" className="btn btn--primary" onClick={() => openReview()}>Review {plural(reviewQueue(items).length, 'payment', 'payments')}</button>
    </>
  ) : (caughtUp && allReviewedHere) || filter === 'notExpense' ? <button type="button" className="btn btn--primary" onClick={onBack}>Done</button> : null

  const statusLine = result || checking ? (
    <div className="msg__status">
      <div className="msg__srow">
        <span className="msg__stxt" role="status" aria-live="polite">
          {checking ? <b>Checking messages: {progress.n} of {progress.m}</b> : <b>{checked?.stopped ? 'Stopped' : 'Up to date'}</b>}
          <span className="msg__sub">
            {checking ? `Found ${progress.found} so far` : checked ? `${checked.stopped ? `${checked.n} of ${checked.m}` : plural(checked.m, 'message', 'messages')} checked${checked.stopped ? '' : ` · ${agoText(checked.at, Date.now())}`}` : ''}
          </span>
        </span>
        {checking
          ? <button type="button" className="link-btn msg__act" onClick={() => { stopRef.current = true }}>Stop</button>
          : <button type="button" className="link-btn msg__act" disabled={busy} onClick={() => void scan()}><Icon name="undo" size={15} /> Check again</button>}
      </div>
      {checking && <div className="msg__track" aria-hidden="true"><i style={{ transform: `scaleX(${progress.m === 0 ? 1 : progress.n / progress.m})` }} /></div>}
    </div>
  ) : null

  const chips = result || checking ? (
    <div className="msg__chips" role="group" aria-label="Show">
      {MSG_FILTERS.map((f) => (
        <button key={f.id} type="button" className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
          {f.label} <span className="msg__n">{counts[f.id]}</span>
        </button>
      ))}
      <button type="button" className="chip chip--range" aria-haspopup="dialog" onClick={() => setRangeOpen(true)}>{rangeLabel(Number(days))} <Icon name="down" size={12} /></button>
    </div>
  ) : null

  const body = (
    <>
      {added && <Toast text={added.text} id={added.id} durationMs={6000} action={{ label: 'Undo', run: added.undo }} onDone={() => setAdded(null)} />}
      {statusLine}
      {chips}
      {(result || checking) && (
        <div className="msg__body">
          {caughtUp && filter !== 'notExpense' ? (
            <>
              <div className="msg__empty">
                <span className="msg__ok" aria-hidden="true"><Icon name="check" size={22} /></span>
                <h2>You are all caught up</h2>
                <p>{plural(checked?.m ?? 0, 'message', 'messages')} checked</p>
              </div>
              <Section title="This check">
                {sessionAdded.n > 0 && <Row label="Added" hint={plural(sessionAdded.n, 'payment', 'payments')} value={money(sessionAdded.total)} />}
                <Row label="Not an expense" hint="Card bills, transfers, ATM, refunds" value={String(counts.notExpense)} onClick={counts.notExpense > 0 ? () => setFilter('notExpense') : undefined} />
                <Row label="Waiting for you" hint="Nothing to review" value="0" />
              </Section>
            </>
          ) : filter === 'all' ? [lookSection, recSection] : filter === 'look' ? lookSection : filter === 'recognised' ? recSection : [notSection, ignoredSection]}
          {!caughtUp && (filter === 'all' || filter === 'recognised') && recList.length > 0 && <p className="manage__help">Added payments leave this list. You can edit any entry later.</p>}
          {filter !== 'all' && filter !== 'notExpense' && items.every((i) => i.cls !== filter) && !caughtUp && <p className="budget__none">Nothing here.</p>}
          {filter === 'notExpense' && notList.length === 0 && ignored.length === 0 && <p className="budget__none">Nothing here.</p>}
          {filter === 'all' && lookList.length + recList.length === 0 && !caughtUp && checking && <p className="budget__none">Looking through your messages</p>}
          {(skippedText || (result?.alreadySeen ?? 0) > 0) && !checking && <p className="manage__help">Not listed: {[skippedText, (result?.alreadySeen ?? 0) > 0 ? 'handled before' : ''].filter(Boolean).join(' · ')}</p>}
          {dupes.length > 0 && !checking && (
            <div className="sect__body">
              <button type="button" className="link-btn spend__link" aria-expanded={showDupes} onClick={() => setShowDupes((v) => !v)}>
                {showDupes ? 'Hide' : 'Show'} {plural(dupes.length, 'that looks already added', 'that look already added')}
              </button>
              {showDupes && dupes.map((c) => row(c, { dupe: true }))}
            </div>
          )}
          {result && newInstruments(fresh).map((n) => (
            <div key={`${n.bank}${n.last4}${n.kind}`} className="budget__entry import__row">
              <span className="budget__main">
                <span className="row__label">{n.bank} ••{n.last4}</span>
                <span className="row__hint">{INSTRUMENT_KINDS.find((k) => k.id === n.kind)?.label ?? 'Account'} found in {plural(n.uses, 'message', 'messages')}, not in your cards yet</span>
              </span>
              <div className="import__acts"><button type="button" className="btn" onClick={() => addCard(n)}>Add to my cards</button></div>
            </div>
          ))}
        </div>
      )}
    </>
  )

  return (
    <div className="screen" role="dialog" aria-modal="true" aria-label="Add from messages">
      <ScreenHeader title="Add from messages" onBack={onBack} />
      <div className="screen__body">
        {body}

        {!result && !checking && (
        <section className="sect sect--settings" aria-label="Scan">
          <h2 className="sect__head">Find spending in bank messages</h2>
          <div className="sect__body import__intro">
            <p>Calc reads only messages from banks and payment apps, only when you tap Scan, only on this phone. Nothing is sent anywhere. The message text is not saved. You choose what to add.</p>
            <Segmented label="How far back" value={days} options={DAYS} onChange={setDays} />
            <button type="button" className="btn btn--primary" onClick={wantScan}>{busy ? 'Reading…' : smsSupported() ? 'Scan messages' : 'Scan messages (Android only)'}</button>
            {message && <p className="import__msg" role="status">{message}</p>}
          </div>
        </section>
        )}

        <section className="sect sect--settings" aria-label="Statement file">
          <h2 className="sect__head">Or pick a statement file</h2>
          <div className="sect__body import__intro">
            <p>Download a statement as CSV from your bank or card site, then pick it here. It is read on this phone and not kept. PDF is not supported yet.</p>
            <PickerSelect
              label="Statement is for"
              title="Statement is for"
              value={stmtFor}
              placeholder="Not sure"
              options={[{ value: '', label: 'Not sure' }, ...budget.instruments.filter((i) => i.deletedAt === null).map((i) => ({ value: i.id, label: instrumentLabel(i), hint: i.kind === 'credit' ? 'Credit card' : i.kind === 'debit' ? 'Debit card' : i.kind === 'bank' ? 'Bank account' : 'Wallet' }))]}
              onChange={setStmtFor}
            />
            <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" hidden onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = '' }} />
            <button type="button" className="btn" onClick={() => fileRef.current?.click()}>Pick statement file</button>
          </div>
        </section>

        <section className="sect sect--settings" aria-label="Reader log">
          <button type="button" className="navrow tap-row" onClick={() => setLogOpen(true)}>
            <span className="row__text">
              <span className="row__label">Reader log</span>
              <span className="row__hint">{logCount === 0 ? 'Messages Calc could not fully read will be listed here' : `${plural(logCount, 'message', 'messages')} Calc could not fully read, with every number and name swapped for a fake one`}</span>
            </span>
            <Icon name="chevron" size={18} className="navrow__chev" />
          </button>
        </section>
        {result && !checking && (
          <div className="sect__body import__share">
            <p className="manage__help">Real digits and names are swapped for look-alikes. Share this to help improve the reader. Only checking messages collects examples: messages caught in the background do not.</p>
            <button type="button" className="btn" disabled={result.maskedSamples.length === 0} onClick={() => void copyText(maskedSamplesText(result.maskedSamples)).then((ok) => toast(ok ? 'Masked examples copied' : 'Could not copy'))}>Copy masked examples</button>
            {result.maskedSamples.length === 0 && <p className="manage__help">Nothing to share: no merged, own-money or deposit messages in this check.</p>}
          </div>
        )}
      </div>
      {footer && <div className="msg__foot">{footer}</div>}

      {review && <ReviewPaymentsPage queue={review.queue} start={review.start} onClose={() => setReview(null)} />}
      {edit && (
        <ExpenseSheet
          prefill={draftOf(edit)}
          rememberAs={edit.kind === 'spend' && edit.merchant ? ruleTextFromMerchant(edit.merchant) ?? undefined : undefined}
          onSaved={() => { markSeen(seenIdsOf(edit)); drop(edit.id) }}
          onClose={() => setEdit(null)}
        />
      )}
      {incomeFor && (
        <ExpenseSheet
          prefill={{ amount: incomeFor.amount, date: incomeFor.date, note: incomeFor.merchant || 'Own money', income: true, instrumentId: incomeFor.instrumentId, categoryId: null, mode: null }}
          onSaved={() => { markSeen(seenIdsOf(incomeFor)); drop(incomeFor.id) }}
          onClose={() => setIncomeFor(null)}
        />
      )}
      {consent && (
        <Sheet
          title="Read bank messages?"
          onClose={() => setConsent(false)}
          footer={<button type="button" className="btn btn--primary" onClick={() => { try { localStorage.setItem(CONSENT_KEY, '1') } catch { /* asked again next time */ } setConsent(false); void scan() }}>Continue</button>}
        >
          <ul className="import__why">
            <li>Calc will ask Android for permission to read your text messages.</li>
            <li>It looks only at messages from banks and payment apps (sender names like HDFCBK), never at messages from people.</li>
            <li>It reads them once, when you tap Scan. It does not run in the background.</li>
            <li>Everything stays on this phone. Nothing is uploaded or shared. The message text is not saved.</li>
            <li>You decide what to add. You can take the permission back any time in Android Settings.</li>
          </ul>
        </Sheet>
      )}
      {rangeOpen && (
        <Sheet title="How far back" onClose={() => setRangeOpen(false)}>
          <div className="msg__ranges" role="group" aria-label="How far back">
            {RANGE_DAYS.map((d) => (
              <button key={d} type="button" className="msg__range tap-row" aria-pressed={Number(days) === d} onClick={() => { setRangeOpen(false); setDays(String(d)); void scan(false, String(d)) }}>
                <span>{rangeLabel(d)}</span>
                {Number(days) === d && <Icon name="check" size={18} className="check" />}
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {more && (
        <MoreSheet
          title={`More: ${notExpenseView(more).title}`}
          onNotSpend={() => skip(more, 'Left out. It will not show again.')}
          onIgnore={canIgnore({ last4: more.last4, bank: more.bank, sender: more.sender ?? null }) ? () => setIgnoring({ last4: more.last4, bank: more.bank, sender: more.sender ?? null, cardName: cardNameOf(more) }) : undefined}
          onClose={() => setMore(null)}
        />
      )}
      {ignoring && <IgnoreSheet target={ignoring} onClose={() => setIgnoring(null)} onDone={(rule) => setResult((r) => (r ? { ...r, found: r.found.filter((c) => !isIgnored([rule], c)), own: r.own.filter((c) => !isIgnored([rule], c)) } : r))} />}
      {logOpen && <LogSheet onClose={() => setLogOpen(false)} />}
    </div>
  )
}

function LogSheet({ onClose }: { onClose: () => void }) {
  const toast = useApp((s) => s.toast)
  const [log, setLog] = useState<ParseLogEntry[] | null>(null)
  useEffect(() => { void loadParseLog().then(setLog) }, [])
  const copy = async () => toast((await copyText(logAsText(log ?? []))) ? 'Log copied' : 'Could not copy')
  return (
    <Sheet
      title="Reader log"
      onClose={onClose}
      action={log && log.length > 0 ? <button type="button" className="link-btn" onClick={() => { void clearParseLog(); setLog([]) }}>Clear</button> : undefined}
      footer={<button type="button" className="btn btn--primary" onClick={() => void copy()}>Copy log</button>}
    >
      <p className="manage__help">Each line is a bank message the reader skipped or only partly understood. Before a line is kept, every number, date, UPI ID and name in it is swapped for a fake one of the same shape (a 5-digit amount stays a 5-digit amount), so the real values never reach the log, and the key for the swap stays on this phone. It stays on this phone and is not part of backups. Copy it to show whoever improves the reader.</p>
      {log === null ? null : log.length === 0 ? <p className="budget__none">Nothing logged yet. Scan messages first.</p> : (
        <ul className="import__log">
          {log.map((e, i) => (
            <li key={i}>
              <span className="row__label">{e.outcome === 'partial' ? 'Read, but something was missing' : e.outcome === 'unsure' ? 'Could not tell if money went out' : 'No amount found'}{e.count > 1 ? ` · seen ${e.count} times` : ''}</span>
              <span className="row__hint">{e.sender}: {e.template}</span>
              {e.got && <span className="row__hint">Understood: {[e.got.amount && `amount (${e.got.amount})`, e.got.merchant ? `name (${e.got.merchant})` : 'no name', e.got.last4 ? 'card digits' : 'no card digits'].filter(Boolean).join(', ')}</span>}
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}

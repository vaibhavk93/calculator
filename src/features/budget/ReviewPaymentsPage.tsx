import { useMemo, useRef, useState, type ReactNode } from 'react'
import { FormPage } from '../../components/FormPage'
import { Icon } from '../../components/Icon'
import { Row, Section } from '../../components/Section'
import { Toast } from '../../components/Toast'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { D } from '../../engine'
import { categoryFor } from '../../lib/importGroups'
import { isPerson } from '../../lib/inbox'
import { billDayWords, cardBill } from '../../lib/cardBill'
import { MONEY_KINDS, WHO_KINDS, billCards, moneyKindOf, reviewKindOf, summarise, type MoneyKind, type Outcome, type OutcomeKind, type WhoKind } from '../../lib/messageReview'
import { countsAsSpend, dayKey, instrumentLabel, modeLabel, categoryName, validateCategoryName } from '../../lib/budget'
import { payeeKey } from '../../lib/payeeKey'
import { plural } from '../../lib/format'
import { seenIdsOf, type Candidate } from '../../lib/smsParse'
import { senderRule, type IgnoreRule } from '../../lib/smsIgnore'
import { ChipChoice } from './addKit'
import { MarkPaidSheet } from './CardBillPage'
import { categoryPickOptions } from './formKit'
import { PickView } from './pick'
import { shortDate, useMoney } from './SpendSummary'

const UNDO_MS = 6000

/**
 * Review payments (Step 5.3, R1 boards F7-3, F7-3b, F7-3c, F7-3d, F7-5c): the payments that need a person, one at a time, with progress.
 * Nothing is added by itself: a payment needs Add, money in needs Add refund or Add income, and a card bill opens Mark paid on its card
 * (payCardBill, which also settles the bank message so it cannot be added twice). Skip changes nothing and the payment comes back next
 * time. Everything else is remembered as handled, with a 6 second Undo. "All reviewed" ends with what was done.
 */
export function ReviewPaymentsPage({ queue, start = 0, onClose }: { queue: Candidate[]; start?: number; onClose: () => void }) {
  const budget = useApp((s) => s.budget)
  const addFromMessages = useApp((s) => s.addFromMessages)
  const store = useAppStore()
  const markSeen = useApp((s) => s.markSmsSeen)
  const unmarkSeen = useApp((s) => s.unmarkSmsSeen)
  const markSelf = useApp((s) => s.markPayeeSelfQuiet)
  const addCategory = useApp((s) => s.addCategory)
  const toast = useApp((s) => s.toast)
  const addIgnore = useApp((s) => s.addIgnoreQuiet)
  const money = useMoney()
  const today = dayKey(new Date())

  const [items, setItems] = useState<Candidate[]>(queue)
  const [i, setI] = useState(Math.min(Math.max(0, start), Math.max(0, queue.length - 1)))
  const [outcomes, setOutcomes] = useState<Outcome[]>([])
  const [who, setWho] = useState<Record<string, WhoKind>>({})
  const [cat, setCat] = useState<Record<string, string | null>>({})
  const [kind, setKind] = useState<Record<string, MoneyKind>>({})
  const [refundOf, setRefundOf] = useState<Record<string, string | null>>({})
  const [card, setCard] = useState<Record<string, string>>({})
  const [details, setDetails] = useState(false)
  const [paying, setPaying] = useState(false)
  const [newCat, setNewCat] = useState(false)
  const [undo, setUndo] = useState<{ id: number; text: string; run: () => void } | null>(null)
  // After "Not an expense": offer to drop future messages from the same sender (board F7-3e). Nothing is ignored until a chip is chosen.
  const [offer, setOffer] = useState<{ id: string; rule: IgnoreRule; sender: boolean } | null>(null)
  // What puts back an ignore chosen from the offer (the rule and the waiting payments it cleared), by the payment it was offered on.
  // Kept apart from `offer`, which goes with the next answer, so the page Undo can still reach it after Skip.
  const unignore = useRef(new Map<string, () => void>())
  const stopIgnoring = (id: string) => { const run = unignore.current.get(id); unignore.current.delete(id); run?.() }

  const c = items[i]
  const done = c === undefined

  // Categories offered as chips: the most used first.
  const topCats = useMemo(() => {
    const used = new Map<string, number>()
    for (const e of budget.expenses) if (e.deletedAt === null && e.categoryId && countsAsSpend(e)) used.set(e.categoryId, (used.get(e.categoryId) ?? 0) + 1)
    return budget.categories.filter((k) => k.deletedAt === null && k.parentId === null).sort((a, b) => (used.get(b.id) ?? 0) - (used.get(a.id) ?? 0)).map((k) => k.id)
  }, [budget.expenses, budget.categories])
  const chipsFor = (first: (string | null)[], max: number): string[] => {
    const out: string[] = []
    for (const id of [...first, ...topCats]) if (id && !out.includes(id) && budget.categories.some((k) => k.id === id && k.deletedAt === null)) out.push(id)
    return out.slice(0, max)
  }

  const record = (o: Outcome) => setOutcomes((all) => [...all.filter((x) => x.id !== o.id), o])
  const next = () => { setI((n) => n + 1); setDetails(false); setOffer(null) }
  const finish = (cand: Candidate, kindOf: OutcomeKind, text: string | null, undoRun: () => void) => {
    record({ id: cand.id, kind: kindOf, amount: kindOf === 'added' ? cand.amount : undefined })
    const at = i
    if (text) setUndo({ id: Date.now(), text, run: () => { undoRun(); stopIgnoring(cand.id); setOffer(null); setOutcomes((all) => all.filter((x) => x.id !== cand.id)); setI(at); setDetails(false) } })
    next()
  }

  const skip = () => { if (c) { record({ id: c.id, kind: 'skipped' }); next() } }
  /** Handled with nothing added: remembered so it does not come back; Undo takes it off the handled list (and puts back what `extra` changed). */
  const leaveOut = (text: string, extra?: () => (() => void) | null) => {
    if (!c) return
    const ids = seenIdsOf(c)
    markSeen(ids)
    const putBack = extra?.() ?? null
    finish(c, 'notExpense', text, () => { unmarkSeen(ids); putBack?.() })
  }
  /** "Not an expense", then the chance to ignore the sender too. */
  const notAnExpense = () => {
    if (!c) return
    const rule = senderRule(c.sender)
    const fresh = rule !== null && !(store.getState().settings.smsIgnored ?? []).some((r) => r.key === rule.key)
    leaveOut('Marked as not an expense. It will not show again.')
    if (rule && fresh) setOffer({ id: c.id, rule, sender: false })
  }
  // One Undo only: the ignore is quiet (no snackbar), and "This payee only" or the page Undo puts back the rule and the waiting payments.
  const chooseIgnore = (sender: boolean) => {
    if (!offer || offer.sender === sender) return
    if (sender) {
      const restore = addIgnore(offer.rule)
      if (restore === null) return
      unignore.current.set(offer.id, restore)
    } else stopIgnoring(offer.id)
    setOffer({ ...offer, sender })
  }
  const addDraft = (draft: Parameters<typeof addFromMessages>[0][number]['draft'], text: string, learn: string | null = null) => {
    if (!c) return
    const r = addFromMessages([{ draft, seen: seenIdsOf(c), learn }])
    if (r.added === 0) return toast('Could not add this. Skip it for now.')
    finish(c, 'added', text, r.undo)
  }

  // ---- the three kinds
  const kindOfItem = c ? reviewKindOf(c) : 'payment'
  const name = c ? c.merchant || (kindOfItem === 'cardBill' ? `${c.bank ?? 'Card'} card bill` : 'Bank payment') : ''
  const inst = c?.instrumentId ? budget.instruments.find((x) => x.id === c.instrumentId) : undefined
  const how = c ? (inst ? instrumentLabel(inst) : c.bank && c.last4 ? `${c.bank} ••${c.last4}` : '') : ''
  const when = c ? [shortDate(c.date), c.time ? new Date(c.time).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : ''].filter(Boolean).join(', ') : ''
  const amount = c ? money(new D(c.amount)) : ''
  const person = c ? isPerson(c.mode, c.merchant, '') : false
  const pickCat = c ? categoryFor(c, person, budget.categories) : { categoryId: null, guess: false }
  const whoNow: WhoKind = c ? who[c.id] ?? (person ? 'person' : 'shop') : 'shop'
  const catNow: string | null = c ? (c.id in cat ? cat[c.id]! : pickCat.categoryId) : null
  const moneyNow: MoneyKind = c ? kind[c.id] ?? moneyKindOf(c) : 'other'
  const lastSame = c && kindOfItem === 'moneyIn' && c.merchant ? budget.expenses.find((e) => e.deletedAt === null && countsAsSpend(e) && e.categoryId && payeeKey(e.note) === payeeKey(c.merchant)) : undefined
  const refundNow: string | null = c ? (c.id in refundOf ? refundOf[c.id]! : lastSame?.categoryId ?? null) : null
  const cards = c && kindOfItem === 'cardBill' ? billCards(c, budget.instruments) : []
  const allCredit = budget.instruments.filter((x) => x.deletedAt === null && x.kind === 'credit')
  const cardChoices = cards.length > 0 ? cards : allCredit
  // The only saved credit card is assumed only when the message names no card: digits that match no saved card never pay another card.
  // Digits of your own saved bank account, debit card or wallet are the account it was paid from ("debited from A/c XX1234 towards
  // Credit Card XX4412" keeps 1234), so they name no card.
  const tail = c?.last4 ?? ''
  const payer = !!tail && budget.instruments.some((x) => x.deletedAt === null && x.kind !== 'credit' && (x.id === c?.instrumentId || (!!x.last4 && (x.last4 === tail || x.last4.endsWith(tail) || tail.endsWith(x.last4)))))
  const named = !!tail && cards.length === 0 && !payer
  const cardNow = c ? (cards.length === 1 ? cards[0]! : cardChoices.find((x) => x.id === card[c.id]) ?? (allCredit.length === 1 && !named ? allCredit[0]! : undefined)) : undefined
  const billNow = cardNow ? cardBill(budget, cardNow.id, today) : null

  const addPayment = () => {
    if (!c) return
    if (whoNow === 'own') {
      const key = payeeKey(c.merchant)
      return leaveOut('Marked as your own account', () => (key !== null ? markSelf(key, true) : null))
    }
    // A shop or a bill teaches Calc its category; a person never does.
    const learn = whoNow === 'shop' || whoNow === 'bill' ? c.merchant || null : null
    addDraft({ amount: c.amount, categoryId: catNow, mode: c.mode, instrumentId: c.instrumentId, date: c.date, note: c.merchant || (c.bank ? `${c.bank} payment` : 'Bank payment') }, `Added ${amount}`, learn)
  }
  const addMoneyIn = () => {
    if (!c) return
    if (moneyNow === 'refund') return addDraft({ amount: c.amount, categoryId: refundNow, mode: c.mode, instrumentId: c.instrumentId, date: c.date, note: c.merchant || 'Refund', refund: true }, `Added refund ${amount}`)
    if (moneyNow === 'income') return addDraft({ amount: c.amount, categoryId: null, mode: null, instrumentId: c.instrumentId, date: c.date, note: c.merchant || 'Income', income: true }, `Added income ${amount}`)
    leaveOut(moneyNow === 'own' ? 'Marked as an own transfer' : 'Left out. It will not show again.')
  }

  const progress = (
    <div className="rev__prog">
      <div className="rev__prow">
        <span className="rev__plbl">Needs a look</span>
        <span className="rev__pn">{done ? items.length : i + 1} of {items.length}</span>
      </div>
      <div className="rev__track" role="progressbar" aria-label="Review progress" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done ? items.length : i + 1}>
        <i style={{ transform: `scaleX(${items.length === 0 ? 1 : (done ? items.length : i + 1) / items.length})` }} />
      </div>
    </div>
  )
  const offerEl = offer && (
    <div className="rev__ignore" role="group" aria-label="Also ignore future messages">
      <p className="rev__ignore-lbl">Also ignore future messages from</p>
      <div className="rev__chips">
        <button type="button" className="chip" aria-pressed={offer.sender} onClick={() => chooseIgnore(true)}>{offer.rule.sender}</button>
        <button type="button" className="chip" aria-pressed={!offer.sender} onClick={() => chooseIgnore(false)}>This payee only</button>
      </div>
    </div>
  )
  // A bill paid here whose payment was undone since (its own Undo) is not paid: it counts as skipped, so it can be reviewed again.
  const counted = outcomes.map((o): Outcome => (o.kind === 'billPaid' && o.entryId && !budget.expenses.some((e) => e.id === o.entryId && e.deletedAt === null) ? { id: o.id, kind: 'skipped' } : o))
  const toastEl = undo && <Toast text={undo.text} id={undo.id} durationMs={UNDO_MS} action={{ label: 'Undo', run: undo.run }} onDone={() => setUndo(null)} />

  // ---- All reviewed (F7-3d)
  if (done) {
    const s = summarise(counted)
    const skipped = items.filter((x) => counted.find((o) => o.id === x.id)?.kind === 'skipped')
    return (
      <FormPage title="Review payments" onClose={onClose} footer={
        <>
          <button type="button" className="btn btn--primary" onClick={onClose}>Done</button>
          {skipped.length > 0 && (
            <button type="button" className="btn" onClick={() => { setOutcomes(counted.filter((o) => o.kind !== 'skipped')); setItems(skipped); setI(0); setUndo(null) }}>
              Review the {skipped.length} skipped
            </button>
          )}
        </>
      }>
        {toastEl}
        {offerEl}
        <div className="rev__done">
          <span className="msg__ok" aria-hidden="true"><Icon name="check" size={22} /></span>
          <h2>{s.total === 0 ? 'All reviewed' : `${s.total} reviewed`}</h2>
        </div>
        <Section>
          {s.added > 0 && <Row label="Added" value={`${s.added} · ${money(s.addedTotal)}`} />}
          {s.billPaid > 0 && <Row label="Bill paid" value={String(s.billPaid)} />}
          {s.notExpense > 0 && <Row label="Not an expense" value={String(s.notExpense)} />}
          {s.skipped > 0 && <Row label="Skipped" value={String(s.skipped)} />}
        </Section>
      </FormPage>
    )
  }

  const chosen = (kindOfItem === 'payment' ? [catNow] : [refundNow])
  const catChips = chipsFor(chosen, 6)
  const catOptions = catChips.map((id) => ({ value: id, label: categoryName(budget, id) }))
  const facts = [how, when].filter(Boolean).join(' · ')
  const sub = kindOfItem === 'payment' ? (c.mode ? modeLabel(c.mode) : 'Bank payment') : kindOfItem === 'moneyIn' ? `Money in${c.mode ? ` · ${modeLabel(c.mode)}` : ''}` : 'Card payment · not spending'
  const sign = kindOfItem === 'moneyIn' ? '+' : ''

  const footer = kindOfItem === 'payment' ? (
    <div className="rev__acts">
      <button type="button" className="btn" onClick={skip}>Skip</button>
      <button type="button" className="btn rev__not" onClick={notAnExpense}>Not an expense</button>
      <button type="button" className="btn btn--primary" onClick={addPayment}>{whoNow === 'own' ? 'Mark as my own' : 'Add'}</button>
    </div>
  ) : kindOfItem === 'moneyIn' ? (
    <div className="rev__acts">
      <button type="button" className="btn" onClick={skip}>Skip</button>
      <button type="button" className="btn rev__not" onClick={() => leaveOut('Marked as not money. It will not show again.')}>Not money</button>
      <button type="button" className="btn btn--primary" onClick={addMoneyIn}>{MONEY_KINDS.find((k) => k.id === moneyNow)!.action}</button>
    </div>
  ) : (
    <div className="rev__acts">
      <button type="button" className="btn" onClick={skip}>Skip</button>
      <button type="button" className="btn btn--primary" disabled={!cardNow || !billNow} onClick={() => setPaying(true)}>Mark bill paid</button>
    </div>
  )

  return (
    <>
      <FormPage title="Review payments" onClose={onClose} footer={footer}>
        {toastEl}
        {progress}
        {offerEl}
        <div className="rev__item" key={c.id}>
          <div className="rev__head">
            <span className="rev__txt">
              <b className="rev__name">{name}</b>
              <span className="rev__sub">{sub}</span>
            </span>
            <span className="rev__amt">{sign}{amount}</span>
          </div>
          {facts && <p className="rev__facts">{facts}</p>}

          {kindOfItem === 'payment' && (
            <>
              <Group label="Who is this?">
                <ChipChoice<WhoKind> label="Who is this?" value={whoNow} onChange={(v) => setWho((w) => ({ ...w, [c.id]: v }))} options={WHO_KINDS.map((k) => ({ value: k.id, label: k.label }))} />
              </Group>
              {whoNow !== 'own' && (
                <Group label="What was it for?">
                  <ChipChoice<string> label="What was it for?" value={catNow} onChange={(v) => setCat((m) => ({ ...m, [c.id]: v }))} options={catOptions}>
                    <button type="button" className="chip pill pill--add" onClick={() => setNewCat(true)}>+ New</button>
                  </ChipChoice>
                </Group>
              )}
            </>
          )}

          {kindOfItem === 'moneyIn' && (
            <>
              <Group label="What is this?">
                <ChipChoice<MoneyKind> label="What is this?" value={moneyNow} onChange={(v) => setKind((m) => ({ ...m, [c.id]: v }))} options={MONEY_KINDS.map((k) => ({ value: k.id, label: k.label }))} />
              </Group>
              {moneyNow === 'refund' && (
                <Group label="Refund of">
                  <ChipChoice<string> label="Refund of" value={refundNow} onChange={(v) => setRefundOf((m) => ({ ...m, [c.id]: v }))} options={catOptions} />
                </Group>
              )}
            </>
          )}

          {kindOfItem === 'cardBill' && (
            <Section>
              <Row label="Card" value={cardNow ? instrumentLabel(cardNow) : allCredit.length === 0 ? 'No credit card saved' : 'Pick the card'} />
              <Row label="Bill due" value={billNow?.dueOn ? billDayWords(billNow.dueOn) : 'Not set'} />
              <Row label="Counted as" value="Bill paid, not an expense" />
            </Section>
          )}
          {kindOfItem === 'cardBill' && named && allCredit.length > 0 && !cardNow && <p className="ffield__hint">No saved card ends in {c.last4}. Pick the card, or add it in Cards and accounts.</p>}
          {kindOfItem === 'cardBill' && !cardNow && cardChoices.length > 0 && (named || cardChoices.length > 1) && (
            <Group label="Which card?">
              <ChipChoice<string> label="Which card?" value={null} onChange={(v) => setCard((m) => ({ ...m, [c.id]: v }))} options={cardChoices.map((x) => ({ value: x.id, label: instrumentLabel(x) }))} />
            </Group>
          )}
          {kindOfItem === 'cardBill' && allCredit.length === 0 && <p className="ffield__hint">Add this card in Cards and accounts to mark its bill paid.</p>}

          <button type="button" className="rev__more tap-row" aria-expanded={details} onClick={() => setDetails((v) => !v)}>
            <span>Message details</span>
            <Icon name="chevron" size={18} className={details ? 'tap-row__chev tap-row__chev--open' : 'tap-row__chev'} />
          </button>
          {details && (
            <dl className="rev__dl">
              {c.sender && <><dt>Sender</dt><dd>{c.sender}</dd></>}
              {how && <><dt>Account</dt><dd>{how}</dd></>}
              <dt>Received</dt><dd>{when}</dd>
              {c.ownWhy && <><dt>Looks like</dt><dd>{c.ownWhy}</dd></>}
              {c.mergedFrom > 1 && <><dt>Merged</dt><dd>{plural(c.mergedFrom, 'message', 'messages')}</dd></>}
            </dl>
          )}
        </div>
      </FormPage>

      {paying && cardNow && billNow && (
        <MarkPaidSheet
          card={cardNow}
          bill={billNow}
          initial={{ amount: c.amount, date: c.date }}
          onClose={() => setPaying(false)}
          seen={seenIdsOf(c)}
          onPaid={(_amount, entryId) => { record({ id: c.id, kind: 'billPaid', entryId }); next() }}
        />
      )}
      {newCat && (
        <PickView
          title="Category"
          options={categoryPickOptions(budget)}
          value={catNow ?? ''}
          onBack={() => setNewCat(false)}
          onPick={(v) => { setCat((m) => ({ ...m, [c.id]: v === '' ? null : v })); setNewCat(false) }}
          onAddName={(n) => addCategory(n)}
          validateAdd={(n) => validateCategoryName(n, budget, null)}
          addLabel="Add category"
          startAdding
        />
      )}
    </>
  )
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="ffield">
      <span className="ffield__label">{label}</span>
      {children}
    </div>
  )
}

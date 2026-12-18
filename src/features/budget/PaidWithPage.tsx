import { useMemo, useRef, useState } from 'react'
import { FormPage } from '../../components/FormPage'
import { Icon } from '../../components/Icon'
import { ScreenHeader } from '../../components/ScreenHeader'
import { Row, Section } from '../../components/Section'
import { useApp } from '../../components/StoreProvider'
import { useBackHandler } from '../../components/useBackHandler'
import {
  UPI_DEFAULT_LABEL,
  cardOutstanding,
  dayKey,
  monthKey,
  monthLabel,
  summarise,
  ACCOUNT_TYPES,
  type InstrumentKind,
  type PayInstrument,
} from '../../lib/budget'
import { cardBill, cardBills } from '../../lib/cardBill'
import { cardTitle } from '../../lib/cardPage'
import { entriesWord, ordinalDay } from '../../lib/format'
import { billRow, paidWith, type PaidRow } from '../../lib/paidWith'
import { cardBillFor } from '../../lib/recurring'
import { firstRingAt } from '../../lib/reminders'
import { CardBillPage } from './CardBillPage'
import { CardPage } from './CardPage'
import { InstrumentForm } from './InstrumentForm'
import { ExpenseSheet } from './sheets'
import { shortDate, useMoney } from './SpendSummary'

type View =
  | null
  | { k: 'manage' }
  | { k: 'card'; id: string; from: 'page' | 'manage' | 'out' }
  | { k: 'bill'; id: string }
  | { k: 'edit'; id: string }
  | { k: 'add'; kind?: InstrumentKind; from: 'page' | 'manage' }

/** The four things the empty page offers, one tap each (F6-4; one path to the form, Q53). */
const ADD_CHIPS: { kind: InstrumentKind; label: string }[] = [
  { kind: 'credit', label: 'Credit card' },
  { kind: 'debit', label: 'Debit card' },
  { kind: 'wallet', label: 'Wallet' },
  { kind: 'bank', label: 'Bank account' },
]

/**
 * "Paid with" (boards F6-1, F6-1b, F6-4, way-ins F10-8-0a, F10-8-0b, F7-0b): what paid for the month by credit card, bank account and UPI,
 * wallet and cash, then "Card bills" (a row per credit card, opening its bill), then the way into Recurring. "Manage" lists the cards
 * and accounts themselves. Names: "Paid with" is the way, "Paid from" the account (Q3). Spending and bills come from lib/paidWith.ts.
 */
export function PaidWithPage({ month = monthKey(new Date()), onBack, onRecurring, initialCard = null }: { month?: string; onBack: () => void; onRecurring: () => void; /** Opens on this card's page; Back from it leaves the whole page (Net worth's card bill rows). */ initialCard?: string | null }) {
  useBackHandler(true, onBack)
  const budget = useApp((s) => s.budget)
  const reminders = useApp((s) => s.reminders)
  const reminderTime = useApp((s) => s.settings.reminderTime)
  const money = useMoney()
  const screenRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<View>(initialCard ? { k: 'card', id: initialCard, from: 'out' } : null)
  const [adding, setAdding] = useState(false)
  const today = dayKey(new Date())
  const live = budget.instruments.filter((i) => i.deletedAt === null)
  const data = useMemo(() => paidWith(budget, month, cardTitle, UPI_DEFAULT_LABEL), [budget, month])
  const bills = useMemo(() => cardBills(budget, today), [budget, today])
  const byId = new Map(live.map((i) => [i.id, i]))
  const isNow = month === monthKey(new Date())
  const close = () => setView(null)

  const meta = (r: PaidRow): string => {
    const i = r.instrument
    if (i?.kind === 'credit') {
      const b = cardBill(budget, i.id, today)
      if (b?.nextCloseOn && b.nextDueOn) return `Cycle closes ${shortDate(b.nextCloseOn)} · due ${shortDate(b.nextDueOn)}`
      if (b?.nextDueOn) return `Due ${shortDate(b.nextDueOn)}`
    }
    if (r.count === 0) return 'Nothing paid this month'
    return [i?.kind === 'debit' ? 'Debit card' : '', entriesWord(r.count)].filter(Boolean).join(' · ')
  }

  const rowBody = (r: PaidRow) => (
    <>
      <span className="pw__line">
        <span className="pw__name">{r.label}</span>
        <span className="pw__amt mn">{money(r.spent)}</span>
      </span>
      <span className="pw__bar" aria-hidden="true"><i style={{ width: `${r.pct}%` }} /></span>
      <span className="row__hint">{meta(r)}</span>
    </>
  )

  const empty = live.length === 0

  return (
    <>
      <div className="screen pw" role="dialog" aria-modal="true" aria-label="Paid with" ref={screenRef} tabIndex={-1}>
        <ScreenHeader
          title="Paid with"
          onBack={onBack}
          action={empty ? undefined : <button type="button" className="link-btn" onClick={() => setView({ k: 'manage' })}>Manage</button>}
        />
        <div className="screen__body">
          <div className="pw__head">
            <span className="row__hint">{isNow ? 'Paid this month' : `Paid in ${monthLabel(month)}`}</span>
            <span className="pw__big mn" data-testid="paid-total">{money(data.total)}</span>
          </div>

          {empty ? (
            <div className="pw__empty">
              <span className="pw__icon" aria-hidden="true"><Icon name="card" size={26} /></span>
              <h2 className="pw__h">No cards or accounts added</h2>
              <p className="pw__p">Add the cards and accounts you pay with, so each entry can say which one paid and this page can show it.</p>
              <div className="chips" role="group" aria-label="Add one">
                {ADD_CHIPS.map((c) => (
                  <button key={c.kind} type="button" className="chip pw__chip" onClick={() => setView({ k: 'add', kind: c.kind, from: 'page' })}>
                    <Icon name="plus" size={16} />
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
              {data.noInstrumentCount > 0 && (
                <div className="group pw__cash" aria-label="Cash">
                  <Row label="Cash" hint={`${entriesWord(data.noInstrumentCount)} so far`} value={<span className="mn">{money(data.noInstrumentSpent)}</span>} />
                </div>
              )}
            </div>
          ) : (
            <>
              {data.groups.map((g) => (
                <section key={g.id} aria-label={g.title}>
                  <h2 className="group__title pw__title">
                    <span>{g.title}</span>
                    <span className="group__count">{g.rows.length}</span>
                    <span className="pw__tot mn">{money(g.total)}</span>
                  </h2>
                  <div className="group">
                    {g.rows.map((r) =>
                      r.instrument ? (
                        <button key={r.id} type="button" className="pw__row" onClick={() => setView({ k: 'card', id: r.instrument!.id, from: 'page' })}>{rowBody(r)}</button>
                      ) : (
                        <div key={r.id} className="pw__row pw__row--plain">{rowBody(r)}</div>
                      ),
                    )}
                  </div>
                </section>
              ))}

              {bills.length > 0 && (
                <Section title="Card bills" count={bills.length}>
                  {bills.map((b) => {
                    const card = byId.get(b.instrumentId)
                    if (!card) return null
                    const item = cardBillFor(budget, card.id)
                    const rem = item && !item.paused ? reminders.find((x) => x.cardId === item.cardId && !x.done) : undefined
                    const w = billRow(b, today, rem ? dayKey(new Date(firstRingAt(rem, reminderTime))) : null, shortDate, money)
                    return (
                      <button key={b.instrumentId} type="button" className="navrow tap-row pw__bill" onClick={() => setView({ k: 'bill', id: card.id })}>
                        <span className="row__text">
                          <span className="row__label">{cardTitle(card)}</span>
                          <span className="row__hint">{w.hint}</span>
                        </span>
                        {w.amount && <span className="pw__amt mn">{money(w.amount)}</span>}
                        <Icon name="chevron" size={18} className="navrow__chev" />
                      </button>
                    )
                  })}
                </Section>
              )}
            </>
          )}

          {!empty && (
          <Section>
            <button type="button" className="navrow tap-row" onClick={onRecurring}>
              <span className="row__text">
                <span className="row__label">See all recurring bills</span>
                <span className="row__hint">Rent, EMIs and subscriptions</span>
              </span>
              <Icon name="chevron" size={18} className="navrow__chev" />
            </button>
          </Section>
          )}
          <div className="pw__gap" aria-hidden="true" />
        </div>
        {!empty && (
          <div className="budget__fabs lifts-with-snack">
            <button type="button" className="fab fab--pri" onClick={() => setAdding(true)}>
              <Icon name="plus" size={18} />
              <span>Add expense</span>
            </button>
          </div>
        )}
      </div>

      {(view?.k === 'manage' || (view?.k === 'card' && view.from === 'manage') || (view?.k === 'add' && view.from === 'manage')) && (
        <MethodsPage month={month} onBack={close} onCard={(id) => setView({ k: 'card', id, from: 'manage' })} onAdd={() => setView({ k: 'add', from: 'manage' })} />
      )}
      {adding && <ExpenseSheet onClose={() => setAdding(false)} />}
      {view?.k === 'card' && <CardPage id={view.id} onBack={() => (view.from === 'out' ? onBack() : setView(view.from === 'manage' ? { k: 'manage' } : null))} returnFocus={() => screenRef.current} />}
      {view?.k === 'bill' && <CardBillPage id={view.id} onBack={close} onEdit={() => setView({ k: 'edit', id: view.id })} returnFocus={() => screenRef.current} />}
      {view?.k === 'edit' && <InstrumentForm id={view.id} onClose={() => setView({ k: 'bill', id: view.id })} returnFocus={() => screenRef.current} />}
      {view?.k === 'add' && (
        <InstrumentForm
          id={null}
          initialKind={view.kind}
          onClose={() => setView(view.from === 'manage' ? { k: 'manage' } : null)}
          returnFocus={() => screenRef.current}
        />
      )}
    </>
  )
}

/**
 * "Cards and accounts" (board F6-2): every card, account and wallet by kind, with what each owes or how much it was used, and one
 * button to add another. UPI is not its own list (it shows under the account, Q50). A closed card waits for decision D4.
 */
function MethodsPage({ month, onBack, onCard, onAdd }: { month: string; onBack: () => void; onCard: (id: string) => void; onAdd: () => void }) {
  const budget = useApp((s) => s.budget)
  const money = useMoney()
  const used = useMemo(() => new Map(summarise(budget, month).byInstrument.map((r) => [r.instrument.id, r.count])), [budget, month])
  const live = budget.instruments.filter((i) => i.deletedAt === null)
  const hint = (i: PayInstrument): string => {
    const n = used.get(i.id) ?? 0
    const uses = `${entriesWord(n)} this month`
    if (i.kind === 'credit') {
      const days = [i.statementDay ? `Bills ${ordinalDay(i.statementDay)}` : '', i.dueDay ? `due ${ordinalDay(i.dueDay)}` : ''].filter(Boolean).join(' · ')
      return days || 'Add the statement and due day'
    }
    const type = i.kind === 'bank' ? ACCOUNT_TYPES.find((a) => a.id === i.accountType)?.label : ''
    return [type, uses].filter(Boolean).join(' · ')
  }
  const owedWords = (i: PayInstrument) => {
    const owed = cardOutstanding(budget, i.id)
    return owed.gt(0) ? <><span className="mn">{money(owed)}</span> owed</> : owed.lt(0) ? <>Paid <span className="mn">{money(owed.abs())}</span> ahead</> : <>Nothing owed</>
  }
  const groups: { id: string; title: string; kind: InstrumentKind }[] = [
    { id: 'bank', title: 'Bank accounts', kind: 'bank' },
    { id: 'credit', title: 'Credit cards', kind: 'credit' },
    { id: 'debit', title: 'Debit cards', kind: 'debit' },
    { id: 'wallet', title: 'Wallets', kind: 'wallet' },
  ]
  return (
    <FormPage title="Cards and accounts" onClose={onBack} footer={<button type="button" className="btn btn--primary" onClick={onAdd}>Add a card or account</button>}>
        {groups.map((g) => {
          const rows = live.filter((i) => i.kind === g.kind)
          if (rows.length === 0) return null
          return (
            <Section key={g.id} title={g.title} count={rows.length}>
              {rows.map((i) => (
                <Row key={i.id} label={cardTitle(i)} hint={hint(i)} value={i.kind === 'credit' ? owedWords(i) : <Icon name="chevron" size={18} />} onClick={() => onCard(i.id)} />
              ))}
            </Section>
          )
        })}
        <Section title="Cash" count={1}>
          <Row label="Cash" hint="Always there, cannot be removed" />
        </Section>
      </FormPage>
  )
}

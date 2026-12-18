import { useState } from 'react'
import { FormField, RequiredNote } from '../../components/FormField'
import { FormPage } from '../../components/FormPage'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { tintStyle } from '../../components/tint'
import type { Dec } from '../../engine'
import { CARD_BILL_LEAD_DAYS, billDayWords } from '../../lib/cardBill'
import { bankFor, banksFor, cardFor, cardsForBank, fillFromCard, type CatalogKind } from '../../lib/cardCatalog'
import { cardBillFor } from '../../lib/recurring'
import { formatCell } from '../../lib/toolFormat'
import {
  ACCOUNT_TYPES,
  INSTRUMENT_KINDS,
  MAX_REWARD_NOTE,
  NETWORKS,
  cardCostIn,
  cardOutstanding,
  utilisationWords,
  dropInapplicable,
  validateInstrumentDraft,
  type AccountType,
  type InstrumentErrors,
  type InstrumentKind,
  type NetworkId,
} from '../../lib/budget'
import { MoneyInput, focusField } from './formKit'
import { DeleteCardSheet } from './DeleteCardSheet'
import { PickTrigger, PickView } from './pick'

const OTHER = '__other__'
/** Edit only (the Add page stays short). */
const MORE_FIELDS: (keyof InstrumentErrors)[] = ['variant', 'holder', 'annualFee', 'accountType', 'upiHandle', 'rewardNote']
const ORDER: (keyof InstrumentErrors)[] = ['kind', 'name', 'bank', 'last4', 'creditLimit', 'dueDay', 'statementDay', 'openingOwed', ...MORE_FIELDS]
/** The reminder lead chips (Q58: one set of choices, four of them). null means no reminder. */
const LEADS = [{ days: 0, label: 'On the day' }, { days: 1, label: '1 day' }, { days: 3, label: '3 days' }, { days: 5, label: '5 days' }] as const

const kindName = (k: InstrumentKind) => INSTRUMENT_KINDS.find((x) => x.id === k)!.label

/**
 * Add a card, account or wallet, or change one (F6-3 to F6-3i, F10-8). A credit card asks, in the order drawn: bank, card (only when the
 * bank has a checked list), name, network, last four, limit, due day, statement day, "Owed on this card now" and the bill reminder lead.
 * Holder, fee, UPI and notes sit under "More details" on Edit only. Calc stores only the last four digits, never a full number. It is a full page (FormPage), used from the
 * Manage screen and, swapped in for the expense form, from Add expense (`onSaved` gets the new id).
 */
export function InstrumentForm({ id, initialKind, initialNetwork, onClose, onSaved, returnFocus }: {
  id: string | null
  initialKind?: InstrumentKind
  initialNetwork?: NetworkId
  onClose: () => void
  onSaved?: (id: string) => void
  /** Where focus lands when the opener is gone (a deleted card's row). */
  returnFocus?: () => HTMLElement | null
}) {
  const budget = useApp((s) => s.budget)
  // Same formatting as useMoney in SpendSummary; not imported from there because SpendSummary imports the sheets that import this form.
  const system = useApp((s) => s.settings.numberSystem)
  const decimals = useApp((s) => s.settings.decimals)
  const money = (v: Dec) => formatCell(v, 'money', { system, decimals })
  const reminders = useApp((s) => s.reminders)
  const store = useAppStore()
  const { addInstrument, updateInstrument } = store.getState()
  const cur = id === null ? undefined : budget.instruments.find((i) => i.id === id && i.deletedAt === null)
  const bill = cur ? cardBillFor(budget, cur.id) : undefined
  const [start] = useState(() => ({
    kind: (cur?.kind ?? initialKind ?? null) as InstrumentKind | null,
    name: cur?.name ?? '',
    bank: cur?.bank ?? '',
    network: cur?.network ?? initialNetwork ?? (null as NetworkId | null),
    last4: cur?.last4 ?? '',
    variant: cur?.variant ?? '',
    holder: cur?.holder ?? '',
    openingOwed: cur?.openingOwed ?? '',
    statementDay: cur?.statementDay == null ? '' : String(cur.statementDay),
    dueDay: cur?.dueDay == null ? '' : String(cur.dueDay),
    creditLimit: cur?.creditLimit ?? '',
    annualFee: cur?.annualFee ?? '',
    upiHandle: cur?.upiHandle ?? '',
    accountType: (cur?.accountType ?? null) as AccountType | null,
    rewardNote: cur?.rewardNote ?? '',
    /** Days before the due date the bill reminder rings (0 = on the day); null = no reminder. Credit cards only. Adding starts at 3. */
    lead: (cur ? (bill && !bill.paused ? (reminders.find((r) => r.cardId === bill.cardId)?.leadDays ?? CARD_BILL_LEAD_DAYS) : null) : CARD_BILL_LEAD_DAYS) as number | null,
  }))
  const [f, setF] = useState(start)
  const set = <K extends keyof typeof start>(k: K, v: (typeof start)[K]) => setF((x) => ({ ...x, [k]: v }))
  const [bankOther, setBankOther] = useState(() => start.bank !== '' && bankFor(start.bank) === null)
  /** Card picked from the bank's checked list: 'other' = "My card isn't listed", a card id = a listed card, null = not chosen yet. */
  const [cardChoice, setCardChoice] = useState<string | null>(() => (start.variant && cardFor(start.bank, start.variant) ? cardFor(start.bank, start.variant)!.id : null))
  const [view, setView] = useState<'form' | 'bank' | 'card'>('form')
  const [moreOpen, setMoreOpen] = useState(false)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [submitted, setSubmitted] = useState(false)
  const [storeError, setStoreError] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)

  const dirty = (Object.keys(start) as (keyof typeof start)[]).some((k) => f[k] !== start[k])
  const { kind } = f
  const isCard = kind === 'credit' || kind === 'debit'
  const draft = dropInapplicable({ ...f, network: isCard ? f.network : null })
  const errors = validateInstrumentDraft(draft, budget, cur?.id)
  const shown = (k: keyof InstrumentErrors) => (submitted || touched[k] ? errors[k] : undefined)
  const touch = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }))
  const aria = (k: keyof InstrumentErrors, hint = false) => ({ 'aria-invalid': shown(k) ? (true as const) : undefined, 'aria-describedby': shown(k) || hint ? `inst-${k}-msg` : undefined })

  const catalogKind: CatalogKind | null = kind === 'credit' || kind === 'debit' || kind === 'bank' ? kind : null
  const bankEntry = bankOther ? null : bankFor(f.bank)
  const listed = isCard && bankEntry ? cardsForBank(bankEntry.id) : []
  /** The reminder needs a due day: the chips appear once a valid one is typed. */
  const dueOk = f.dueDay.trim() !== '' && !errors.dueDay
  const lead = kind === 'credit' && dueOk ? f.lead : null
  /** On Edit, a changed "owed" amount is dated today, so every entry up to today is inside it (updateInstrument): say so before saving. */
  const owedRedated = cur !== undefined && f.openingOwed.trim() !== '' && f.openingOwed.trim() !== start.openingOwed

  const save = () => {
    setSubmitted(true)
    const first = ORDER.find((k) => errors[k])
    if (first) {
      if (MORE_FIELDS.includes(first)) {
        setMoreOpen(true)
        return void setTimeout(() => focusField(`inst-${first}`), 0)
      }
      return focusField(`inst-${first}`)
    }
    const clean = { ...draft, kind: kind!, openingOwed: kind === 'credit' ? f.openingOwed.trim() || null : null, statementDay: f.statementDay.trim() || null, dueDay: f.dueDay.trim() || null, creditLimit: draft.creditLimit || null, annualFee: f.annualFee.trim() || null }
    if (cur) {
      if (updateInstrument(cur.id, clean)) {
        if (kind === 'credit') {
          const existing = cardBillFor(store.getState().budget, cur.id)
          // A reminder paused from Recurring shows as off here; picking a lead resumes it with that lead.
          if ((!existing || existing.paused) && lead !== null) store.getState().setCardBillReminder(cur.id, true, lead)
          else if (existing && lead === null && f.lead !== start.lead) store.getState().setCardBillReminder(cur.id, false)
          else if (existing && lead !== null && lead !== start.lead) store.getState().setCardBillLead(cur.id, lead)
        }
        return onClose()
      }
    } else {
      const newId = addInstrument(clean)
      if (newId !== null) {
        if (lead !== null) store.getState().setCardBillReminder(newId, true, lead)
        onSaved?.(newId)
        return onClose()
      }
    }
    setStoreError(store.getState().notice?.text ?? 'Could not save this')
  }

  if (view === 'bank') {
    const bankOptions = [...(catalogKind ? banksFor(catalogKind) : []).map((b) => ({ value: b.name, label: b.name })), { value: OTHER, label: "My bank isn't listed" }]
    return (
      <PickView
        title="Choose a bank"
        value={bankOther ? OTHER : bankEntry?.name ?? ''}
        options={bankOptions}
        onBack={() => setView('form')}
        onPick={(v) => {
          const other = v === OTHER
          if (other !== bankOther || v !== f.bank) setCardChoice(null)
          setBankOther(other)
          set('bank', other ? (bankOther ? f.bank : '') : v)
          setView('form')
        }}
      />
    )
  }
  if (view === 'card' && bankEntry) {
    return (
      <PickView
        title={`Choose your ${bankEntry.short} card`}
        value={cardChoice ?? ''}
        options={[...listed.map((c) => ({ value: c.id, label: c.name })), { value: OTHER, label: "My card isn't listed" }]}
        onBack={() => setView('form')}
        onPick={(v) => {
          const card = listed.find((c) => c.id === v)
          setCardChoice(v)
          if (card) {
            const fill = fillFromCard(bankEntry, card)
            setF((x) => ({ ...x, name: fill.name, variant: fill.variant, network: fill.network ?? x.network }))
          } else set('variant', '')
          setView('form')
        }}
      />
    )
  }

  const bankLabel = bankOther ? (f.bank.trim() || "My bank isn't listed") : f.bank || undefined
  const cardLabel = cardChoice === OTHER ? "My card isn't listed" : listed.find((c) => c.id === cardChoice)?.name
  const last4Label = kind === 'bank' ? 'Last 4 digits of the account number (optional)' : 'Last 4 digits (optional)'
  const title = cur ? 'Edit card or account' : kind ? `Add ${kindName(kind).toLowerCase()}` : 'Add a card or account'

  return (
    <FormPage
      title={title}
      onClose={onClose}
      dirty={dirty}
      discardQuestion="Discard your changes?"
      returnFocus={returnFocus}
      footer={<button type="button" className="btn btn--primary" onClick={save}>{cur ? 'Save' : 'Add'}</button>}
    >
      <div className="save">
        <RequiredNote />
        {storeError && <p className="ffield__error" role="alert">{storeError}</p>}
        <div className="save__card" style={tintStyle(7)}>
          <div className="ffield" data-invalid={shown('kind') ? '' : undefined}>
            <span className="ffield__label" id="inst-kind-label">
              {cur ? 'Type' : 'What are you adding?'}<span className="req" aria-hidden="true"> *</span><span className="sr-only"> (required)</span>
            </span>
            <div className="chips" role="group" aria-labelledby="inst-kind-label" id="inst-kind" tabIndex={-1}>
              {INSTRUMENT_KINDS.map((k) => (
                <button key={k.id} type="button" className="chip" aria-pressed={kind === k.id} onClick={() => set('kind', k.id)}>{k.label}</button>
              ))}
            </div>
            {shown('kind') && <p className="ffield__error" id="inst-kind-msg" role="alert">{shown('kind')}</p>}
          </div>
          {kind !== 'wallet' && (
            <FormField label="Bank" htmlFor="inst-bank" error={bankOther ? undefined : shown('bank')}>
              <PickTrigger id="inst-bank" label="Bank" valueLabel={bankLabel} placeholder="Choose your bank" onOpen={() => setView('bank')} />
            </FormField>
          )}
          {kind !== 'wallet' && bankOther && (
            <FormField label="Bank name" htmlFor="inst-bank-other" error={shown('bank')}>
              <input id="inst-bank-other" className="field" value={f.bank} maxLength={40} autoComplete="off" spellCheck={false} onChange={(e) => set('bank', e.target.value)} onBlur={touch('bank')} {...aria('bank')} aria-describedby={shown('bank') ? 'inst-bank-other-msg' : undefined} />
            </FormField>
          )}
          {listed.length > 0 && (
            <FormField label="Card" htmlFor="inst-card">
              <PickTrigger id="inst-card" label="Card" valueLabel={cardLabel} placeholder="Choose your card" onOpen={() => setView('card')} />
            </FormField>
          )}
          <FormField label={listed.length > 0 && cardChoice !== null && cardChoice !== OTHER ? 'Name it' : listed.length > 0 && cardChoice === OTHER ? 'Name of the card' : 'Name'} htmlFor="inst-name" required error={shown('name')}>
            <input id="inst-name" className="field" value={f.name} maxLength={40} placeholder="e.g. Tata Neo" autoComplete="off" spellCheck={false} aria-required="true" onChange={(e) => set('name', e.target.value)} onBlur={touch('name')} {...aria('name')} />
          </FormField>
          {isCard && (
            <div className="ffield">
              <span className="ffield__label" id="inst-network-label">Network (optional)</span>
              <div className="chips" role="group" aria-labelledby="inst-network-label">
                {NETWORKS.map((n) => (
                  <button key={n.id} type="button" className="chip" aria-pressed={f.network === n.id} onClick={() => set('network', f.network === n.id ? null : n.id)}>{n.label}</button>
                ))}
              </div>
            </div>
          )}
          <FormField label={last4Label} htmlFor="inst-last4" error={shown('last4')} hint="Calc keeps only the last four, never a full number">
            <input id="inst-last4" className="field field--mono" inputMode="numeric" value={f.last4} autoComplete="off" onChange={(e) => set('last4', e.target.value.replace(/\D/g, '').slice(0, 16))} onBlur={touch('last4')} {...aria('last4', true)} />
          </FormField>

          {kind === 'credit' && (
            <>
              <FormField label="Credit limit in rupees (optional)" htmlFor="inst-creditLimit" error={shown('creditLimit')}>
                <MoneyInput id="inst-creditLimit" value={f.creditLimit} onChange={(v) => set('creditLimit', v)} invalid={!!shown('creditLimit')} describedBy={shown('creditLimit') ? 'inst-creditLimit-msg' : undefined} onBlur={touch('creditLimit')} />
              </FormField>
              <FormField label="Payment due day (optional)" htmlFor="inst-dueDay" error={shown('dueDay')}>
                <input id="inst-dueDay" className="field field--mono" inputMode="numeric" placeholder="1 to 31" value={f.dueDay} autoComplete="off" onChange={(e) => set('dueDay', e.target.value.replace(/\D/g, '').slice(0, 2))} onBlur={touch('dueDay')} {...aria('dueDay')} />
              </FormField>
              <FormField label="Statement day (optional)" htmlFor="inst-statementDay" error={shown('statementDay')} hint={f.statementDay.trim() === '' ? 'Add the statement day to see each bill' : undefined}>
                <input id="inst-statementDay" className="field field--mono" inputMode="numeric" placeholder="1 to 31" value={f.statementDay} autoComplete="off" onChange={(e) => set('statementDay', e.target.value.replace(/\D/g, '').slice(0, 2))} onBlur={touch('statementDay')} {...aria('statementDay', f.statementDay.trim() === '')} />
              </FormField>
              <FormField
                label={cur?.openingOwedOn && start.openingOwed ? `Owed when added, ${billDayWords(cur.openingOwedOn)} (optional)` : 'Owed on this card now (optional)'}
                htmlFor="inst-openingOwed"
                error={shown('openingOwed')}
                hint={owedRedated ? 'Saved as owed today: entries up to today will be inside it' : undefined}
              >
                <MoneyInput id="inst-openingOwed" value={f.openingOwed} onChange={(v) => set('openingOwed', v)} invalid={!!shown('openingOwed')} describedBy={shown('openingOwed') || owedRedated ? 'inst-openingOwed-msg' : undefined} onBlur={touch('openingOwed')} />
              </FormField>
              {dueOk && (
                <div className="ffield">
                  <span className="ffield__label" id="inst-lead-label">Remind me before the due date</span>
                  <div className="chips" role="group" aria-labelledby="inst-lead-label" id="inst-lead">
                    {LEADS.map((l) => (
                      <button key={l.days} type="button" className="chip" aria-pressed={f.lead === l.days} onClick={() => set('lead', f.lead === l.days ? null : l.days)}>{l.label}</button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {cur && kind !== null && (
            <details className="more" open={moreOpen} onToggle={(e) => setMoreOpen(e.currentTarget.open)}>
              <summary>More details</summary>
              <div className="more__body">
                {isCard && (
                  <>
                    <FormField label="Variant or card name (optional)" htmlFor="inst-variant" error={shown('variant')}>
                      <input id="inst-variant" className="field" value={f.variant} maxLength={40} autoComplete="off" onChange={(e) => set('variant', e.target.value)} onBlur={touch('variant')} {...aria('variant')} />
                    </FormField>
                    <FormField label="Name on card (optional)" htmlFor="inst-holder" error={shown('holder')}>
                      <input id="inst-holder" className="field" value={f.holder} maxLength={40} autoComplete="off" onChange={(e) => set('holder', e.target.value)} onBlur={touch('holder')} {...aria('holder')} />
                    </FormField>
                    <FormField label="Annual fee in rupees (optional)" htmlFor="inst-annualFee" error={shown('annualFee')}>
                      <MoneyInput id="inst-annualFee" value={f.annualFee} onChange={(v) => set('annualFee', v)} invalid={!!shown('annualFee')} describedBy={shown('annualFee') ? 'inst-annualFee-msg' : undefined} onBlur={touch('annualFee')} />
                    </FormField>
                  </>
                )}
                {kind === 'bank' && (
                  <div className="ffield">
                    <span className="ffield__label" id="inst-accountType-label">Account type (optional)</span>
                    <div className="chips" role="group" aria-labelledby="inst-accountType-label" id="inst-accountType" tabIndex={-1}>
                      {ACCOUNT_TYPES.map((a) => (
                        <button key={a.id} type="button" className="chip" aria-pressed={f.accountType === a.id} onClick={() => set('accountType', f.accountType === a.id ? null : a.id)}>{a.label}</button>
                      ))}
                    </div>
                  </div>
                )}
                {(kind === 'bank' || kind === 'wallet') && (
                  <FormField label="UPI ID (optional)" htmlFor="inst-upiHandle" error={shown('upiHandle')} hint="Looks like name@bank">
                    <input id="inst-upiHandle" className="field" value={f.upiHandle} maxLength={40} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(e) => set('upiHandle', e.target.value)} onBlur={touch('upiHandle')} {...aria('upiHandle', true)} />
                  </FormField>
                )}
                {isCard && (
                  <FormField label="Reward notes (optional)" htmlFor="inst-rewardNote" error={shown('rewardNote')}>
                    <textarea id="inst-rewardNote" className="field" rows={2} value={f.rewardNote} maxLength={MAX_REWARD_NOTE} onChange={(e) => set('rewardNote', e.target.value)} onBlur={touch('rewardNote')} {...aria('rewardNote')} />
                  </FormField>
                )}
              </div>
            </details>
          )}
        </div>

        {cur?.kind === 'credit' && (
          <div className="save__card" style={tintStyle(7)} aria-label="This card so far">
            <p className="ffield__hint">
              {[utilisationWords(cardOutstanding(budget, cur.id), cur.creditLimit, money), cardCostIn(budget, cur, new Date().getFullYear(), money).words].filter(Boolean).join(' ')}
            </p>
          </div>
        )}

        {cur && (
          <button type="button" className="link-btn link-btn--danger expense__delete" onClick={() => setAsking(true)}>Delete card or account</button>
        )}
        {cur && asking && <DeleteCardSheet card={cur} onClose={() => setAsking(false)} onDeleted={onClose} />}
      </div>
    </FormPage>
  )
}

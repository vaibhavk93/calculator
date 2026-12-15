import { useEffect, useRef, useState } from 'react'
import { FormField } from '../../components/FormField'
import { FormPage } from '../../components/FormPage'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { validateAmount } from '../../lib/budget'
import { billForCard, lastPaidAmount } from '../../lib/recurring'
import { MoneyInput } from '../budget/formKit'

/**
 * Gap 6 (review 2026-12-15): Mark paid on a bill whose amount varies always asks what was paid, so an estimate is never saved as
 * an entry. A full page with one boxed field, prefilled with the last amount actually paid (empty when nothing is known). Due's
 * Mark paid, a notification's "Mark paid" and a tick in To-do all open it. Saving calls markPaid with the amount.
 */
export function PaidAmountPage({ reminderId, onClose }: { reminderId: string; onClose: () => void }) {
  const store = useAppStore()
  const markPaid = useApp((s) => s.markPaid)
  const [start] = useState(() => {
    const s = store.getState()
    const r = s.reminders.find((x) => x.id === reminderId)
    const bill = r ? billForCard(s.budget, r.cardId) : undefined
    const title = r ? (s.cards.find((c) => c.id === r.cardId)?.title ?? '') : ''
    return { title, amount: r && bill ? (lastPaidAmount(s.budget, bill, r.history) ?? '') : '' }
  })
  const [amount, setAmount] = useState(start.amount)
  const [error, setError] = useState<string | null>(null)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => ref.current?.focus(), [])
  const save = () => {
    const bad = validateAmount(amount)
    if (bad) {
      setError(bad)
      return ref.current?.focus()
    }
    if (markPaid(reminderId, amount)) return onClose()
    setError(store.getState().notice?.text ?? 'Could not mark this paid. Try again')
  }
  return (
    <FormPage
      title={start.title ? `Paid: ${start.title}` : 'Mark paid'}
      onClose={onClose}
      dirty={amount !== start.amount}
      discardQuestion="Discard this amount?"
      onSubmit={save}
      footer={<button type="submit" className="btn btn--primary">Mark paid</button>}
    >
      <FormField label="Amount paid" htmlFor="paid-amount" required error={error}>
        <MoneyInput
          id="paid-amount"
          inputRef={ref}
          value={amount}
          onChange={(v) => { setAmount(v); setError(null) }}
          invalid={!!error}
          describedBy={error ? 'paid-amount-msg' : undefined}
        />
      </FormField>
    </FormPage>
  )
}

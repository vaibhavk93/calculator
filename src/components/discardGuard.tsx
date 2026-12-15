import { useEffect, useRef, useState, type ReactNode } from 'react'
import { pushLeaveGuard } from '../lib/leaveGuard'
import { useBackHandler } from './useBackHandler'

/**
 * A form that asks before it throws away typed values (docs/FORMS-AND-SHEETS.md, "Dismiss and dirty forms"). Back, X, the
 * scrim, Escape and Android back all go through `requestClose`: a clean form closes at once, a dirty one asks first, and
 * back from the question means "Keep editing". Registers its own Android back handler, and a leave guard so a tab tap on a
 * dirty form asks too (Discard then finishes the tab change). While `busy` (a save under way) closing does nothing.
 */
export function useDiscardGuard(dirty: boolean, onClose: () => void, busy = false) {
  const [asking, setAsking] = useState(false)
  // The tab change a tab tap asked for, finished by Discard and dropped by Keep editing.
  const pending = useRef<(() => void) | null>(null)
  const latest = useRef({ dirty, busy })
  latest.current = { dirty, busy }
  const keep = () => {
    pending.current = null
    setAsking(false)
  }
  const requestClose = () => {
    if (busy) return
    if (asking) keep()
    else if (dirty) setAsking(true)
    else onClose()
  }
  useBackHandler(true, requestClose)
  useEffect(
    () =>
      pushLeaveGuard((proceed) => {
        // Mid-save, nothing may close the form: hold the tap and drop it.
        if (latest.current.busy) return true
        if (!latest.current.dirty) return false
        pending.current = proceed
        setAsking(true)
        return true
      }),
    [],
  )
  const discard = () => {
    const next = pending.current
    pending.current = null
    onClose()
    next?.()
  }
  return { asking, requestClose, keep, discard }
}

export type DiscardGuard = ReturnType<typeof useDiscardGuard>

const FOCUSABLE = 'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'

/**
 * The footer: the one main action, or (after a close on a dirty form) the question "Discard ...?" with its two answers.
 * Keep editing (the button, or Back again) puts focus back where it was before the question (the field being typed in),
 * or on the restored main action, never on <body> (B-26).
 */
export function GuardedFooter({ guard, question, children }: { guard: DiscardGuard; question: string; children: ReactNode }) {
  const keepRef = useRef<HTMLButtonElement>(null)
  const returnTo = useRef<{ el: HTMLElement | null; container: HTMLElement | null } | null>(null)
  useEffect(() => {
    if (guard.asking) {
      // Before Keep editing takes focus: what had it, and the footer the main action comes back into.
      const active = document.activeElement as HTMLElement | null
      const el = active && active !== document.body && active !== keepRef.current ? active : null
      returnTo.current = { el, container: keepRef.current?.closest('.expense__discard')?.parentElement ?? null }
      keepRef.current?.focus()
      return
    }
    const back = returnTo.current
    returnTo.current = null
    if (!back) return
    const target = back.el?.isConnected ? back.el : back.container?.querySelector<HTMLElement>(FOCUSABLE)
    target?.focus({ preventScroll: true })
  }, [guard.asking])
  if (!guard.asking) return <>{children}</>
  return (
    <div className="expense__discard" role="group" aria-label={question}>
      <p className="expense__ask">{question}</p>
      <button ref={keepRef} type="button" className="btn btn--primary" onClick={guard.keep}>Keep editing</button>
      <button type="button" className="btn btn--danger" onClick={guard.discard}>Discard</button>
    </div>
  )
}

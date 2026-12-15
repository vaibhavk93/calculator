import { useEffect, useRef, useState } from 'react'
import { Collapse, prefersReducedMotion } from './Collapse'
import { SlimRow } from './Section'

export const TOAST_MS = 3000

/**
 * A notice inside a screen (not the bottom Undo bar): 3 seconds with a progress bar on its lower border, then it collapses
 * and everything below slides up. Pressing its action runs it and the notice goes; the clock is cleared only by a real click, so a scroll or a dragged-away press never leaves it stuck.
 * Reduced motion: no bar movement and no collapse, it just goes after 3 seconds.
 */
export function Toast({ text, id, action, onDone, durationMs = TOAST_MS }: {
  text: string
  /** Change it to replace this notice with a new one: the clock and the bar start again. */
  id?: string | number
  action?: { label: string; run: () => void }
  onDone: () => void
  durationMs?: number
}) {
  const [open, setOpen] = useState(true)
  const [seen, setSeen] = useState(id)
  if (seen !== id) { setSeen(id); setOpen(true) } // a new notice: open again before anything renders closed
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const reduced = prefersReducedMotion()

  useEffect(() => {
    timer.current = setTimeout(() => setOpen(false), durationMs)
    return () => clearTimeout(timer.current)
  }, [durationMs, id])

  return (
    <Collapse key={id} open={open} onCollapsed={onDone}>
      <SlimRow className={`toast${reduced ? ' toast--still' : ''}`} role="status" aria-live="polite">
        <span className="toast__text">{text}</span>
        {action && (
          <button
            type="button"
            className="link-btn snack__link"
            onClick={() => { clearTimeout(timer.current); action.run(); setOpen(false) }}
          >
            {action.label}
          </button>
        )}
        <span key={id} className="toast__bar" style={{ animationDuration: `${durationMs}ms` }} aria-hidden="true" />
      </SlimRow>
    </Collapse>
  )
}

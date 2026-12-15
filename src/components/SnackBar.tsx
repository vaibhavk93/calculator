import { useEffect, useRef, useState } from 'react'
import { useApp } from './StoreProvider'
import { prefersReducedMotion } from './Collapse'
import type { Snack } from '../store/app'

export const VISIBLE_MS = 6000
/** The bar slides down and fades for this long after it is dismissed (matches `.snack-out` in global.css). */
export const LEAVE_MS = 280
/** Gap between the Undo bar and the floating buttons that rise with it. */
const LIFT_GAP = 12

/**
 * A flat bar above the tab bar with a countdown on its lower edge. Disappears on its own after six seconds, sliding down.
 * While it shows, it publishes its height as `--snack-lift` so floating buttons (`.lifts-with-snack`) rise with it.
 */
export function SnackBar() {
  const snack = useApp((s) => s.snack)
  const undo = useApp((s) => s.undoRemoval)
  const dismiss = useApp((s) => s.dismissSnack)
  const [leaving, setLeaving] = useState<Snack | null>(null)
  const last = useRef<Snack | null>(null)
  const bar = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!snack) return
    const t = setTimeout(() => dismiss(snack.id), VISIBLE_MS)
    return () => clearTimeout(t)
  }, [snack, dismiss])

  // Keep the last bar on screen, sliding out, once it is dismissed. Nothing moves with reduced motion.
  useEffect(() => {
    const prev = last.current
    last.current = snack
    if (snack || !prev || prefersReducedMotion()) { setLeaving(null); return }
    setLeaving(prev)
    const t = setTimeout(() => setLeaving(null), LEAVE_MS)
    return () => clearTimeout(t)
  }, [snack])

  useEffect(() => {
    const root = document.documentElement
    const h = snack ? bar.current?.getBoundingClientRect().height ?? 0 : 0
    root.style.setProperty('--snack-lift', snack ? `${Math.round(h + LIFT_GAP)}px` : '0px')
  }, [snack])
  useEffect(() => () => { document.documentElement.style.removeProperty('--snack-lift') }, [])

  if (!snack) {
    if (!leaving) return null
    return (
      <div className="snack-out" aria-hidden="true">
        <span>{leaving.text}</span>
      </div>
    )
  }
  return (
    <div className="snack" role="status" aria-live="polite" data-keep-live ref={bar}>
      <span>{snack.text}</span>
      {snack.link && (
        <button type="button" className="link-btn snack__link" onClick={() => { snack.link?.run(); dismiss(snack.id) }}>
          {snack.link.label}
        </button>
      )}
      {snack.canUndo && (
        <button type="button" className="link-btn" onClick={undo}>
          Undo
        </button>
      )}
      <span key={snack.id} className="snack__bar" style={{ animationDuration: `${VISIBLE_MS}ms` }} aria-hidden="true" />
    </div>
  )
}

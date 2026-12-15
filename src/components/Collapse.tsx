import { useEffect, useRef, useState, type ReactNode } from 'react'

/** Matches `--collapse-ms` in blocks.css. */
export const COLLAPSE_MS = 280

export function prefersReducedMotion(): boolean {
  try {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/**
 * A wrapper whose height, margins (put them on the child, inside) and opacity go to 0 when `open` turns false, so
 * everything below slides up and nothing jumps. Used for a toast and for removing any row or section from a list.
 * `onCollapsed` fires once the motion is over (at once with reduced motion, where nothing moves).
 * Content that is collapsed is `inert` and hidden from assistive tech.
 */
export function Collapse({ open, onCollapsed, children, className }: {
  open: boolean
  onCollapsed?: () => void
  children: ReactNode
  className?: string
}) {
  const [gone, setGone] = useState(false)
  const done = useRef(onCollapsed)
  done.current = onCollapsed
  useEffect(() => {
    if (open) { setGone(false); return }
    if (prefersReducedMotion()) { setGone(true); done.current?.(); return }
    const t = setTimeout(() => { setGone(true); done.current?.() }, COLLAPSE_MS)
    return () => clearTimeout(t)
  }, [open])
  if (gone && !open) return null
  return (
    <div className={`collapse${open ? '' : ' collapse--closing'}${className ? ` ${className}` : ''}`} {...(open ? {} : ({ inert: '', 'aria-hidden': true } as Record<string, unknown>))}>
      <div className="collapse__in">{children}</div>
    </div>
  )
}

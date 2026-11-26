import { useEffect, useRef, useState } from 'react'

/**
 * How many rows of a long list to draw. A list starts with `page` rows and grows by `page` each time the reader nears
 * its end (MoreRows). It starts again from `page` when `resetKey` changes (another month, filter or search), not when
 * the data changes, so editing an entry does not throw the reader back to the top.
 */
export function useShownRows(total: number, resetKey: string, page = 60): { shown: number; more: () => void } {
  const [state, setState] = useState({ key: resetKey, shown: page })
  if (state.key !== resetKey) setState({ key: resetKey, shown: page })
  const shown = state.key === resetKey ? state.shown : page
  const more = useRef(() => setState((s) => ({ ...s, shown: s.shown + page }))).current
  return { shown: Math.min(shown, total), more }
}

/**
 * The end of a list that has more rows than are drawn. It is a real button ("Show more entries"), so it works by keyboard,
 * screen reader and in a browser without IntersectionObserver; when it comes within about a screen of view it presses
 * itself, so scrolling simply carries on.
 */
export function MoreRows({ shown, total, onMore, noun = 'entries' }: { shown: number; total: number; onMore: () => void; noun?: string }) {
  const ref = useRef<HTMLButtonElement>(null)
  const endRef = useRef<HTMLParagraphElement>(null)
  // Pressed from the keyboard or a screen reader on the last page: the button goes away, so focus moves to a quiet
  // end-of-list line instead of falling to <body> (review of R43 speed).
  const [keepFocus, setKeepFocus] = useState(false)
  useEffect(() => { if (keepFocus && shown >= total) endRef.current?.focus() }, [keepFocus, shown, total])
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const root = el.closest('.screen__body')
    const io = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) onMore() }, { root, rootMargin: '800px 0px' })
    io.observe(el)
    return () => io.disconnect()
    // `shown` and `total` are dependencies on purpose: observing again after each page fires at once if the end is still near.
  }, [onMore, shown, total])
  if (shown >= total) {
    return keepFocus ? <p ref={endRef} tabIndex={-1} className="note">All {total} {noun} shown</p> : null
  }
  return (
    <button ref={ref} type="button" className="link-btn" onClick={() => { setKeepFocus(document.activeElement === ref.current); onMore() }}>
      Show more {noun} ({total - shown} not shown yet)
    </button>
  )
}

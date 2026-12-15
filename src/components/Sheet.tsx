import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { goBack } from '../lib/backStack'
import { pushModalLayer } from '../lib/modalLayer'
import { Icon } from './Icon'
import { rememberOpener, restoreOpener } from './openerFocus'
import { useBackHandler } from './useBackHandler'

interface SheetProps {
  title: string
  onClose: () => void
  /** A small secondary action beside the close button, such as "Clear all". Never the main action. */
  action?: ReactNode
  /** The one main action ("Add expense", "Save"), pinned to the bottom edge. See docs/FORMS-AND-SHEETS.md. */
  footer?: ReactNode
  children: ReactNode
}

/**
 * A bottom sheet. The title is on the left and a close button (X) on the right, so the sheet never needs
 * the system back button to leave. The main action lives in the footer, where the thumb already is.
 * Closes on Escape and on a tap outside it, moves focus in when it opens and back to where it was when it closes.
 */
export function Sheet({ title, onClose, action, footer, children }: SheetProps) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  // The phone's back button closes this sheet and nothing else. It is never the only way out: the X does the same.
  useBackHandler(true, () => closeRef.current())

  useEffect(() => {
    // Return focus to the opener afterwards. A keyboard user's opener still holds focus now; a tapped one has been
    // blurred, so it is the control the finger last pressed (returnFocusAfterTap).
    const opener = rememberOpener()
    // Everything behind is out of reach from now on. Released before focus goes back, since an inert opener cannot take it.
    const release = ref.current ? pushModalLayer(ref.current) : () => {}
    ref.current?.focus()

    // Several sheets can be open at once (a picker on top of a form). Each one's keydown listener
    // sits on `document`, so stopPropagation never stops a sibling listener on the same target --
    // only the back stack knows which sheet is actually on top, so Escape routes through it too.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        goBack()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      release()
      restoreOpener(opener)
    }
  }, [])

  // Drawn into the app root, not where it was opened, so the scrim and the sheet cover the tab bar too.
  const root = typeof document !== 'undefined' ? (document.querySelector('.app') ?? document.body) : null
  if (!root) return null

  return createPortal(
    <>
      <div className="scrim" onClick={onClose} aria-hidden="true" />
      <div ref={ref} className="sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <div className="sheet__grab" aria-hidden="true" />
        <div className="sheet__head">
          <h2 className="sheet__title" id={titleId}>
            {title}
          </h2>
          {action}
          <button type="button" className="icon-btn sheet__close" aria-label={`Close ${title}`} title={`Close ${title}`} onClick={onClose}>
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="sheet__body">{children}</div>
        {footer && <div className="sheet__foot">{footer}</div>}
      </div>
    </>,
    root,
  )
}

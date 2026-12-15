import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { goBack } from '../lib/backStack'
import { GuardedFooter, useDiscardGuard } from './discardGuard'
import { rememberOpener, restoreOpener } from './openerFocus'
import { ScreenHeader } from './ScreenHeader'

export interface FormPageProps {
  title: string
  /** Called when the page should go: after Back on a clean form, or after "Discard" on a dirty one. */
  onClose: () => void
  /** The one main action ("Save note", "Add expense"), pinned under the scrolling body and above the on-screen keyboard. */
  footer?: ReactNode
  /** A small secondary action at the right of the top bar ("Delete"). Never the main action. */
  action?: ReactNode
  /**
   * The form differs from when it opened. When set, Back (the visible one, Android back and Escape) asks
   * `discardQuestion` in the footer before throwing anything away. Leave it out only when the caller runs its own guard.
   */
  dirty?: boolean
  /** "Discard this note?", "Discard your changes?". */
  discardQuestion?: string
  /**
   * Saving is under way: the footer's buttons cannot be pressed twice, the page says it is busy, and nothing closes it
   * (Back, Escape, Android back and a tab tap do nothing until the save ends).
   */
  busy?: boolean
  /** One line above the footer for a problem that is not one field's ("Could not save. Try again"). Field errors go under their field (FormField). */
  error?: string | null
  /** When given, the body and footer are one <form>: Enter in a text box and a `type="submit"` footer button both call it. */
  onSubmit?: () => void
  /**
   * Where focus goes on close when the opener is gone by then (it was a link that the save removed): the row, or the
   * screen's heading. Without it focus would fall to <body> and a TalkBack user would start again from the top (B-26).
   */
  returnFocus?: () => HTMLElement | null
  children: ReactNode
}

/**
 * Keeps the footer above the on-screen keyboard. On Android the keyboard may shrink only the *visual* viewport (the
 * layout stays full height), which would hide a bottom-pinned button under it. The page measures how far its own bottom
 * edge sits below the visible area and pads itself by that much, so the body shrinks and the footer rides on the keyboard.
 * Triggered by the room changing (visualViewport resize/scroll, ResizeObserver on the page), never by text changes.
 */
function useKeyboardRoom(ref: RefObject<HTMLElement | null>, bodyRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current
    if (!el || typeof window === 'undefined') return
    const vv = window.visualViewport
    let last = -1
    const measure = () => {
      const bottom = el.getBoundingClientRect().bottom
      const visible = vv ? vv.offsetTop + vv.height : window.innerHeight
      const room = Math.max(0, Math.round(bottom - visible))
      if (room === last) return
      const grew = room > last && last >= 0
      last = room
      el.style.setProperty('--kb-room', `${room}px`)
      // The keyboard just opened over the field being typed in: bring that field back into view.
      const active = document.activeElement as HTMLElement | null
      if (grew && active && bodyRef.current?.contains(active)) active.scrollIntoView?.({ block: 'center' })
    }
    measure()
    vv?.addEventListener('resize', measure)
    vv?.addEventListener('scroll', measure)
    window.addEventListener('resize', measure)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    ro?.observe(el)
    return () => {
      vv?.removeEventListener('resize', measure)
      vv?.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
      ro?.disconnect()
    }
  }, [ref, bodyRef])
}

/**
 * A task or form as a full page (owner's rule 2026-12-13: "tasks and forms are full pages, never bottom sheets").
 *
 *   [ Back ]  Title ...................................  [action]
 *   ------------------------------------------------- (hairline once the body scrolls under it)
 *   body: scrolls
 *   -------------------------------------------------
 *   [            the one main action            ]     pinned; rides above the keyboard
 *   (tab bar stays below and live; on a dirty form a tab tap asks first, see below)
 *
 * - Back is visible and goes through the back stack (`goBack`), exactly like Android back and Escape, so all three do one
 *   thing. With `dirty`, that thing is "ask first" (`useDiscardGuard`): Keep editing (focused) or Discard; Back again
 *   means Keep editing (docs/FORMS-AND-SHEETS.md, section 5 "Dismiss and dirty forms", section 6).
 * - Focus moves to the title when the page opens and back to the opener when it closes. A form whose whole job is typing
 *   may focus its first field in its own effect: a parent's effect runs after this one, so it wins.
 * - Drawn into `.app__body` (above the tab bar) as a `.screen`; `ScreenHeader` makes everything behind it inert and keeps
 *   the tab bar live. Not a dialog (no `aria-modal`): that would hide the live tab bar from TalkBack. A tab tap goes
 *   through `requestLeave` (lib/leaveGuard): on a clean form the tab changes or resets (`tabTap`) at once and the page goes
 *   with its opener; on a dirty one it asks the same question, and Discard finishes the tab change.
 * - `busy`: nothing closes the page and the footer cannot be pressed; the discard question is never disabled.
 *
 * Moving a Sheet form here (R2-2):
 *   <Sheet title onClose={guard.requestClose} footer={<GuardedFooter guard question>{button}</GuardedFooter>}>
 * becomes
 *   <FormPage title onClose={onClose} dirty={dirty} discardQuestion={question} footer={button}>
 * and the form's own `useDiscardGuard` / `GuardedFooter` go: always pass `dirty` and `discardQuestion`, never the form's
 * own guard or GuardedFooter as `footer` (the page's error line and tab-tap guard would not know it is asking). Pass
 * `returnFocus` when a save can remove the opener. A page-level problem goes in `error`; field errors stay in FormField.
 * Drop the sheet-only wrapper class (`.save`) if it adds sheet padding; the body has 16px sides.
 */
export function FormPage({ title, onClose, footer, action, dirty, discardQuestion = 'Discard your changes?', busy = false, error, onSubmit, returnFocus, children }: FormPageProps) {
  const ref = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const titleId = useId()
  // Read during the first render, before the inert layer or any focus move can blur the opener.
  const [opener] = useState(rememberOpener)
  const [scrolled, setScrolled] = useState(false)
  // Registers the one Android back handler for this page: a clean form closes, a dirty one asks.
  const guard = useDiscardGuard(dirty ?? false, onClose, busy)
  const fallback = useRef(returnFocus)
  fallback.current = returnFocus
  useKeyboardRoom(ref, bodyRef)

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true })
    // Escape on a hardware keyboard is Back. Only while this page is the live layer (a picker on top makes it inert).
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !ref.current || ref.current.closest('[inert]')) return
      e.stopPropagation()
      goBack()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      // ScreenHeader releases the inert layer in its own cleanup; wait for it before focusing the opener.
      restoreOpener(opener, true, () => fallback.current?.() ?? null)
    }
  }, [opener])

  // The visible Back and Android back are one path: the newest back handler, which is this page's guard.
  const back = () => {
    if (!goBack()) guard.requestClose()
  }

  const showFoot = footer != null || guard.asking || !!error
  const content = (
    <>
      <div ref={bodyRef} className="formpage__body" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 0)}>
        {children}
      </div>
      {showFoot && (
        <div className="formpage__foot">
          {error && !guard.asking && (
            <p className="ffield__error" role="alert">
              {error}
            </p>
          )}
          {/* The question is outside the disabled fieldset, so Keep editing and Discard always work. */}
          <GuardedFooter guard={guard} question={discardQuestion}>
            {footer != null && (
              <fieldset className="formpage__actions" disabled={busy}>
                {footer}
              </fieldset>
            )}
          </GuardedFooter>
        </div>
      )}
    </>
  )
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!busy && !guard.asking) onSubmit?.()
  }

  const root = typeof document !== 'undefined' ? (document.querySelector('.app__body') ?? document.querySelector('.app') ?? document.body) : null
  if (!root) return null
  return createPortal(
    <div
      ref={ref}
      className="screen formpage"
      role="region"
      aria-labelledby={titleId}
      aria-busy={busy || undefined}
      data-scrolled={scrolled ? '' : undefined}
    >
      <ScreenHeader title={title} onBack={back} titleRef={titleRef} titleId={titleId} action={action} />
      {onSubmit ? (
        <form className="formpage__main" noValidate onSubmit={submit}>
          {content}
        </form>
      ) : (
        <div className="formpage__main">{content}</div>
      )}
    </div>,
    root,
  )
}

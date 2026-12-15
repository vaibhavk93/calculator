/**
 * Where focus goes when a pop-up or a form page closes: back to the control that opened it (B-26: it fell to <body>, so a
 * TalkBack user started again from the top every time). Shared by `Sheet` and `FormPage`.
 */

// The control a finger last pressed. A tapped button does not keep focus (App blurs it, so Enter on a hardware keyboard
// means "=" and does not press it again), so when a tap opens a sheet or a page, it cannot find its opener in
// document.activeElement. It looks here instead.
let lastPressed: { el: Element; at: number } | null = null
if (typeof document !== 'undefined') {
  document.addEventListener(
    'pointerdown',
    (e) => {
      const el = (e.target as Element | null)?.closest?.('button, [role=button], a[href], summary')
      lastPressed = el ? { el, at: Date.now() } : null
    },
    true,
  )
}

const tappedOpener = (): HTMLElement | null =>
  lastPressed && Date.now() - lastPressed.at < 2000 && lastPressed.el instanceof HTMLElement && lastPressed.el.isConnected ? lastPressed.el : null

/**
 * Back to the tapped opener; but on a calculator, to its expression box: a focused button there would take a hardware
 * keyboard's Enter instead of "=", and the box is where the calculator's keys already go.
 */
function returnFocusAfterTap(opener: HTMLElement) {
  const calc = opener.closest('.calc, .sci-screen')
  const target = calc ? calc.querySelector<HTMLElement>('[data-calc-input]') : opener
  if (target?.isConnected && document.activeElement === document.body) target.focus({ preventScroll: true })
}

export interface Opener {
  /** A keyboard user's opener: it still held focus when the layer opened. */
  previous: HTMLElement | null
  /** A tapped opener: blurred by App, so it is the control the finger last pressed. */
  tapped: HTMLElement | null
}

/** Call when a layer opens, before it takes focus. */
export function rememberOpener(): Opener {
  const active = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null
  const previous = active && active !== document.body ? active : null
  return { previous, tapped: previous ? null : tappedOpener() }
}

/**
 * Call when the layer has closed. `deferPrevious`: also wait a tick before focusing a keyboard opener, for a layer whose
 * inert-release runs in a child's cleanup after this one (an inert opener cannot take focus). `fallback`: where focus goes
 * when the opener is gone by then (a "Add a note" link that disappears once the row has a note), instead of <body>.
 */
export function restoreOpener(o: Opener, deferPrevious = false, fallback?: () => HTMLElement | null) {
  const toFallback = () => {
    if (!fallback || document.activeElement !== document.body) return
    const el = fallback()
    if (el?.isConnected) el.focus({ preventScroll: true })
  }
  if (o.previous) {
    const prev = o.previous
    if (deferPrevious) setTimeout(() => { if (prev.isConnected && document.activeElement === document.body) prev.focus({ preventScroll: true }); toFallback() }, 0)
    else if (prev.isConnected) prev.focus?.()
    else setTimeout(toFallback, 0)
  }
  // After the layer has gone (another sheet or screen may be taking focus in the same commit).
  if (o.tapped) {
    const tapped = o.tapped
    setTimeout(() => { returnFocusAfterTap(tapped); toFallback() }, 0)
  }
  if (!o.previous && !o.tapped) setTimeout(toFallback, 0)
}

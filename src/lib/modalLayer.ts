/**
 * Only the topmost pop-up or full screen is live. Everything behind it is `inert` (no focus, no taps) and
 * `aria-hidden` (a screen reader such as TalkBack cannot swipe into it). One place, used by `Sheet` and by
 * `ScreenHeader` (every full screen), so a new overlay is covered without remembering to ask.
 *
 * How: for the topmost layer, walk up to the app root and mark every sibling at each level. Layers nest
 * (a sheet over a screen over a tab), and closing the top one hands "live" back to the one beneath it.
 * Elements marked `data-keep-live` and `.scrim` stay live: the Undo bar, the lock screen, the tap-outside scrim.
 */
const layers: { el: HTMLElement; keepNav: boolean }[] = []
/** What we changed, so that releasing puts back exactly what was there before. */
const marked = new Map<HTMLElement, { inert: boolean; ariaHidden: string | null }>()

function release() {
  for (const [el, was] of marked) {
    if (!was.inert) el.removeAttribute('inert')
    if (was.ariaHidden === null) el.removeAttribute('aria-hidden')
    else el.setAttribute('aria-hidden', was.ariaHidden)
  }
  marked.clear()
}

function apply() {
  release()
  const entry = layers[layers.length - 1]
  const top = entry?.el
  if (!top) return
  let node: HTMLElement | null = top
  while (node && node.parentElement && !node.classList.contains('app') && node !== document.body) {
    for (const sib of Array.from(node.parentElement.children)) {
      if (!(sib instanceof HTMLElement) || sib === node) continue
      if (sib.hasAttribute('data-keep-live') || sib.classList.contains('scrim')) continue
      if (entry.keepNav && sib.classList.contains('app__nav')) continue
      if (['SCRIPT', 'STYLE', 'LINK'].includes(sib.tagName)) continue
      marked.set(sib, { inert: sib.hasAttribute('inert'), ariaHidden: sib.getAttribute('aria-hidden') })
      sib.setAttribute('inert', '')
      sib.setAttribute('aria-hidden', 'true')
    }
    node = node.parentElement
  }
}

/**
 * Make `el` the topmost layer. Returns the function that removes it (call it before returning focus).
 * `keepNav`: a full screen leaves the tab bar live (tapping your own tab goes back to the tab's start);
 * a sheet covers the tab bar, so it does not.
 */
export function pushModalLayer(el: HTMLElement, keepNav = false): () => void {
  const entry = { el, keepNav }
  layers.push(entry)
  apply()
  return () => {
    const i = layers.indexOf(entry)
    if (i >= 0) layers.splice(i, 1)
    apply()
  }
}

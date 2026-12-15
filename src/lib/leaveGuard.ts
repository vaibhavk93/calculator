/**
 * Leaving by the tab bar, for a form with typed changes (docs/FORMS-AND-SHEETS.md section 5: every way of dismissing a
 * dirty form asks first). A form page leaves the tab bar live, and a tab tap either unmounts the whole tab (another tab)
 * or resets it (`tabTap`, the tab you are on): both would drop the draft without going through the back stack.
 *
 * So a tab tap goes through `requestLeave(proceed)`. Each open form registers a guard; the newest that holds the leave
 * (returns true) takes over: it asks "Discard ...?", and its Discard calls `proceed` to finish the tab change.
 * A clean form does not hold, and the tab change happens at once (and closes the page with the tab, as before).
 */
export type LeaveGuard = (proceed: () => void) => boolean

const guards: LeaveGuard[] = []

/** Registers a guard. Returns a function that removes it. */
export function pushLeaveGuard(guard: LeaveGuard): () => void {
  guards.push(guard)
  return () => {
    const i = guards.lastIndexOf(guard)
    if (i !== -1) guards.splice(i, 1)
  }
}

/** Runs `proceed` now, unless an open form holds the leave (it will call `proceed` itself if the user says Discard). */
export function requestLeave(proceed: () => void): void {
  for (let i = guards.length - 1; i >= 0; i--) if (guards[i]?.(proceed)) return
  proceed()
}

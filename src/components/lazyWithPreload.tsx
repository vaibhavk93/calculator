import { type ComponentType } from 'react'

/** A component whose code is fetched the first time it is needed, with `preload()` to fetch it earlier. */
export type Preloadable<P> = ComponentType<P> & { preload: () => Promise<unknown> }

/**
 * A screen or sheet whose code is not in the first download (docs/rounds/R43-speed.md): the calculator opens without it.
 * `preload()` fetches it ahead of time (App.tsx does that once the phone is idle after launch), so it is normally there
 * before anyone opens it.
 *
 * Once the code has arrived the component renders straight away: a screen opened after its code loaded never shows the
 * Suspense fallback, not even for one frame. A mount that starts before the code arrives suspends (the nearest
 * <Suspense> shows its fallback) until it lands, then renders the loaded component; nothing under a committed screen
 * ever changes type.
 *
 * A failed load is thrown ONCE, to the nearest error boundary ("This screen hit a problem"), and then forgotten, so the
 * next mount tries again. It used to go through a React.lazy made inside the mount: a mount that suspends is thrown
 * away, so every retry made a fresh lazy, asked for the code again, failed again and suspended again, for ever. The tab
 * sat on its placeholder with no message and kept fetching (e2e QX-R30, 2026-11-26).
 */
export function lazyWithPreload<P extends object>(load: () => Promise<ComponentType<P>>): Preloadable<P> {
  let loaded: ComponentType<P> | null = null
  let pending: Promise<ComponentType<P>> | null = null
  let failed: { error: unknown } | null = null
  const preload = (): Promise<ComponentType<P>> => {
    pending ??= load().then(
      (c) => (loaded = c),
      (e: unknown) => {
        pending = null
        throw e
      },
    )
    return pending
  }
  function Later(props: P) {
    if (loaded) {
      const C = loaded
      return <C {...props} />
    }
    if (failed) {
      // Forgotten after this task, not at once: React renders a failed component again in the same task (to recover, and
      // in development to replay it), and each of those renders must throw the same error, not start a new load.
      const f = failed
      setTimeout(() => {
        if (failed === f) failed = null
      }, 0)
      throw f.error
    }
    // Suspend until the code is here. React renders again when the promise we throw settles; a failure is kept for that
    // render to throw. Only a mount that waited keeps it: a failed preload at idle leaves nothing, so opening the screen
    // later simply tries again.
    throw preload().then(
      () => undefined,
      (e: unknown) => {
        failed = { error: e }
      },
    )
  }
  return Object.assign(Later, { preload })
}

/**
 * What a tab shows in the moment its code is still arriving: the page's own background, so nothing jumps or flashes.
 * Only if that takes longer than about half a second do quiet placeholder rows fade in (none with reduced motion).
 */
export function ScreenWait() {
  return (
    <div className="screen-wait" aria-busy="true">
      <span className="screen-wait__row" />
      <span className="screen-wait__row" />
      <span className="screen-wait__row" />
    </div>
  )
}

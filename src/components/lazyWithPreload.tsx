import { lazy, useState, type ComponentType } from 'react'

/** A component whose code is fetched the first time it is needed, with `preload()` to fetch it earlier. */
export type Preloadable<P> = ComponentType<P> & { preload: () => Promise<unknown> }

/**
 * A screen or sheet whose code is not in the first download (docs/rounds/R43-speed.md): the calculator opens without it.
 * `preload()` fetches it ahead of time (App.tsx does that once the phone is idle after launch), so it is normally there
 * before anyone opens it.
 *
 * Once the code has arrived the component renders straight away, never through React.lazy again: a screen opened after
 * its code loaded never shows the Suspense fallback, not even for one frame. Only a mount that starts before the code
 * arrives goes through React.lazy, and the nearest <Suspense> shows its fallback until it lands. Which of the two a mount
 * uses is fixed when it mounts, so the component under a mounted screen never changes (that would reset its state).
 * A failed fetch is forgotten, so the next mount tries again instead of failing for the rest of the session.
 */
export function lazyWithPreload<P extends object>(load: () => Promise<ComponentType<P>>): Preloadable<P> {
  let loaded: ComponentType<P> | null = null
  let pending: Promise<ComponentType<P>> | null = null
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
  // React.lazy's own type cannot carry a generic P through to JSX; at run time it takes exactly the props of what it loads.
  const viaLazy = () => lazy(() => preload().then((c) => ({ default: c }))) as unknown as ComponentType<P>
  function Later(props: P) {
    const [{ C }] = useState(() => ({ C: loaded ?? viaLazy() }))
    return <C {...props} />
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

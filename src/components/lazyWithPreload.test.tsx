// @vitest-environment jsdom
import { Component, Suspense, act, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { lazyWithPreload } from './lazyWithPreload'

// React only runs act() quietly when it is told it is in a test.
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {}
  render() {
    return this.state.failed ? <p>problem</p> : this.props.children
  }
}

const tick = () => new Promise((r) => setTimeout(r, 0))
let root: ReturnType<typeof createRoot> | null = null
let box: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  box?.remove()
  root = null
})
const mount = async (node: ReactNode) => {
  box = document.createElement('div')
  document.body.append(box)
  root = createRoot(box)
  await act(async () => root!.render(node))
  return box
}

describe('lazyWithPreload', () => {
  it('renders the loaded screen once its code arrives', async () => {
    const Screen = lazyWithPreload(async () => () => <p>screen</p>)
    const el = await mount(<Suspense fallback={<p>wait</p>}><Screen /></Suspense>)
    for (let i = 0; i < 5 && !el.textContent?.includes('screen'); i++) await act(tick)
    expect(el.textContent).toBe('screen')
  })

  // A screen whose code failed to load (offline web build, or its module threw while starting) sat on the placeholder
  // for ever and asked for the code again on every retry: each retry built a new React.lazy (QX-R30, 2026-11-26).
  it('a failed load reaches the error boundary once, without asking again and again', async () => {
    let calls = 0
    const Screen = lazyWithPreload<object>(() => {
      calls++
      return Promise.reject(new Error('chunk failed'))
    })
    // React reports a caught render error to the console and (in development) to window "error"; both expected here.
    const quiet = console.error
    const hush = (e: ErrorEvent) => e.preventDefault()
    console.error = () => {}
    window.addEventListener('error', hush)
    try {
      const el = await mount(<Boundary><Suspense fallback={<p>wait</p>}><Screen /></Suspense></Boundary>)
      for (let i = 0; i < 20 && !el.textContent?.includes('problem'); i++) await act(tick)
      expect(el.textContent).toBe('problem')
      expect(calls).toBe(1)
    } finally {
      console.error = quiet
      window.removeEventListener('error', hush)
    }
  })

  it('a failure is forgotten: the next mount tries again and can succeed', async () => {
    let calls = 0
    const Screen = lazyWithPreload<object>(() => (++calls === 1 ? Promise.reject(new Error('offline')) : Promise.resolve(() => <p>screen</p>)))
    // A failed preload at idle shows nothing to anyone and does not poison the next open.
    await Screen.preload().catch(() => undefined)
    const el = await mount(<Boundary><Suspense fallback={<p>wait</p>}><Screen /></Suspense></Boundary>)
    for (let i = 0; i < 20 && !el.textContent?.includes('screen'); i++) await act(tick)
    expect(el.textContent).toBe('screen')
    expect(calls).toBe(2)
  })
})

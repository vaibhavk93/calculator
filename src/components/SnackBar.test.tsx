// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppStore } from '../store/app'
import { defaultPersisted } from '../store/persistence'
import { SnackBar } from './SnackBar'
import { StoreProvider } from './StoreProvider'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

/** R1-11, gap 17: every snackbar (and its Undo) stays 6 seconds. */
let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  vi.useRealTimers()
})

function mount() {
  const store = createAppStore(defaultPersisted())
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><SnackBar /></StoreProvider>))
  return store
}
const shown = () => host!.querySelector('.snack')?.textContent ?? null

describe('SnackBar: 6 seconds', () => {
  it('is still shown at 5,999 ms and gone at 6,000 ms', () => {
    const store = mount()
    act(() => store.getState().toast('Saved'))
    act(() => vi.advanceTimersByTime(5999))
    expect(shown()).toBe('Saved')
    act(() => vi.advanceTimersByTime(1))
    expect(shown()).toBeNull()
    expect(store.getState().snack).toBeNull()
  })

  it('a second snackbar at 3,000 ms gets a fresh 6 seconds', () => {
    const store = mount()
    act(() => store.getState().toast('First'))
    act(() => vi.advanceTimersByTime(3000))
    act(() => store.getState().toast('Second'))
    act(() => vi.advanceTimersByTime(5999))
    expect(shown()).toBe('Second')
    act(() => vi.advanceTimersByTime(1))
    expect(shown()).toBeNull()
  })
})

describe('SnackBar: live region', () => {
  it('stays the same element when one snack replaces another', () => {
    const store = mount()
    act(() => store.getState().toast('First'))
    const el = host!.querySelector('.snack')
    act(() => store.getState().toast('Second'))
    expect(host!.querySelector('.snack')).toBe(el)
    expect(el?.textContent).toBe('Second')
  })
})

describe('SnackBar: countdown bar, slide out and lift', () => {
  const lift = () => document.documentElement.style.getPropertyValue('--snack-lift')
  it('has a countdown bar of 6 seconds', () => {
    const store = mount()
    act(() => store.getState().toast('Saved'))
    expect(host!.querySelector<HTMLElement>('.snack .snack__bar')?.style.animationDuration).toBe('6000ms')
  })
  it('publishes the lift while shown and drops it when dismissed; the leaver is not .snack and is hidden from assistive tech', () => {
    const store = mount()
    act(() => store.getState().toast('Saved'))
    expect(lift()).toBe('12px') // jsdom has no layout: height 0 + 12px gap
    act(() => vi.advanceTimersByTime(6000))
    expect(lift()).toBe('0px')
    expect(host!.querySelector('.snack')).toBeNull()
    expect(host!.querySelector('.snack-out')?.getAttribute('aria-hidden')).toBe('true')
    act(() => vi.advanceTimersByTime(280))
    expect(host!.querySelector('.snack-out')).toBeNull()
  })
  it('a new bar replaces a leaving one at once', () => {
    const store = mount()
    act(() => store.getState().toast('First'))
    act(() => vi.advanceTimersByTime(6000))
    act(() => store.getState().toast('Second'))
    expect(host!.querySelector('.snack-out')).toBeNull()
    expect(shown()).toBe('Second')
  })
})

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

// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Collapse, COLLAPSE_MS } from './Collapse'
import { Row, Section, SlimRow } from './Section'
import { Toast, TOAST_MS } from './Toast'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
let reduced = false
beforeEach(() => {
  vi.useFakeTimers()
  reduced = false
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: reduced && q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }))
})
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
function render(node: React.ReactNode) {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(node))
  return host
}

describe('Section and Row', () => {
  it('writes the same markup the screens wrote by hand', () => {
    const h = render(<Section title="Recent entries"><Row label="Rent" hint="Due 1st" value="₹10,000" /></Section>)
    expect(h.querySelector('h2.group__title')?.textContent).toBe('Recent entries')
    const g = h.querySelector('div.group')!
    expect(g.getAttribute('aria-label')).toBe('Recent entries')
    expect(g.querySelector('.row .row__label')?.textContent).toBe('Rent')
    expect(g.querySelector('.row__hint')?.textContent).toBe('Due 1st')
    expect(g.querySelector('.row__value')?.textContent).toBe('₹10,000')
  })
  it('shows a count, and a tappable Row is a button', () => {
    const run = vi.fn()
    const h = render(<Section title="Bills" count={3}><Row label="Open" onClick={run} /></Section>)
    expect(h.querySelector('.group__count')?.textContent).toBe('3')
    act(() => h.querySelector<HTMLButtonElement>('button.row')!.click())
    expect(run).toHaveBeenCalledOnce()
  })
  it('a SlimRow carries the slim class and passes aria props', () => {
    const h = render(<SlimRow role="status">Hi</SlimRow>)
    expect(h.querySelector('.slim')?.getAttribute('role')).toBe('status')
  })
})

describe('Collapse', () => {
  it('goes inert at once, is removed after the motion, and calls back once', () => {
    const done = vi.fn()
    const h = render(<Collapse open onCollapsed={done}><p>x</p></Collapse>)
    act(() => root!.render(<Collapse open={false} onCollapsed={done}><p>x</p></Collapse>))
    expect(h.querySelector('.collapse--closing')).not.toBeNull()
    expect(h.querySelector('.collapse')?.getAttribute('aria-hidden')).toBe('true')
    expect(h.querySelector('.collapse')?.hasAttribute('inert')).toBe(true)
    act(() => vi.advanceTimersByTime(COLLAPSE_MS - 1))
    expect(done).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(done).toHaveBeenCalledOnce()
    expect(h.querySelector('.collapse')).toBeNull()
  })
  it('with reduced motion it is removed at once', () => {
    reduced = true
    const done = vi.fn()
    const h = render(<Collapse open onCollapsed={done}><p>x</p></Collapse>)
    act(() => root!.render(<Collapse open={false} onCollapsed={done}><p>x</p></Collapse>))
    expect(done).toHaveBeenCalledOnce()
    expect(h.querySelector('.collapse')).toBeNull()
  })
})

describe('Toast', () => {
  it('stays 3 s with a bar, then collapses and calls onDone', () => {
    const done = vi.fn()
    const h = render(<Toast text="Moved to Tuesday" onDone={done} />)
    expect(h.querySelector('[role="status"]')?.textContent).toBe('Moved to Tuesday')
    expect(h.querySelector<HTMLElement>('.toast__bar')?.style.animationDuration).toBe(`${TOAST_MS}ms`)
    act(() => vi.advanceTimersByTime(TOAST_MS - 1))
    expect(h.querySelector('.collapse--closing')).toBeNull()
    act(() => vi.advanceTimersByTime(1))
    expect(h.querySelector('.collapse--closing')).not.toBeNull()
    expect(done).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(COLLAPSE_MS))
    expect(done).toHaveBeenCalledOnce()
  })
  it('a pressed action runs and the toast then collapses', () => {
    const run = vi.fn()
    const done = vi.fn()
    const h = render(<Toast text="Dismissed" action={{ label: 'Undo', run }} onDone={done} />)
    const btn = h.querySelector<HTMLButtonElement>('button')!
    act(() => btn.click())
    expect(run).toHaveBeenCalledOnce()
    act(() => vi.advanceTimersByTime(COLLAPSE_MS))
    expect(done).toHaveBeenCalledOnce()
  })
  it('a press that never becomes a click does not leave the toast stuck', () => {
    const done = vi.fn()
    const h = render(<Toast text="Dismissed" action={{ label: 'Undo', run: vi.fn() }} onDone={done} />)
    act(() => { h.querySelector('button')!.dispatchEvent(new Event('pointerdown', { bubbles: true })) })
    act(() => vi.advanceTimersByTime(TOAST_MS))
    act(() => vi.advanceTimersByTime(COLLAPSE_MS))
    expect(done).toHaveBeenCalledOnce()
  })
  it('a new id replaces the notice with a fresh 3 s, even while the first is collapsing', () => {
    const done = vi.fn()
    const h = render(<Toast id={1} text="First" onDone={done} />)
    act(() => vi.advanceTimersByTime(TOAST_MS + 100))
    expect(h.querySelector('.collapse--closing')).not.toBeNull()
    act(() => root!.render(<Toast id={2} text="Second" onDone={done} />))
    expect(h.querySelector('.collapse--closing')).toBeNull()
    expect(h.querySelector('[role="status"]')?.textContent).toBe('Second')
    act(() => vi.advanceTimersByTime(COLLAPSE_MS + 100))
    expect(done).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(TOAST_MS))
    expect(h.querySelector('.collapse--closing')).not.toBeNull()
  })
  it('with reduced motion the bar is still and the toast just goes after 3 s', () => {
    reduced = true
    const done = vi.fn()
    const h = render(<Toast text="Saved" onDone={done} />)
    expect(h.querySelector('.toast--still')).not.toBeNull()
    act(() => vi.advanceTimersByTime(TOAST_MS))
    expect(done).toHaveBeenCalledOnce()
    expect(h.querySelector('.toast')).toBeNull()
  })
})

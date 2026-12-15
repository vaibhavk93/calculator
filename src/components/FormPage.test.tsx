// @vitest-environment jsdom
import { act, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { backDepth, goBack } from '../lib/backStack'
import { requestLeave } from '../lib/leaveGuard'
import { FormPage } from './FormPage'
import { Sheet } from './Sheet'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: ReturnType<typeof createRoot> | null = null
let app: HTMLElement | null = null
let closed = 0
let submitted = 0
let tabChanges = 0

beforeEach(() => {
  closed = 0
  submitted = 0
  tabChanges = 0
})
afterEach(() => {
  act(() => root?.unmount())
  app?.remove()
  root = null
  vi.useRealTimers()
  delete (window as { visualViewport?: unknown }).visualViewport
})

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel)
const click = (el: Element | null) => act(() => { (el as HTMLElement).click() })
const backBtn = () => $('.formpage [aria-label="Back"]')

type HarnessProps = { dirtyForm?: boolean; fieldFocus?: boolean; busy?: boolean; sheetOnTop?: boolean; error?: string | null; openerGoes?: boolean }

/** App.tsx's shape: a tab body (`.app__body`) with a list and an opener, the tab bar, and an Undo bar. */
function Harness({ dirtyForm = false, fieldFocus = false, busy = false, sheetOnTop = false, error = null, openerGoes = false }: HarnessProps) {
  const [open, setOpen] = useState(false)
  // `openerGoes`: closing the page removes its opener, as "Save note" removes the row's "Add a note" link.
  const [hasOpener, setHasOpener] = useState(true)
  return (
    <>
      <main className="app__body" id="main">
        <div id="tab">
          <button id="row">Row</button>
          {hasOpener && <button id="opener" onClick={() => setOpen(true)}>Add a note</button>}
          {open && (
            <Form
              dirtyForm={dirtyForm}
              fieldFocus={fieldFocus}
              busy={busy}
              sheetOnTop={sheetOnTop}
              error={error}
              onClose={() => { closed++; setOpen(false); if (openerGoes) setHasOpener(false) }}
            />
          )}
        </div>
      </main>
      {/* TabBar's shape: a tab tap goes through requestLeave. */}
      <div className="app__nav" id="nav"><button id="tab-budget" onClick={() => requestLeave(() => tabChanges++)}>Budget</button></div>
      <div id="snack" data-keep-live>undo</div>
    </>
  )
}

function Form({ dirtyForm, fieldFocus, busy, sheetOnTop, error, onClose }: { dirtyForm: boolean; fieldFocus: boolean; busy: boolean; sheetOnTop: boolean; error: string | null; onClose: () => void }) {
  const [text, setText] = useState(dirtyForm ? 'typed' : '')
  const [picker, setPicker] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { if (fieldFocus) ref.current?.focus() }, [fieldFocus])
  return (
    <FormPage
      title="Add a note"
      onClose={onClose}
      dirty={text !== ''}
      discardQuestion="Discard this note?"
      busy={busy}
      error={error}
      returnFocus={() => document.getElementById('row')}
      onSubmit={() => submitted++}
      footer={<button type="submit" id="save" className="btn btn--primary">Save note</button>}
    >
      <input ref={ref} id="note" value={text} onChange={(e) => setText(e.target.value)} />
      {sheetOnTop && <button type="button" id="open-picker" onClick={() => setPicker(true)}>Pick</button>}
      {picker && <Sheet title="Pick" onClose={() => setPicker(false)}>list</Sheet>}
    </FormPage>
  )
}

function mount(props: HarnessProps = {}) {
  app = document.createElement('div')
  app.className = 'app'
  document.body.appendChild(app)
  root = createRoot(app)
  act(() => root!.render(<Harness {...props} />))
}

/** Re-render with new props, keeping state (the page stays open). */
const rerender = (props: HarnessProps) => act(() => root!.render(<Harness {...props} />))
const button = (text: string) => Array.from(document.querySelectorAll('button')).find((b) => b.textContent === text) ?? null
const escape = () => act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })) })

function openForm() {
  const opener = $('#opener')!
  opener.focus()
  click(opener)
}

describe('FormPage: a full page, not a sheet', () => {
  it('is a .screen inside .app__body with the title on top, a scrolling body and the footer pinned outside the body', () => {
    mount()
    openForm()
    const page = $('.formpage')!
    expect(page.classList.contains('screen')).toBe(true)
    expect(page.parentElement?.id).toBe('main')
    expect($('.sheet')).toBeNull()
    // A page, not a modal dialog: aria-modal would hide the live tab bar from TalkBack. inert blocks what is behind.
    expect(page.getAttribute('role')).not.toBe('dialog')
    expect(page.hasAttribute('aria-modal')).toBe(false)
    expect(page.getAttribute('aria-labelledby')).toBe($('.formpage h1')!.id)
    const body = $('.formpage__body')!
    const foot = $('.formpage__foot')!
    expect(body.contains($('#note'))).toBe(true)
    // Pinned: the footer is a sibling after the scrolling body, never inside it, so it never scrolls away.
    expect(body.contains(foot)).toBe(false)
    expect(body.nextElementSibling).toBe(foot)
    expect(foot.contains($('#save'))).toBe(true)
  })

  it('leaves the tab bar live (tapping the tab you are on still resets) and makes the tab behind inert', () => {
    mount()
    openForm()
    expect($('#nav')!.hasAttribute('inert')).toBe(false)
    expect($('#snack')!.hasAttribute('inert')).toBe(false)
    expect($('#tab')!.hasAttribute('inert')).toBe(true)
  })
})

describe('FormPage: back', () => {
  it('adds exactly one back handler; Android back and the visible Back both close a clean form', () => {
    mount()
    const before = backDepth()
    openForm()
    expect(backDepth()).toBe(before + 1)
    act(() => { goBack() })
    expect(closed).toBe(1)
    expect($('.formpage')).toBeNull()
    expect(backDepth()).toBe(before)

    openForm()
    click(backBtn())
    expect(closed).toBe(2)
    expect($('.formpage')).toBeNull()
  })

  it('a dirty form asks first, with Keep editing focused; back again means Keep editing; Discard closes', () => {
    mount({ dirtyForm: true })
    openForm()
    click(backBtn())
    expect(closed).toBe(0)
    expect($('.expense__ask')?.textContent).toBe('Discard this note?')
    expect(document.activeElement?.textContent).toBe('Keep editing')
    // Android back while asking = Keep editing: the question goes, the text stays.
    act(() => { goBack() })
    expect($('.expense__ask')).toBeNull()
    expect($<HTMLInputElement>('#note')!.value).toBe('typed')
    expect(closed).toBe(0)
    // Android back on the dirty form asks too (same path as the visible Back).
    act(() => { goBack() })
    expect($('.expense__ask')).not.toBeNull()
    const discard = Array.from(document.querySelectorAll('button')).find((b) => b.textContent === 'Discard')!
    click(discard)
    expect(closed).toBe(1)
    expect($('.formpage')).toBeNull()
  })

  it('Escape is Back, but only on the live layer: with a picker sheet on top it closes the picker alone', () => {
    mount({ dirtyForm: false, sheetOnTop: true })
    openForm()
    // Opened after the form, as a real picker is, so its back handler is the newest.
    click($('#open-picker'))
    expect($('.sheet')).not.toBeNull()
    act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })) })
    expect($('.sheet')).toBeNull()
    expect($('.formpage')).not.toBeNull()
    expect(closed).toBe(0)
    act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })) })
    expect(closed).toBe(1)
  })
})

describe('FormPage: focus', () => {
  it('moves focus to the title on open and back to the opener on close', () => {
    vi.useFakeTimers()
    mount()
    openForm()
    expect(document.activeElement).toBe($('.formpage h1'))
    click(backBtn())
    act(() => { vi.runAllTimers() })
    expect(document.activeElement?.id).toBe('opener')
  })

  it("a form that focuses its first field in its own effect wins over the title", () => {
    mount({ fieldFocus: true })
    openForm()
    expect(document.activeElement?.id).toBe('note')
  })
})

describe('FormPage: submit and busy', () => {
  it('the footer submit button and Enter submit the form; busy blocks a second press', () => {
    mount()
    openForm()
    click($('#save'))
    expect(submitted).toBe(1)
    act(() => { $<HTMLFormElement>('.formpage form')!.requestSubmit() })
    expect(submitted).toBe(2)
  })

  it('busy disables the footer and marks the page busy', () => {
    mount({ busy: true })
    openForm()
    expect($<HTMLFieldSetElement>('.formpage__actions')!.disabled).toBe(true)
    expect($('.formpage')!.getAttribute('aria-busy')).toBe('true')
    act(() => { $<HTMLFormElement>('.formpage form')!.requestSubmit() })
    expect(submitted).toBe(0)
  })
})

describe('FormPage: room for the keyboard', () => {
  it('pads itself by how far the keyboard covers it, from visualViewport, so the footer rides above the keyboard', () => {
    const vv = Object.assign(new EventTarget(), { height: 800, offsetTop: 0 })
    ;(window as { visualViewport?: unknown }).visualViewport = vv
    const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { bottom: this.classList.contains('formpage') ? 740 : 0, top: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0, toJSON() {} } as DOMRect
    })
    try {
      mount()
      openForm()
      const page = $('.formpage')!
      expect(page.style.getPropertyValue('--kb-room')).toBe('0px')
      // The keyboard opens: the visible area is now 480px tall, the page's bottom edge is at 740.
      act(() => { vv.height = 480; vv.dispatchEvent(new Event('resize')) })
      expect(page.style.getPropertyValue('--kb-room')).toBe('260px')
      // The keyboard closes.
      act(() => { vv.height = 800; vv.dispatchEvent(new Event('resize')) })
      expect(page.style.getPropertyValue('--kb-room')).toBe('0px')
    } finally {
      rect.mockRestore()
    }
  })
})

describe('FormPage: a tab tap is one more way of dismissing', () => {
  it('a clean form lets the tab change (or reset) at once', () => {
    mount()
    openForm()
    click($('#tab-budget'))
    expect(tabChanges).toBe(1)
    expect($('.expense__ask')).toBeNull()
  })

  it('a dirty form asks first; Keep editing drops the tab change, Discard closes and finishes it', () => {
    mount({ dirtyForm: true })
    openForm()
    click($('#tab-budget'))
    expect(tabChanges).toBe(0)
    expect($('.expense__ask')?.textContent).toBe('Discard this note?')
    click(button('Keep editing'))
    expect($('.expense__ask')).toBeNull()
    expect(tabChanges).toBe(0)
    // Back after Keep editing closes nothing and does not run the dropped tab change.
    act(() => { goBack() })
    click(button('Discard'))
    expect(tabChanges).toBe(0)
    expect(closed).toBe(1)

    openForm()
    click($('#tab-budget'))
    click(button('Discard'))
    expect(closed).toBe(2)
    expect(tabChanges).toBe(1)
  })
})

describe('FormPage: busy blocks closing, never the question', () => {
  it('Back, Android back, Escape and a tab tap do nothing while a save is under way', () => {
    mount({ busy: true })
    openForm()
    click(backBtn())
    act(() => { goBack() })
    escape()
    click($('#tab-budget'))
    expect(closed).toBe(0)
    expect(tabChanges).toBe(0)
    expect($('.formpage')).not.toBeNull()
  })

  it('the discard question is outside the disabled fieldset, so its buttons still work', () => {
    mount({ dirtyForm: true })
    openForm()
    click(backBtn())
    rerender({ dirtyForm: true, busy: true })
    const keep = button('Keep editing')!
    expect(keep.closest('fieldset')).toBeNull()
    expect(keep.matches(':disabled')).toBe(false)
    expect(button('Discard')!.matches(':disabled')).toBe(false)
    click(button('Discard'))
    expect(closed).toBe(1)
  })
})

describe('FormPage: focus never falls to <body>', () => {
  it('Keep editing puts focus back in the field that was being typed in', () => {
    mount({ dirtyForm: true, fieldFocus: true })
    openForm()
    expect(document.activeElement?.id).toBe('note')
    // Android back from the field asks; Back again (= Keep editing) returns to the field.
    act(() => { goBack() })
    expect(document.activeElement?.textContent).toBe('Keep editing')
    act(() => { goBack() })
    expect(document.activeElement?.id).toBe('note')
    // Same for the button.
    act(() => { goBack() })
    click(button('Keep editing'))
    expect(document.activeElement?.id).toBe('note')
  })

  it('with nothing focused before the question (a tapped Back), Keep editing focuses the restored main action', () => {
    mount({ dirtyForm: true })
    openForm()
    ;(document.activeElement as HTMLElement | null)?.blur()
    act(() => { goBack() })
    click(button('Keep editing'))
    expect(document.activeElement?.id).toBe('save')
  })

  it('when closing removed the opener, focus goes to the returnFocus target', () => {
    vi.useFakeTimers()
    mount({ openerGoes: true })
    openForm()
    click(backBtn())
    act(() => { vi.runAllTimers() })
    expect($('#opener')).toBeNull()
    expect(document.activeElement?.id).toBe('row')
  })
})

describe('FormPage: one footer message at a time', () => {
  it('a page-level error hides while the discard question shows', () => {
    mount({ dirtyForm: true, error: 'Could not save. Try again' })
    openForm()
    expect($('.formpage__foot [role="alert"]')?.textContent).toBe('Could not save. Try again')
    click(backBtn())
    expect($('.formpage__foot [role="alert"]')).toBeNull()
    expect($('.expense__ask')).not.toBeNull()
  })
})

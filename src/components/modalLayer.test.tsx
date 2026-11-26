// @vitest-environment jsdom
import { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { Sheet } from './Sheet'
import { ScreenHeader } from './ScreenHeader'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: ReturnType<typeof createRoot> | null = null
let app: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  app?.remove()
  root = null
})

/** A tab with a list, a tab bar, an Undo bar, and a full screen that can open a sheet. Mirrors App.tsx's shape. */
function Page() {
  const [screen, setScreen] = useState(false)
  const [sheet, setSheet] = useState(false)
  return (
    <>
      <main id="main">
        <button id="open-screen" onClick={() => setScreen(true)}>Open</button>
        <ul id="list"><li>Row</li></ul>
        {screen && (
          <div className="screen" id="screen" role="dialog" aria-modal="true">
            <ScreenHeader title="Card" onBack={() => setScreen(false)} />
            <button id="open-sheet" onClick={() => setSheet(true)}>Sheet</button>
          </div>
        )}
      </main>
      <div id="nav" className="app__nav">tabs</div>
      <div id="snack" data-keep-live>undo</div>
      {sheet && <Sheet title="Pick" onClose={() => setSheet(false)}>body</Sheet>}
    </>
  )
}

const mount = () => {
  app = document.createElement('div')
  app.className = 'app'
  document.body.appendChild(app)
  root = createRoot(app)
  act(() => root!.render(<Page />))
}
const $ = (sel: string) => document.querySelector(sel) as HTMLElement
const click = (sel: string) => act(() => $(sel).click())
const dead = (sel: string) => $(sel).hasAttribute('inert') && $(sel).getAttribute('aria-hidden') === 'true'

describe('only the topmost overlay is live', () => {
  it('a full screen makes the list behind it inert and hidden, and closing gives it back', () => {
    mount()
    expect($('#list').closest('[inert]')).toBeNull()
    click('#open-screen')
    // The screen sits inside <main>, so its siblings (the button and the list) and main's siblings (tabs) are dead.
    expect(dead('#list')).toBe(true)
    expect(dead('#open-screen')).toBe(true)
    expect($('#nav').hasAttribute('inert')).toBe(false) // the tab bar stays live under a full screen (tabTap resets it)
    expect($('#screen').closest('[inert]')).toBeNull()
    expect($('#snack').hasAttribute('inert')).toBe(false)
    click('button[aria-label="Back"]')
    expect(document.querySelectorAll('[inert]').length).toBe(0)
    expect(document.querySelectorAll('[aria-hidden]').length).toBe(0)
  })

  it('a sheet over a screen: only the sheet is live; closing it wakes the screen, not the list', () => {
    mount()
    click('#open-screen')
    click('#open-sheet')
    expect(dead('#main')).toBe(true)
    expect(dead('#nav')).toBe(true)
    expect($('.sheet').closest('[inert]')).toBeNull()
    click('button[aria-label="Close Pick"]')
    expect($('#screen').closest('[inert]')).toBeNull()
    expect(dead('#list')).toBe(true)
    click('button[aria-label="Back"]')
    expect($('#list').closest('[inert]')).toBeNull()
  })

  it('focus returns to the opener when the sheet closes (the opener is live again by then)', () => {
    mount()
    click('#open-screen')
    const opener = $('#open-sheet')
    act(() => opener.focus())
    click('#open-sheet')
    act(() => $('button[aria-label="Close Pick"]').click())
    expect(document.activeElement).toBe(opener)
  })
})

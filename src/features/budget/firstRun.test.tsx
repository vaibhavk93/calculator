// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { dayKey, monthKey } from '../../lib/budget'
import { dayTitle } from '../../lib/dayView'
import { createAppStore, type AppStore } from '../../store/app'
import { defaultPersisted, sanitizeSettings } from '../../store/persistence'
import { DEFAULT_SETTINGS } from '../../store/types'
import { BudgetScreen } from './BudgetScreen'

/*
 * Flow 1, "Start once, ever" (docs/budget/16-flow1-screen-map.md): first-run Budget -> an optional monthly limit -> the first
 * expense -> the updated Budget home. These run the real screen, store and sheets; only the browser is jsdom.
 * Screen ids: F1-S01 first run, F1-S02 the limit, F1-S03 the first expense, F1-S04 the home after it, F1-B01 skip the limit.
 */

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }

let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  host = null
})

const makeStore = () => createAppStore(defaultPersisted(), { now: () => 1, newId: (() => { let n = 0; return () => `id${++n}` })() })
const mount = (store: AppStore) => {
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><BudgetScreen /></StoreProvider>))
}
const remount = (store: AppStore) => {
  act(() => root?.unmount())
  host?.remove()
  mount(store)
}
const text = () => document.body.textContent ?? ''
/** Home's entry rows (the month by day, F3-1), and today's day band, whose name reads the day's total. */
const rows = () => [...document.querySelectorAll<HTMLElement>('.budget__recent')]
const todayBand = () => document.querySelector<HTMLElement>(`button.homeday[aria-label^="${dayTitle(dayKey(new Date()))},"]`)
/** Clicks the last button called `name`: sheets are drawn after the screen, so the last one is the live one. */
const press = (name: string) =>
  act(() => {
    const all = [...document.querySelectorAll('button')].filter((b) => b.getAttribute('aria-label') === name || b.textContent?.trim() === name)
    if (all.length === 0) throw new Error(`No button called "${name}". Buttons: ${[...document.querySelectorAll('button')].map((b) => b.textContent?.trim()).join(' | ')}`)
    all[all.length - 1]!.click()
  })
/** Types the way a person does: React listens for the native input event. */
const type = (id: string, value: string) =>
  act(() => {
    const el = document.getElementById(id) as HTMLInputElement | null
    if (!el) throw new Error(`No field #${id}`)
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
const has = (name: string) => [...document.querySelectorAll('button')].some((b) => b.textContent?.trim() === name)
const today = () => new Date().toISOString().slice(0, 10)

describe('F1-S01: the first-run screen', () => {
  it('shows once to a new user, with both ways on and nothing it cannot know', () => {
    const store = makeStore()
    mount(store)
    const section = document.querySelector('section.firstrun')!
    expect(section).not.toBeNull()
    expect(section.querySelector('h2')?.textContent).toBe('Getting started')
    expect(has('Set a monthly limit')).toBe(true)
    expect(has('Just add an expense')).toBe(true)
    // The current step is marked in a way a screen reader gets, not only in bold.
    expect(section.querySelector('[aria-current="step"]')?.textContent).toContain('monthly limit')
    // No invented figures: nothing about what is left, no sample amounts.
    expect(text()).not.toMatch(/left to spend|₹\s?\d|a day/i)
    expect(store.getState().budget.expenses).toHaveLength(0)
  })

  it('is the only onboarding prompt while it shows: the "New here?" tip waits, then comes back', () => {
    const store = makeStore()
    mount(store)
    expect(text()).not.toContain('New here?')
    press('Just add an expense')
    press('Back')
    remount(store)
    expect(text()).toContain('New here?')
  })

  it('does not show to someone who already has entries', () => {
    const store = makeStore()
    store.getState().addExpense({ amount: '120', categoryId: null, mode: null, instrumentId: null, date: today(), note: 'Tea' })
    mount(store)
    expect(document.querySelector('section.firstrun')).toBeNull()
    expect(rows()).toHaveLength(1)
    expect(rows()[0]!.textContent).toContain('Tea')
    expect(rows()[0]!.textContent).toContain('120')
    expect(todayBand()?.getAttribute('aria-label')).toMatch(/, spent ₹120\. See this day$/)
  })

  it('does not show to someone who already set a limit', () => {
    const store = makeStore()
    store.getState().setOverallLimit('50000')
    mount(store)
    expect(document.querySelector('section.firstrun')).toBeNull()
  })

  it('treats a one-month "no limit" as a limit decision already made', () => {
    const store = makeStore()
    store.setState({ budget: { ...store.getState().budget, overallByMonth: { [monthKey(new Date())]: null } } })
    mount(store)
    expect(document.querySelector('section.firstrun')).toBeNull()
  })
})

describe('F1-B01: skip the limit', () => {
  it('opens the add sheet, is remembered, and never shows the first-run screen again', () => {
    const store = makeStore()
    mount(store)
    press('Just add an expense')
    expect(store.getState().settings.budgetStart).toBe('skipped')
    expect(document.getElementById('exp-amount')).not.toBeNull() // the add sheet is open
    // Close it without saving, then come back to Budget later: the ordinary home, not the first-run screen.
    press('Back')
    remount(store)
    expect(document.querySelector('section.firstrun')).toBeNull()
    expect(text()).toContain('No spending yet')
    expect(store.getState().budget.expenses).toHaveLength(0)
    expect(store.getState().budget.overall).toBeNull()
  })
})

describe('F1-S02: the monthly limit', () => {
  it('saves a valid limit, then goes straight on to the first expense', () => {
    const store = makeStore()
    mount(store)
    press('Set a monthly limit')
    expect(document.getElementById('overall-limit')).not.toBeNull()
    type('overall-limit', '60000')
    press('Save')
    expect(store.getState().budget.overall).toBe('60000')
    expect(store.getState().settings.budgetStart).toBe('limit')
    expect(document.getElementById('overall-limit')).toBeNull() // the limit sheet has gone
    expect(document.getElementById('exp-amount')).not.toBeNull() // the first expense is next
  })

  it('an empty save means "no limit": it goes on to the first expense and is recorded as skipping, not as a limit', () => {
    const store = makeStore()
    mount(store)
    press('Set a monthly limit')
    press('Save') // nothing typed
    expect(store.getState().budget.overall).toBeNull()
    expect(store.getState().settings.budgetStart).toBe('skipped')
    expect(document.getElementById('exp-amount')).not.toBeNull()
  })

  it('a limit for this month only counts as a limit', () => {
    const store = makeStore()
    mount(store)
    press('Set a monthly limit')
    act(() => {
      const only = [...document.querySelectorAll('button')].find((b) => /^Only /.test(b.textContent?.trim() ?? ''))
      if (!only) throw new Error('No "Only <month>" choice on the limit sheet')
      only.click()
    })
    type('overall-limit', '40000')
    press('Save')
    const b = store.getState().budget
    expect(b.overall).toBeNull() // not an every-month limit
    expect(b.overallByMonth?.[monthKey(new Date())]).toBe('40000') // this month's own limit
    expect(store.getState().settings.budgetStart).toBe('limit')
  })

  it('keeps the saved limit if the person leaves the add sheet without saving', () => {
    const store = makeStore()
    mount(store)
    press('Set a monthly limit')
    type('overall-limit', '60000')
    press('Save')
    press('Back')
    expect(store.getState().budget.overall).toBe('60000')
    expect(document.querySelector('section.firstrun')).toBeNull()
    // The ordinary empty home (F3-3) now shows the limit in the top figure, rather than asking for one.
    expect(text()).toContain('Nothing logged yet this month')
    expect(text()).toContain('60,000')
    expect(has('Set a monthly limit')).toBe(false)
  })

  it('rejects zero, says why, and saves nothing', () => {
    const store = makeStore()
    mount(store)
    press('Set a monthly limit')
    type('overall-limit', '0')
    press('Save')
    expect(store.getState().budget.overall).toBeNull()
    expect(store.getState().settings.budgetStart).toBeUndefined()
    expect(document.getElementById('overall-limit')).not.toBeNull() // still open, for a retry
    expect(document.querySelector('[role="alert"], .ffield__error')).not.toBeNull()
  })

  it('leaves the first-run screen as it was if the sheet is closed without saving', () => {
    const store = makeStore()
    mount(store)
    press('Set a monthly limit')
    press('Back')
    expect(store.getState().budget.overall).toBeNull()
    expect(store.getState().settings.budgetStart).toBeUndefined()
    expect(document.querySelector('section.firstrun')).not.toBeNull()
  })
})

describe('F1-S03 and F1-S04: the first expense and the home after it', () => {
  it('with no limit: stores the entry once and shows the spend, the count, and no false remaining amount', () => {
    const store = makeStore()
    mount(store)
    press('Just add an expense')
    type('exp-amount', '1200')
    type('exp-note', 'Blinkit')
    press('Add expense')
    const { expenses } = store.getState().budget
    expect(expenses).toHaveLength(1)
    expect(expenses[0]).toMatchObject({ amount: '1200', note: 'Blinkit', categoryId: null, deletedAt: null })
    expect(document.getElementById('exp-amount')).toBeNull() // back on the home
    expect(rows()).toHaveLength(1)
    expect(rows()[0]!.textContent).toContain('Blinkit')
    expect(rows()[0]!.textContent).toContain('1,200')
    expect(todayBand()?.getAttribute('aria-label')).toMatch(/, spent ₹1,200\. See this day$/)
    // No limit, so nothing may imply that a remaining amount or a pace is known.
    expect(text()).not.toMatch(/\bleft\b/i)
    expect(text()).not.toContain('Monthly limit')
    expect(text()).not.toContain('Pace for the rest')
    expect(text()).toContain('No limit set')
    expect(document.querySelector('button[aria-label="Set a monthly limit"]')).not.toBeNull() // the floating Limit button
  })

  it('with a limit: the remaining amount is the limit minus what was saved', () => {
    const store = makeStore()
    mount(store)
    press('Set a monthly limit')
    type('overall-limit', '60000')
    press('Save')
    type('exp-amount', '1200')
    press('Add expense')
    expect(store.getState().budget.expenses).toHaveLength(1)
    expect(text()).toContain('58,800 left')
    expect(rows()).toHaveLength(1)
    expect(rows()[0]!.textContent).toContain('1,200')
    expect(todayBand()?.getAttribute('aria-label')).toMatch(/, spent ₹1,200\. See this day$/)
  })

  it('an uncategorised first entry is allowed, and shown as uncategorised in the summary data', () => {
    const store = makeStore()
    mount(store)
    press('Just add an expense')
    type('exp-amount', '99')
    press('Add expense')
    expect(store.getState().budget.expenses[0]!.categoryId).toBeNull()
  })

  it('an invalid amount is explained field by field, keeps what was typed, and stores nothing', () => {
    const store = makeStore()
    mount(store)
    press('Just add an expense')
    type('exp-note', 'Blinkit')
    press('Add expense') // no amount
    expect(store.getState().budget.expenses).toHaveLength(0)
    expect(document.getElementById('exp-amount')).not.toBeNull() // the sheet stays open
    expect((document.getElementById('exp-note') as HTMLInputElement).value).toBe('Blinkit') // and keeps the note
    expect(document.getElementById('exp-amount-msg')?.textContent).toMatch(/above zero/i)
    expect(document.getElementById('exp-amount')?.getAttribute('aria-invalid')).toBe('true')
  })

  it('a refused save (the entry cap) keeps the form open and the typed values, and changes no totals', () => {
    const store = makeStore()
    const full = Array.from({ length: 20000 }, (_, i) => ({ id: `x${i}`, date: today(), amount: '1', categoryId: null, mode: null, instrumentId: null, note: '', deletedAt: null }))
    store.setState({ budget: { ...store.getState().budget, expenses: full }, settings: { ...DEFAULT_SETTINGS, budgetStart: 'skipped' } })
    mount(store)
    press('Add expense')
    type('exp-amount', '500')
    type('exp-note', 'One too many')
    press('Add expense')
    expect(store.getState().budget.expenses).toHaveLength(20000)
    expect(document.getElementById('exp-amount')).not.toBeNull()
    expect((document.getElementById('exp-note') as HTMLInputElement).value).toBe('One too many')
    expect(document.querySelector('[role="alert"], .ffield__error')?.textContent).toMatch(/up to/i)
  })

  it('stores the entry once even if Add is pressed twice before the sheet has gone', () => {
    const store = makeStore()
    mount(store)
    press('Just add an expense')
    type('exp-amount', '1200')
    act(() => {
      const adds = [...document.querySelectorAll('button')].filter((b) => b.textContent?.trim() === 'Add expense')
      const live = adds[adds.length - 1]!
      live.click()
      live.click()
    })
    expect(store.getState().budget.expenses).toHaveLength(1)
  })

  it('leaves a route to add another expense on the home', () => {
    const store = makeStore()
    mount(store)
    press('Just add an expense')
    type('exp-amount', '40')
    press('Add expense')
    expect(has('Add expense')).toBe(true)
  })
})

describe('data states: not read, empty, and unreadable are different things', () => {
  it('a month that was read and holds nothing says so, without a fabricated total', () => {
    const store = makeStore()
    store.setState({ settings: { ...DEFAULT_SETTINGS, budgetStart: 'skipped' } })
    mount(store)
    expect(text()).toContain('No spending yet')
  })

  it('unreadable data never says "No spending yet" and never offers to add (nothing added would be kept)', () => {
    const store = makeStore()
    store.setState({ storageProblem: 'unreadable' })
    mount(store)
    expect(text()).toContain('could not be read')
    expect(text()).not.toContain('No spending yet')
    expect(document.querySelector('section.firstrun')?.getAttribute('aria-labelledby')).toBe('unreadable-title')
    expect(has('Just add an expense')).toBe(false)
    expect(has('Set a monthly limit')).toBe(false)
    expect(has('Try again')).toBe(true)
  })

  it('damaged data points to Settings and the backup instead', () => {
    const store = makeStore()
    store.setState({ storageProblem: 'damaged' })
    mount(store)
    expect(text()).toContain('damaged')
    expect(has('Open Settings')).toBe(true)
    expect(text()).not.toContain('No spending yet')
  })

  it('a failed disk write after a good load is not "unreadable": the data on screen is real', () => {
    const store = makeStore()
    store.setState({ storageProblem: 'save-failed' })
    mount(store)
    expect(text()).not.toContain('could not be read')
  })
})

describe('the saved setting', () => {
  it('survives a save and a load, and anything else is dropped so old backups read as "not seen"', () => {
    expect(sanitizeSettings({ ...DEFAULT_SETTINGS, budgetStart: 'limit' }).budgetStart).toBe('limit')
    expect(sanitizeSettings({ ...DEFAULT_SETTINGS, budgetStart: 'skipped' }).budgetStart).toBe('skipped')
    expect(sanitizeSettings({ ...DEFAULT_SETTINGS, budgetStart: 'done' }).budgetStart).toBeUndefined()
    expect(sanitizeSettings({ ...DEFAULT_SETTINGS, budgetStart: 7 }).budgetStart).toBeUndefined()
    expect(sanitizeSettings({ ...DEFAULT_SETTINGS }).budgetStart).toBeUndefined()
    expect(sanitizeSettings(undefined).budgetStart).toBeUndefined()
  })
})

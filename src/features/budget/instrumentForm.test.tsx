// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { cardBillFor } from '../../lib/recurring'
import { createAppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { starterBudget } from '../../store/types'
import { InstrumentForm } from './InstrumentForm'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
Element.prototype.scrollTo ??= function () {}

let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = host = null
})
const mount = (id: string | null = null) => {
  let n = 0
  const store = createAppStore({ ...defaultPersisted(), budget: starterBudget() }, { now: () => new Date(2027, 0, 2, 9).getTime(), newId: () => `id${++n}` })
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><InstrumentForm id={id} initialKind="credit" onClose={() => {}} /></StoreProvider>))
  return store
}
const q = (sel: string) => document.querySelector<HTMLElement>(sel)
const button = (t: string) => [...document.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent?.trim() === t)
const click = (el: Element | null | undefined) => act(() => (el as HTMLElement).click())
const type = (sel: string, v: string) =>
  act(() => {
    const el = q(sel) as HTMLInputElement
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })

describe('Add a credit card page (R4-2)', () => {
  it('shows the plain name field and no card picker while no card is checked; no More details on Add', () => {
    mount()
    expect(q('#inst-name')).not.toBeNull()
    expect(q('#inst-card')).toBeNull()
    expect(document.body.textContent).not.toContain('More details')
    expect(q('#inst-openingOwed')).not.toBeNull()
  })
  it('the reminder chips appear with a due day, default 3 days, and saving turns the reminder on with that lead and stores the owed amount', () => {
    const store = mount()
    expect(q('#inst-lead')).toBeNull()
    type('#inst-name', 'Tata Neo')
    type('#inst-dueDay', '20')
    expect([...document.querySelectorAll('#inst-lead .chip')].map((c) => c.textContent)).toEqual(['On the day', '1 day', '3 days', '5 days'])
    expect(q('#inst-lead .chip[aria-pressed="true"]')?.textContent).toBe('3 days')
    click([...document.querySelectorAll('#inst-lead .chip')][1])
    type('#inst-openingOwed', '2500')
    click(button('Add'))
    const card = store.getState().budget.instruments.find((i) => i.name === 'Tata Neo')!
    expect(card.openingOwed).toBe('2500')
    expect(card.openingOwedOn).toBeTruthy()
    const bill = cardBillFor(store.getState().budget, card.id)!
    expect(store.getState().reminders.find((r) => r.cardId === bill.cardId)?.leadDays).toBe(1)
  })
  it('a day outside 1 to 31 is refused in words', () => {
    mount()
    type('#inst-name', 'X')
    type('#inst-dueDay', '32')
    click(button('Add'))
    expect(document.body.textContent).toContain('Enter a day from 1 to 31')
  })
})

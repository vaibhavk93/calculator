// @vitest-environment jsdom
/**
 * P2 item 5 (N20, N21, N22): Trash empties after TRASH_DAYS, and that is SAVED.
 *
 * The store always dropped old Trash in memory as it started, but nothing wrote it back, so storage (and the browser
 * checks, which read storage) kept the items until some other change. And an app left open for days never purged at all.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryStorage } from '../lib/storage'
import { bootStore } from './boot'
import { CURRENT_SCHEMA, STORAGE_KEY, loadPersisted } from './persistence'
import { purgeTrash } from './app'
import { DEFAULT_SETTINGS, type PersistedData, type SavedCard } from './types'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 10, 2, 4, 30) // 2 Nov 2026, 10:00 in India

const card = (id: string, deletedAt: number | null): SavedCard => ({
  id, title: id, kind: 'task', toolId: null, inputs: null, summary: '', amount: null, lines: [], note: '', tags: [], pinned: false,
  createdAt: NOW - 30 * DAY, updatedAt: NOW - 30 * DAY, deletedAt,
})
const data = (over: Partial<PersistedData>): PersistedData => ({
  schemaVersion: CURRENT_SCHEMA, settings: DEFAULT_SETTINGS, history: [], cards: [], reminders: [], memory: null,
  input: { expr: '', fresh: true }, budget: { overall: null, categories: [], instruments: [], expenses: [] }, ...over,
})
const reminder = (id: string, cardId: string) => ({ id, cardId, dueAt: NOW + DAY, repeat: 'none' as const, anchorDay: 3, leadDays: 0, done: false, history: [] })
const expense = (id: string, deletedAt: number | null) => ({ id, date: '2026-10-20', amount: '100', categoryId: null, mode: null, instrumentId: null, note: '', deletedAt })
const stored = (d: PersistedData) => createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(d) })

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})
afterEach(() => vi.useRealTimers())

describe('purgeTrash (the one rule)', () => {
  it('7 days or more goes, a minute short of 7 stays, and nothing changes means null', () => {
    const d = data({ cards: [card('old', NOW - 8 * DAY), card('edge', NOW - 7 * DAY), card('short', NOW - 7 * DAY + 60_000), card('live', null)] })
    expect(purgeTrash(d, NOW)?.cards.map((c) => c.id)).toEqual(['short', 'live'])
    expect(purgeTrash(data({ cards: [card('live', null), card('short', NOW - DAY)] }), NOW)).toBeNull()
  })

  it("takes a purged card's reminders, old budget entries and old holdings with it", () => {
    const d = data({
      cards: [card('old', NOW - 9 * DAY), card('live', null)],
      reminders: [reminder('r-old', 'old'), reminder('r-live', 'live')],
      budget: { overall: null, categories: [], instruments: [], expenses: [expense('e-old', NOW - 8 * DAY), expense('e-live', null)] },
      portfolio: [{ id: 'h-old', name: 'Old', kind: 'bank', deletedAt: NOW - 8 * DAY, values: [] }, { id: 'h-live', name: 'Live', kind: 'bank', deletedAt: null, values: [] }],
    })
    const out = purgeTrash(d, NOW)!
    expect(out.reminders.map((r) => r.id)).toEqual(['r-live'])
    expect(out.budget.expenses.map((e) => e.id)).toEqual(['e-live'])
    expect(out.portfolio?.map((h) => h.id)).toEqual(['h-live'])
  })
})

describe('the purge reaches storage', () => {
  it('N20/N22: what is purged at start is saved without waiting for another change', async () => {
    const storage = stored(data({ cards: [card('old', NOW - 8 * DAY), card('new', NOW - 6 * DAY)], reminders: [reminder('r', 'old')] }))
    await bootStore(storage)
    await vi.advanceTimersByTimeAsync(300)
    const back = await loadPersisted(storage)
    expect(back.cards.map((c) => c.id)).toEqual(['new'])
    expect(back.reminders).toEqual([])
  })

  it('nothing old enough: storage is not written at all', async () => {
    const raw = JSON.stringify(data({ cards: [card('new', NOW - 6 * DAY)] }))
    const storage = createMemoryStorage({ [STORAGE_KEY]: raw })
    const set = vi.spyOn(storage, 'set')
    await bootStore(storage)
    await vi.advanceTimersByTimeAsync(300)
    expect(set).not.toHaveBeenCalled()
  })

  it('an app left open: coming back to the front after the 7 days purges, and saves', async () => {
    const storage = stored(data({ cards: [card('c', NOW - 5 * DAY)] }))
    const { store } = await bootStore(storage)
    expect(store.getState().cards).toHaveLength(1)
    vi.setSystemTime(NOW + 3 * DAY)
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(store.getState().cards).toEqual([])
    await vi.advanceTimersByTimeAsync(300)
    expect((await loadPersisted(storage)).cards).toEqual([])
  })

  it('a file that could not be read is never written, purge or not (B-01)', async () => {
    const storage = createMemoryStorage({ [STORAGE_KEY]: '{not json' })
    const set = vi.spyOn(storage, 'set')
    await bootStore(storage)
    await vi.advanceTimersByTimeAsync(300)
    expect(set.mock.calls.filter(([k]) => k === STORAGE_KEY)).toEqual([])
  })
})

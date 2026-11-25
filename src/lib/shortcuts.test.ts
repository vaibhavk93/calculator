import { describe, expect, it } from 'vitest'
import { shortcutFromUrl } from './shortcuts'

describe('launcher shortcuts (Q9)', () => {
  it('reads the three shortcut links', () => {
    expect(shortcutFromUrl('vkcalc://shortcut/add-expense')).toBe('add-expense')
    expect(shortcutFromUrl('vkcalc://shortcut/new-note/')).toBe('new-note')
    expect(shortcutFromUrl('vkcalc://shortcut/due')).toBe('due')
  })
  it('ignores anything else', () => {
    for (const u of [null, undefined, '', 'vkcalc://shortcut/delete-all', 'https://evil.example/vkcalc://shortcut/due', 'vkcalc://shortcut/due?x=1']) expect(shortcutFromUrl(u)).toBeNull()
  })
})

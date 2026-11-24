/**
 * Test-only setup: give jsdom suites a working `localStorage`.
 *
 * Node 22+ ships its own experimental `globalThis.localStorage`, which stays `undefined` unless the
 * process was started with `--localstorage-file`. Vitest's jsdom environment copies jsdom's window
 * properties onto `globalThis` but skips every key `globalThis` already owns, so Node's dead getter
 * wins and `localStorage` is `undefined` inside a jsdom test. That silently takes out every
 * `typeof localStorage !== 'undefined'` branch in app code too (the currency-rates cache is one).
 * Seen on Node 26.13.1 with vitest 2.1.9 and jsdom 25.0.1; it is the environment, not the app.
 *
 * The shim's methods are defined on the environment's own `Storage.prototype`, so
 * `vi.spyOn(Storage.prototype, 'setItem')` still watches the real thing — that spy is what proves
 * the logger persists nothing. Index access (`localStorage.foo = 'x'`) is NOT emulated: use
 * getItem/setItem, as the app does.
 *
 * It installs nothing when `localStorage` already works, so a future Node or vitest that fixes this
 * takes over and this file steps aside.
 */

const bags = new WeakMap<object, Map<string, string>>()

function bag(self: object): Map<string, string> {
  let m = bags.get(self)
  if (!m) {
    m = new Map()
    bags.set(self, m)
  }
  return m
}

function install(): void {
  const g = globalThis as typeof globalThis & { Storage?: { prototype: object } }
  if (typeof g.window === 'undefined' || !g.Storage) return // a `node` environment suite: nothing to do
  if (typeof g.localStorage !== 'undefined') return // already working

  const value = (fn: (this: object, ...args: never[]) => unknown) => ({ value: fn, writable: true, configurable: true })
  Object.defineProperties(g.Storage.prototype, {
    getItem: value(function (this: object, ...args: never[]) {
      const v = bag(this).get(String(args[0]))
      return v === undefined ? null : v
    }),
    setItem: value(function (this: object, ...args: never[]) {
      bag(this).set(String(args[0]), String(args[1]))
    }),
    removeItem: value(function (this: object, ...args: never[]) {
      bag(this).delete(String(args[0]))
    }),
    clear: value(function (this: object) {
      bag(this).clear()
    }),
    key: value(function (this: object, ...args: never[]) {
      return [...bag(this).keys()][Number(args[0])] ?? null
    }),
    length: {
      get(this: object) {
        return bag(this).size
      },
      configurable: true,
    },
  })

  for (const name of ['localStorage', 'sessionStorage'] as const) {
    Object.defineProperty(g, name, { value: Object.create(g.Storage.prototype), writable: true, configurable: true })
  }
}

install()

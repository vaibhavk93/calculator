// Speed measurements (docs/rounds/R43-speed.md). Not a test: it asserts nothing and prints numbers.
//
//   node e2e/perf.mjs                         builds the current code into a temp folder and measures it
//   node e2e/perf.mjs --dist <dir>            measures an already built folder (to compare two builds)
//   options: --runs 5  --throttle 4  --sizes 5000,20000  --only startup,budget  --settle 2500  --out result.json
//
// What it measures, each as the median of --runs, with the CPU slowed --throttle times (Chrome's own throttling,
// a rough stand-in for a mid-range phone):
//   startup  a cold load at 360 px: first paint, the calculator keypad on screen, JS run until then, JS bytes fetched before it
//   budget   with --sizes entries (20,000 is the app's cap, MAX_EXPENSES): opening the Budget tab, Spending summary, a month
//            back, the Entries list, each search keystroke, each tick in select mode, a Day view, a day back, the Add sheet
// A step's time runs from the tap to the end of the frame that shows its result (layout and paint included).
import { chromium } from 'playwright-core'
import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname
const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : dflt
}
const RUNS = Number(arg('runs', '5'))
const THROTTLE = Number(arg('throttle', '4'))
const SIZES = arg('sizes', '5000,20000').split(',').map(Number)
const ONLY = arg('only', 'startup,budget').split(',')
const OUT = arg('out', null)
const SETTLE = Number(arg('settle', '2500'))

// ---- serve a build
let dist = arg('dist', null)
if (!dist) {
  dist = mkdtempSync(join(tmpdir(), 'calc-perf-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir'], { cwd: ROOT, stdio: 'ignore' })
}
const port = 4700 + Math.floor(Math.random() * 200)
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--outDir', dist, '--port', String(port), '--host', '127.0.0.1', '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
const url = `http://127.0.0.1:${port}/`
for (let i = 0; i < 60; i++) {
  try { if ((await fetch(url)).ok) break } catch { /* not up yet */ }
  await new Promise((r) => setTimeout(r, 250))
}
const browser = await chromium.launch({ channel: 'chrome', headless: true })

// ---- data: deterministic, shaped like a heavy user's phone after a few years (bank messages on, several cards)
function bigBudget(n, days) {
  let seed = 7
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  const cat = (id, name, limit = null, parentId = null) => ({ id, name, limit, parentId, deletedAt: null })
  const categories = [
    cat('c1', 'Food', '9000'), cat('c2', 'Groceries', '7000'), cat('c3', 'Travel', '5000'), cat('c4', 'Rent', '25000'), cat('c5', 'Bills'),
    cat('c6', 'Shopping', '6000'), cat('c7', 'Health'), cat('c8', 'Transport', '3000'), cat('c9', 'Loan EMI'), cat('c10', 'Savings'),
    cat('s1', 'Swiggy', '3000', 'c1'), cat('s2', 'Zomato', null, 'c1'), cat('s3', 'Goa trip', null, 'c3'), cat('s4', 'Amazon', '2500', 'c6'),
    cat('s5', 'Electricity', null, 'c5'), cat('s6', 'Metro', null, 'c8'),
  ]
  const instruments = [
    { id: 'i1', name: 'HDFC Savings', kind: 'bank', network: null, bank: 'HDFC Bank', last4: '1234', rewardNote: '', deletedAt: null },
    { id: 'i2', name: 'Axis Ace', kind: 'credit', network: 'visa', bank: 'Axis Bank', last4: '4321', rewardNote: '', statementDay: 5, dueDay: 25, creditLimit: '150000', deletedAt: null },
    { id: 'i3', name: 'SBI Debit', kind: 'debit', network: 'rupay', bank: 'SBI', last4: '7788', rewardNote: '', deletedAt: null },
    { id: 'i4', name: 'Paytm Wallet', kind: 'wallet', network: null, bank: '', last4: '', rewardNote: '', deletedAt: null },
  ]
  const SPENDS = [
    ['Swiggy', 's1', 'upi', 420], ['Zomato', 's2', 'upi', 510], ['Zepto', 'c2', 'upi', 860], ['DMart', 'c2', 'credit', 2400], ['Uber', 'c8', 'credit', 310],
    ['Metro', 's6', 'upi', 60], ['Electricity', 's5', 'upi', 2100], ['Amazon', 's4', 'credit', 1650], ['Myntra', 'c6', 'credit', 2300], ['Chai', 'c1', 'cash', 40],
    ['Apollo Pharmacy', 'c7', 'debit', 640], ['Petrol', 'c8', 'debit', 1500], ['Airtel', 'c5', 'upi', 699], ['Big Basket', 'c2', 'upi', 1800], ['IRCTC', 'c3', 'upi', 1250],
    ['Goa hotel', 's3', 'credit', 6200], ['Movie', 'c6', 'upi', 520], ['Auto', 'c8', 'cash', 90], ['Lunch', 'c1', 'upi', 260], ['', null, 'upi', 300],
  ]
  const expenses = []
  for (let k = 0; k < n; k++) {
    const d = new Date(Date.now() + 19_800_000 - Math.floor((k * days) / n) * 86_400_000).toISOString().slice(0, 10)
    const id = `e${k}`
    if (k % 151 === 7) { expenses.push({ id, date: d, amount: '85000.00', categoryId: null, mode: null, instrumentId: null, note: 'Salary', deletedAt: null, income: true }); continue }
    if (k % 211 === 11) { expenses.push({ id, date: d, amount: '18450.00', categoryId: null, mode: null, instrumentId: 'i2', note: '', deletedAt: null, settlement: 'cardBill' }); continue }
    const [note, categoryId, mode, base] = SPENDS[Math.floor(rnd() * SPENDS.length)]
    const instrumentId = mode === 'credit' ? 'i2' : mode === 'debit' ? 'i3' : mode === 'upi' ? (rnd() < 0.85 ? 'i1' : null) : null
    const e = { id, date: d, amount: (base * (0.5 + rnd() * 1.5)).toFixed(2), categoryId, mode, instrumentId, note, deletedAt: null }
    if (k % 97 === 5) e.refund = true
    else if (k % 23 === 3) e.auto = true
    expenses.push(e)
  }
  const inboxItem = (id, o) => ({ id, date: expenses[0].date, amount: '450.00', merchant: 'Swiggy', kind: 'spend', mode: 'upi', instrumentId: 'i1', last4: '1234', bank: 'HDFC Bank', categoryId: 'c1', why: 'You put Swiggy in Food twice', person: false, status: 'pending', at: Date.now(), ...o })
  return { overall: '60000', categories, instruments, expenses, inbox: [inboxItem('fp0001', {}), inboxItem('fp0002', { merchant: 'Rahul S', person: true, categoryId: null, why: '', amount: '1500.00' })], learned: [] }
}
const seed = (budget) => ({
  schemaVersion: 3,
  settings: { theme: 'dark', startupTab: 'calculate' },
  history: [], cards: [], reminders: [], memory: null, input: { expr: '', fresh: false },
  ...(budget ? { budget } : {}),
})

// ---- in-page helpers: find by selector and text, time a tap or a keystroke to the end of the next frame
const HELPERS = () => {
  const find = (sel, text) => {
    const els = [...document.querySelectorAll(sel)]
    return text == null ? els[0] ?? null : els.find((e) => e.textContent.includes(text)) ?? null
  }
  const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)))
  const waitFor = (sel, text, timeout = 15000) => new Promise((resolve, reject) => {
    if (find(sel, text)) return resolve()
    const mo = new MutationObserver(() => { if (find(sel, text)) { mo.disconnect(); clearTimeout(t); resolve() } })
    mo.observe(document, { childList: true, subtree: true, characterData: true, attributes: true })
    const t = setTimeout(() => { mo.disconnect(); reject(new Error(`timed out waiting for ${sel} ${text ?? ''}`)) }, timeout)
  })
  window.__perf = {
    find, frame, waitFor,
    async tap(sel, text, readySel, readyText, nth = 0) {
      const el = nth ? [...document.querySelectorAll(sel)].filter((e) => text == null || e.textContent.includes(text))[nth] : find(sel, text)
      if (!el) throw new Error(`no ${sel} ${text ?? ''}`)
      // A tab whose code had not arrived yet shows the loading placeholder (components/lazyWithPreload.tsx) for a moment: count those taps.
      let waited = false
      const seen = new MutationObserver(() => { if (document.querySelector('.screen-wait')) waited = true })
      seen.observe(document, { childList: true, subtree: true })
      const t0 = performance.now()
      el.click()
      if (readySel) await waitFor(readySel, readyText)
      await frame()
      const ms = performance.now() - t0
      seen.disconnect()
      if (waited) window.__waited = (window.__waited ?? 0) + 1
      return ms
    },
    async type(sel, ch) {
      const el = find(sel)
      if (!el) throw new Error(`no ${sel}`)
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
      const t0 = performance.now()
      set.call(el, el.value + ch)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      await frame()
      return performance.now() - t0
    },
  }
  // Startup: when the keypad first exists, and the end of the frame that shows it.
  const mo = new MutationObserver(() => {
    if (window.__keypadAt || !document.querySelector('.keypad')) return
    window.__keypadAt = performance.now()
    requestAnimationFrame(() => setTimeout(() => { window.__keypadPainted = performance.now() }, 0))
    mo.disconnect()
  })
  mo.observe(document, { childList: true, subtree: true })
}

async function open(data, { width = 360, height = 780 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'en-IN', timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce' })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(([d]) => {
    try { if (!localStorage.getItem('__seeded')) { localStorage.setItem('vkcalc.data', JSON.stringify(d)); localStorage.setItem('__seeded', '1') } } catch { /* ignore */ }
  }, [data])
  await page.addInitScript(HELPERS)
  const cdp = await context.newCDPSession(page)
  await cdp.send('Performance.enable')
  if (THROTTLE > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE })
  return { page, cdp, errors, close: () => context.close() }
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length === 0 ? NaN : s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2
}
const results = {}
const add = (key, v) => (results[key] ??= []).push(v)

async function startupRun(data) {
  const o = await open(data)
  await o.page.goto(url)
  await o.page.waitForFunction(() => window.__keypadPainted, null, { timeout: 30000 })
  const m = await o.page.evaluate(async () => {
    // The paint entry can arrive a little after the frame it describes.
    const fcp = await new Promise((resolve) => {
      new PerformanceObserver((list) => {
        const e = list.getEntries().find((x) => x.name === 'first-contentful-paint')
        if (e) resolve(e.startTime)
      }).observe({ type: 'paint', buffered: true })
      setTimeout(() => resolve(NaN), 3000)
    })
    const js =performance.getEntriesByType('resource').filter((r) => r.name.endsWith('.js') && r.responseEnd <= window.__keypadAt)
    const fonts = performance.getEntriesByType('resource').filter((r) => /\.woff2?$/.test(r.name))
    return { fcp, keypad: window.__keypadPainted, jsKB: js.reduce((t, r) => t + r.decodedBodySize, 0) / 1024, jsFiles: js.length, fontFiles: fonts.length }
  })
  const metrics = Object.fromEntries((await o.cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]))
  await o.close()
  return { ...m, scriptMs: metrics.ScriptDuration * 1000, heapMB: metrics.JSHeapUsedSize / 1048576 }
}

async function budgetRun(n) {
  const o = await open(seed(bigBudget(n, 1095)))
  const p = o.page
  await p.goto(url)
  await p.waitForFunction(() => window.__keypadPainted, null, { timeout: 60000 })
  // Let the launch settle (a lazy build fetches the other screens when the phone is idle), as a person would before tapping.
  await p.waitForTimeout(SETTLE)
  const step = async (name, fn) => add(`budget ${n}: ${name}`, await fn())
  const tap = (...a) => p.evaluate((a) => window.__perf.tap(...a), a)
  const type = (...a) => p.evaluate((a) => window.__perf.type(...a), a)
  await step('open Budget tab', () => tap('.tabbar .tab', 'Budget', '.budget__sum'))
  await step('open the Add sheet', () => tap('.budget__add .btn', 'Add expense', '.formpage'))
  await p.evaluate(() => window.__perf.find('.formpage [aria-label="Back"]').click())
  await p.waitForTimeout(300)
  await step('open More in Budget', () => tap('.budget__more .navrow', 'More in Budget', '.sheet'))
  await step('open Spending summary', () => tap('.sheet .navrow', 'Spending summary', '.sect__head', 'By category'))
  await step('summary: previous month', () => tap('.screen .spend__nav [aria-label="Previous month"]', null, null))
  await step('summary: next month', () => tap('.screen .spend__nav [aria-label="Next month"]', null, null))
  await step('switch to Entries', () => tap('.screen .seg__opt', 'Entries', 'section[aria-label="Entries"]'))
  await step('start select mode', () => tap('.screen .link-btn', 'Select entries', '.spend__bulk'))
  for (let i = 0; i < 4; i++) await step('tick one entry', () => tap('.screen [role="checkbox"]', null, null, null, i * 3))
  await p.evaluate(() => window.__perf.find('.spend__bulk .btn', 'Cancel').click())
  await p.waitForTimeout(200)
  for (const ch of 'swig') await step('search: one keystroke', () => type('.spend__search input', ch))
  await p.evaluate(() => { const el = window.__perf.find('.spend__search input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ''); el.dispatchEvent(new Event('input', { bubbles: true })) })
  await p.waitForTimeout(200)
  await step('open a Day view', () => tap('.screen .budget__day', null, '.screen[aria-label^="Day:"]'))
  for (let i = 0; i < 3; i++) await step('day view: previous day', () => tap('.screen[aria-label^="Day:"] [aria-label="Previous day"]', null, null))
  await step('close Day view', () => tap('.screen[aria-label^="Day:"] .screen__bar button', null, null))
  await step('close Spending summary', () => tap('.screen[aria-label="Spending summary"] .screen__bar button', null, null))
  await step('back to Calculate tab', () => tap('.tabbar .tab', 'Calculate', '.keypad'))
  await step('open Budget tab again', () => tap('.tabbar .tab', 'Budget', '.budget__sum'))
  add(`budget ${n}: taps that met the loading placeholder`, await p.evaluate(() => window.__waited ?? 0))
  if (o.errors.length) console.log('page errors:', o.errors.slice(0, 3))
  await o.close()
}

try {
  if (ONLY.includes('startup')) {
    for (let r = 0; r < RUNS; r++) {
      for (const [label, data] of [['no data', seed(null)], ['20,000 entries', seed(bigBudget(20000, 1095))]]) {
        const m = await startupRun(data)
        for (const [k, v] of Object.entries(m)) add(`startup (${label}): ${k}`, v)
      }
    }
  }
  if (ONLY.includes('budget')) for (const n of SIZES) for (let r = 0; r < RUNS; r++) await budgetRun(n)
} finally {
  await browser.close()
  server.kill()
}

const table = Object.entries(results).map(([k, xs]) => ({ step: k, median: Math.round(median(xs) * 10) / 10, min: Math.round(Math.min(...xs) * 10) / 10, max: Math.round(Math.max(...xs) * 10) / 10, n: xs.length }))
console.log(`CPU throttle ${THROTTLE}x, ${RUNS} runs, build: ${dist}`)
for (const r of table) console.log(`${String(r.median).padStart(8)}  (min ${r.min}, max ${r.max}, n ${r.n})  ${r.step}`)
if (OUT) writeFileSync(OUT, JSON.stringify({ throttle: THROTTLE, runs: RUNS, dist, table }, null, 2))

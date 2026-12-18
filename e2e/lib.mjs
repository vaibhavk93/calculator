// Shared helpers for the browser tests. Uses the Chrome already installed on this Mac (no download).
// Usage in a test file:
//   import { startApp, openApp, defaultData } from './lib.mjs'
//   const app = await startApp()                       // builds and serves the current code once
//   const { page, errors, close } = await openApp(app, { data: {...}, theme: 'light', font: 200 })
//   ... drive `page` with Playwright, then check `errors` (console errors and page errors) ...
//   await app.stop()
import { chromium } from 'playwright-core'
import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname

/** A port nothing is listening on right now, chosen by the system. */
const freePort = () =>
  new Promise((resolve, reject) => {
    const s = createServer()
    s.on('error', reject)
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address()
      s.close(() => resolve(port))
    })
  })

/**
 * Builds the app into a temp folder and serves it on a free port (or `port`, if given).
 *
 * The port used to be a random pick from 4200-4699. When that port was already taken (another session's suite, or a
 * preview server a crashed run left behind), our server exited at once (--strictPort) and the wait loop below got its
 * answer from the OTHER server: the whole suite then tested someone else's build and said nothing. Now the system picks
 * the port, the wait loop asks for a file only this build folder has, and if that never comes back this throws.
 */
export async function startApp({ port, build = true } = {}) {
  port ??= await freePort()
  const out = mkdtempSync(join(tmpdir(), 'calc-e2e-'))
  if (build) execFileSync('npx', ['vite', 'build', '--outDir', out, '--emptyOutDir'], { cwd: ROOT, stdio: 'ignore' })
  const token = `${process.pid}-${Date.now()}-${Math.random()}`
  writeFileSync(join(out, 'e2e-marker.txt'), token)
  // Run vite directly (not through npx) so server.kill() really stops it and no preview server is left behind.
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--outDir', out, '--port', String(port), '--host', '127.0.0.1', '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
  let exited = null
  server.on('exit', (code) => { exited = code ?? 'signal' })
  // A suite that throws before app.stop() must not leave its preview server running.
  process.on('exit', () => { if (exited === null) server.kill() })
  const url = `http://127.0.0.1:${port}/`
  let ours = false
  for (let i = 0; i < 60 && !ours && exited === null; i++) {
    // The preview answers any path with index.html, so only the exact token proves this is our server.
    try { ours = (await (await fetch(`${url}e2e-marker.txt`)).text()) === token } catch { /* not up yet */ }
    if (!ours) await new Promise((r) => setTimeout(r, 250))
  }
  if (!ours) {
    server.kill()
    throw new Error(`startApp: our preview server on port ${port} ${exited !== null ? `exited (${exited})` : 'never answered'}; nothing was tested`)
  }
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  return { url, browser, async stop() { await browser.close(); server.kill() } }
}

/** A new page at phone size with optional stored data (written before the app starts), theme and font scale. */
export async function openApp(app, { data = null, settings = {}, width = 360, height = 790, font = 100, theme = null, locale = 'en-IN', timezone = 'Asia/Kolkata', now = null, smsQueue = null } = {}) {
  // Every .screen slides in over 220ms (global.css); without this, a geometry check run right after
  // navigation can catch the entrance transform mid-flight and report a few pixels of fake sideways
  // overflow -- the app itself already turns this off via @media (prefers-reduced-motion: reduce).
  const context = await app.browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale, timezoneId: timezone, reducedMotion: 'reduce' })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text().slice(0, 300)}`) })
  const stored = data ?? { schemaVersion: 3, settings: { ...(theme ? { theme } : {}), ...settings }, history: [], cards: [], reminders: [], memory: null, input: { expr: '', fresh: false } }
  // smsQueue: { permission, messages } hands the app an in-memory phone-side SMS queue (src/main.tsx test hook) and exposes it as window.__smsQueue.
  await page.addInitScript(([d, f, fixed, q]) => {
    try { if (!localStorage.getItem('__seeded')) { localStorage.setItem('vkcalc.data', JSON.stringify(d)); if (q) localStorage.setItem('vkcalc.test.smsqueue', JSON.stringify(q)); localStorage.setItem('__seeded', '1') } } catch {}
    if (f !== 100) document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = f + '%' })
    if (fixed) { const T = fixed; const RealDate = Date; globalThis.Date = class extends RealDate { constructor(...a) { if (a.length === 0) super(T); else super(...a) } static now() { return T } } }
  }, [stored, font, now, smsQueue])
  await page.goto(app.url)
  await page.waitForSelector('.app', { timeout: 10000 })
  return { page, errors, context, async close() { await context.close() } }
}

/** Taps a tab by its label. */
/**
 * Waits until no lazily loaded screen is still on its placeholder. Tools, Notes, Due, Budget and Settings load on first
 * open (the speed work): a check made straight after the tap used to look at the grey placeholder rows and found no
 * "More in Budget", no "Spending summary" and so on (36 shell and most qa-cross failures, 2026-11-26).
 */
export const ready = (page) => page.waitForFunction(() => !document.querySelector('.screen-wait'), null, { timeout: 15000 })

/** Taps a tab by its label and waits for its screen to have loaded. */
export const tab = async (page, name) => {
  await page.locator('.tabbar .tab', { hasText: name }).click()
  await ready(page)
  // Tapping the tab you are on resets that screen in an effect (clears the Tools search, closes a card). Two frames let it
  // run, so text typed next is not wiped by it: T-100 typed "Loan EMI" and then found the search empty. A person cannot
  // type within a frame of the tap.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
}

/** Opens Settings (lazily loaded, with no placeholder) and waits for it. */
export const openSettings = async (page) => { await page.click('[aria-label=Settings]'); await page.locator('.screen[aria-label="Settings"]').waitFor() }

/** Presses calculator keys by their accessible names: '7', 'Add', 'Multiply', 'Equals', 'Clear'... */
export async function keys(page, ...names) { for (const n of names) await page.locator(`.key[aria-label="${n}"]`).click() }

/** Everything visible overflowing the viewport sideways, as a list of short descriptions. */
export const overflowing = (page) => page.evaluate(() => {
  const W = document.documentElement.clientWidth, out = []
  document.querySelectorAll('.app *').forEach((el) => {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) return
    if ((r.right > W + 1 || r.left < -1) && !el.closest('.sr-only')) out.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 30)} ${Math.round(r.left)}..${Math.round(r.right)}`)
  })
  return [...new Set(out)].slice(0, 8)
})

/** Reads stored app data (the same JSON the app saves). */
export const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('vkcalc.data') || 'null'))

// ---- Budget home, R3-2: the "More in Budget" row is gone. Its pages live behind the month chip (the month menu, a sheet) and the Summary pill.
/** Opens the month menu (the sheet behind the month chip, boards F3-13 and F3-14). */
export const openMonthMenu = async (page) => {
  await page.getByRole('button', { name: 'Choose month and limits' }).click()
  await page.locator('.sheet').waitFor()
}
/** Month menu tile for each page that used to be a row in "More in Budget". */
const MENU_TILE = {
  'Bills and subscriptions': 'Recurring',
  'Add from bank messages': 'Add from messages',
  'To review (bank messages)': 'Bank messages',
  'Bank message settings': 'Bank message settings',
  'Categories and cards': 'Limits',
  'Cards and accounts': 'Cards and accounts',
  Export: 'Export',
}
/**
 * Goes to a Budget page by the name it had in "More in Budget": 'Spending summary' is the Summary pill in the home's top figure,
 * the rest are tiles in the month menu ('Rules' is a row inside Categories and cards). Waits for nothing: the caller waits for its page.
 */
export const budgetGo = async (page, dest) => {
  if (dest === 'Spending summary') {
    await page.getByRole('button', { name: 'Summary', exact: true }).first().click()
    return
  }
  if (dest === 'Rules') {
    await budgetGo(page, 'Categories and cards')
    await page.locator('.screen[aria-label="Categories and cards"]').waitFor()
    await page.locator('button.tap-row', { hasText: 'Learned payees' }).first().click()
    return
  }
  await openMonthMenu(page)
  await page.locator('.sheet').getByRole('button', { name: new RegExp(`^${MENU_TILE[dest] ?? dest}`) }).first().click()
  // The Limits tile opens the Limits page (Step 7.1); categories and cards are one step on, from "Edit categories".
  if (dest === 'Categories and cards') await page.locator('.screen[aria-label="Limits"]').getByRole('button', { name: 'Edit categories', exact: true }).click()
}
/** Shifts Budget home's month by `delta` through the month menu (the home has no arrows now). */
export const shiftHomeMonth = async (page, delta) => {
  for (let i = 0; i < Math.abs(delta); i++) {
    await openMonthMenu(page)
    const cur = (await page.locator('.budget__month').first().innerText()).trim() // "Nov 2026"
    const t = new Date(`1 ${cur.replace('Sept', 'Sep')}`)
    const to = new Date(t.getFullYear(), t.getMonth() + Math.sign(delta), 1)
    const have = Number((await page.locator('.mmenu__yearnum').innerText()).trim())
    for (let y = have; y !== to.getFullYear(); y += Math.sign(to.getFullYear() - y)) await page.getByRole('button', { name: to.getFullYear() > y ? 'Next year' : 'Previous year' }).click()
    await page.locator('.sheet').getByRole('button', { name: new RegExp(`^${to.toLocaleString('en-US', { month: 'short' }).slice(0, 3)}[a-z]* ${to.getFullYear()}$`) }).click()
    await page.locator('.sheet').waitFor({ state: 'detached' })
  }
}

// The app says so when its own storage lets you down (components/StorageBanner.tsx, docs/EVOLUTION-PLAN.md D1/D2).
// Run: node e2e/storage-banner.test.mjs     Screenshots: e2e/shots/storage-banner-*.png (look at them).
import { startApp, openApp, keys, overflowing } from './lib.mjs'

let failed = 0
const check = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${msg}`); if (!cond) failed++ }
const shot = (page, name) => page.screenshot({ path: new URL(`./shots/storage-banner-${name}.png`, import.meta.url).pathname })
const banner = (page) => page.locator('.storage-banner')

const app = await startApp()
try {
  // A normal start: no banner.
  {
    const o = await openApp(app, {})
    check((await banner(o.page).count()) === 0, 'SB01 a good start shows no banner')
    await o.close()
  }

  // Damaged saved data: the app starts empty, says so, keeps a copy, and the notice can be closed.
  for (const [font, theme] of [[100, 'dark'], [100, 'light'], [200, 'dark']]) {
    const o = await openApp(app, { font, theme })
    // Planted before the app starts on reload (the app's own save on page exit would otherwise write good data over it).
    await o.page.addInitScript(() => { if (!sessionStorage.getItem('__planted')) { localStorage.setItem('vkcalc.data', '{"schemaVersion":3,'); sessionStorage.setItem('__planted', '1') } })
    await o.page.reload(); await o.page.waitForSelector('.app')
    const b = banner(o.page)
    check(await b.isVisible(), `SB02 damaged data: banner shown (${theme} ${font}%)`)
    check(/couldn't be read, so Calc started empty/.test(await b.innerText()), 'SB03 it says what happened in plain words')
    check(/Settings > Backup and export/.test(await b.innerText()), 'SB04 it names the real place to restore from')
    check(await o.page.evaluate(() => localStorage.getItem('vkcalc.data.bad')) === '{"schemaVersion":3,', 'SB05 the damaged text is kept aside')
    check((await overflowing(o.page)).length === 0, `SB06 no sideways overflow (${theme} ${font}%)`)
    // Every key reachable: the last row's "=" sits above the tab bar once scrolled to (and without scrolling at 100%).
    const eq = o.page.locator('.key[aria-label="Equals"]')
    await eq.scrollIntoViewIfNeeded()
    const eqBox = await eq.boundingBox()
    const tabTop = (await o.page.locator('.tabbar').boundingBox())?.y ?? 0
    check(eqBox !== null && eqBox.y + eqBox.height <= tabTop + 1, `SB07 the = key is above the tab bar, not under it (${theme} ${font}%)`)
    await shot(o.page, `damaged-${theme}-${font}`)
    await o.page.getByRole('button', { name: 'Close this notice' }).click()
    check((await b.count()) === 0, 'SB08 Close removes the notice')
    check(o.errors.length === 0, `SB09 no console errors ${o.errors.join('|')}`)
    await o.close()
  }

  // A refused save (phone full): shown after the next change, gone once a save works again.
  {
    const o = await openApp(app, {})
    await o.page.addInitScript(() => {
      const real = Storage.prototype.setItem
      Storage.prototype.setItem = function (k, v) {
        if (k === 'vkcalc.data' && localStorage.getItem('__fail') === '1') throw new DOMException('full', 'QuotaExceededError')
        return real.call(this, k, v)
      }
    })
    await o.page.evaluate(() => localStorage.setItem('__fail', '1'))
    await o.page.reload(); await o.page.waitForSelector('.app')
    check((await banner(o.page).count()) === 0, 'SB10 nothing shown before anything is saved')
    await keys(o.page, '7', 'Add', '8', 'Equals')
    await o.page.waitForTimeout(500)
    const b = banner(o.page)
    check(await b.isVisible(), 'SB11 a refused save is shown')
    check(/couldn't save your last change/.test(await b.innerText()), 'SB12 in plain words')
    check((await o.page.getByRole('button', { name: 'Close this notice' }).count()) === 0, 'SB13 it cannot be closed while saving still fails')
    await shot(o.page, 'save-failed')
    await o.page.evaluate(() => localStorage.setItem('__fail', '0'))
    await keys(o.page, 'Add', '1', 'Equals')
    await o.page.waitForTimeout(500)
    check((await b.count()) === 0, 'SB14 the next save that works removes it')
    await o.close()
  }
} finally {
  await app.stop()
}
console.log(failed ? `\n${failed} FAILED` : '\nall passed')
process.exit(failed ? 1 : 0)

// App lock and hide-in-recents (Q4) on the web build: there is no screen lock to ask, so the app must never trap anyone.
// The phone side (fingerprint prompt, blank card in recents, launcher shortcuts) is in docs/TESTING.md section 4.
// Run: node e2e/privacy-shortcuts.test.mjs
import { startApp, openApp } from './lib.mjs'

let failed = 0
const check = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${msg}`); if (!cond) failed++ }

const app = await startApp()
try {
  {
    const o = await openApp(app, { settings: { appLock: true } })
    const p = o.page
    await p.waitForTimeout(600)
    check((await p.locator('.lock').count()) === 0, 'PR01 with Lock Calc on but no screen lock to ask, the app opens')
    check(await p.locator('.key[aria-label="Equals"]').isVisible(), 'PR02 and is usable')
    check(/no screen lock/.test(await p.locator('body').innerText()), 'PR03 it says why it did not lock')
    check(o.errors.length === 0, `PR04 no console errors ${o.errors.join('|')}`)
    await o.close()
  }
  {
    const o = await openApp(app, {})
    const p = o.page
    await p.click('[aria-label=Settings]'); await p.waitForTimeout(200)
    check((await p.locator('section[aria-label="Privacy"]').count()) === 0, 'PR05 Privacy is phone only (nothing to lock on the web)')
    check((await p.locator('.lock').count()) === 0, 'PR06 off by default: no lock screen')
    await o.close()
  }
} finally {
  await app.stop()
}
console.log(failed ? `\n${failed} FAILED` : '\nall passed')
process.exit(failed ? 1 : 0)

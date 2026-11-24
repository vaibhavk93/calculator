// Typing over a select-all on the calculator (found 2026-11-24 while fixing the qa-tools harness):
//  - select all of "5+5", type "12": the answer showed 21. A lone number hides the line, the EMPTY box then reported a
//    cursor at 0, and that was taken as "before the 1".
//  - "12", select all, "7": gave 127, because select-all selected the empty hidden box, not the number.
// Run: node e2e/select-all.test.mjs
import { startApp, openApp } from './lib.mjs'

let failed = 0
const check = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${msg}`); if (!cond) failed++ }
const big = (p) => p.locator('.display__result').innerText()

const app = await startApp()
try {
  const o = await openApp(app, {})
  const p = o.page
  await p.locator('.display__expr').click()
  await p.keyboard.type('5+5')
  await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.type('12')
  check((await big(p)).trim() === '12', `SA01 select all of 5+5, type 12: shows 12 (got "${(await big(p)).trim()}")`)
  await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.type('7')
  check((await big(p)).trim() === '7', `SA02 12, select all, type 7: shows 7 (got "${(await big(p)).trim()}")`)
  await p.keyboard.type('+3')
  await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.type('40/8')
  await p.keyboard.press('Enter')
  check((await big(p)).trim() === '5', `SA03 7+3, select all, type 40/8 =: shows 5 (got "${(await big(p)).trim()}")`)
  check(o.errors.length === 0, `SA04 no console errors ${o.errors.join('|')}`)
  await o.close()
} finally {
  await app.stop()
}
console.log(failed ? `\n${failed} FAILED` : '\nall passed')
process.exit(failed ? 1 : 0)

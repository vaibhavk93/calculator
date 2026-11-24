// A tap right after typing must land where the finger is (EVOLUTION-PLAN, triage finding "lost tap").
// The field hint used to close on blur, so everything below jumped up ~40px between finger-down and finger-up and the
// tap hit nothing. This drives a real pointer: down and up at the SAME screen point, as a thumb does.
// Run: node e2e/tap-after-typing.test.mjs
import { startApp, openApp, tab } from './lib.mjs'

let failed = 0
const check = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${msg}`); if (!cond) failed++ }

async function openTool(page, title) {
  await tab(page, 'Tools')
  await page.locator('.tools__search input').fill(title)
  await page.locator('.navrow .navrow__label').filter({ hasText: new RegExp(`^\\s*${title}\\s*$`) }).first().click()
  await page.waitForSelector('.tool')
}

/** Finger down and up at one point (the centre of `locator` as it is NOW), like a thumb tap. */
async function thumbTap(page, locator) {
  const b = await locator.boundingBox()
  const x = b.x + b.width / 2
  const y = b.y + b.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.waitForTimeout(60)
  await page.mouse.up()
}

const app = await startApp()
try {
  for (const [w, h, font] of [[360, 780, 100], [412, 915, 100], [360, 780, 200]]) {
    const o = await openApp(app, { width: w, height: h, font })
    const p = o.page
    await openTool(p, 'Repayment schedule')
    // Type in the loan term (it has a hint), then tap the "Monthly" option just below without leaving the keyboard first.
    const term = p.locator('#f-tenure')
    await term.click()
    await term.fill('3')
    const monthly = p.getByRole('radio', { name: 'Monthly' })
    await monthly.scrollIntoViewIfNeeded()
    await thumbTap(p, monthly)
    await p.waitForTimeout(200)
    check(await monthly.isChecked(), `TAP01 typing then tapping Monthly selects it (${w}px ${font}%)`)
    // The hint of the field you typed in stays put after the tap (nothing moved under the finger).
    check(await p.locator('.field-row[data-hint] .field-hint').isVisible(), `TAP02 the term's hint is still open after the tap (nothing moved) (${w}px ${font}%)`)
    check(o.errors.length === 0, `TAP03 no console errors ${o.errors.join('|')}`)
    await o.close()
  }
  // The answer bar never sits on the box you are typing in (EVOLUTION-PLAN A1, seen in landscape on Loan EMI).
  {
    const o = await openApp(app, { width: 780, height: 360 })
    const p = o.page
    await openTool(p, 'Loan EMI')
    const rate = p.locator('#f-rate')
    await rate.scrollIntoViewIfNeeded()
    await rate.click()
    await p.waitForTimeout(200)
    const bar = p.locator('.answer')
    check((await bar.getAttribute('class'))?.includes('answer--idle') === true, 'BAR01 while typing, the answer bar is hidden')
    const r = await rate.boundingBox(); const b = await bar.boundingBox()
    await p.locator('.tool__form .field-label').first().click() // leave the box without typing
    await p.evaluate(() => document.activeElement?.blur?.())
    await p.waitForTimeout(200)
    check(r !== null && b !== null, 'BAR02 both boxes measured')
    check((await bar.getAttribute('class'))?.includes('answer--idle') === false, 'BAR03 after leaving the box, the bar is back (the answer is off screen in landscape)')
    await o.close()
  }
} finally {
  await app.stop()
}
console.log(failed ? `\n${failed} FAILED` : '\nall passed')
process.exit(failed ? 1 : 0)

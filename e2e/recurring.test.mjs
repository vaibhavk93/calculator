// Budget > month menu > Recurring: the page, the empty page, Add and Edit pages, Pause, Resume and Stop in place (Step 5.1, F7-1 to F10-7b).
// SHOTS=<dir> also writes screenshots (360 dark, 412 light, 360 at 200% font).
import { startApp, openApp, tab, overflowing, budgetGo } from './lib.mjs'
let pass = 0, fail = 0
const check = (n, ok, x = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${ok ? '' : String(x).slice(0, 300)}`) }
const now = new Date(2026, 11, 13, 12).getTime()
const inst = (o) => ({ rewardNote: '', deletedAt: null, network: null, bank: 'ICICI', last4: '9007', ...o })
const mk = (theme = 'dark') => ({
  schemaVersion: 3, settings: { theme }, history: [], cards: [], reminders: [], memory: null, input: { expr: '', fresh: false },
  budget: {
    overall: null,
    categories: [{ id: 'c1', name: 'Subscriptions', limit: null, parentId: null, deletedAt: null }, { id: 'c2', name: 'Bills', limit: null, parentId: null, deletedAt: null }],
    instruments: [inst({ id: 'cc1', name: 'Amazon Pay', kind: 'credit', network: 'visa', statementDay: 2, dueDay: 20 }), inst({ id: 'bk1', name: 'HDFC', bank: 'HDFC', last4: '4412', kind: 'bank' })],
    expenses: [{ id: 'x1', date: '2026-12-01', amount: '100', categoryId: 'c2', mode: 'cash', instrumentId: null, note: 'Tea', deletedAt: null }],
  },
})
const shots = process.env.SHOTS
const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }) }
const S = (page) => page.locator('.screen[aria-label="Recurring"]')
const toRecurring = async (page) => { await tab(page, 'Budget'); await budgetGo(page, 'Bills and subscriptions'); await S(page).waitFor() }
const fillForm = async (page, { amount, name, date, card }) => {
  if (amount) await page.locator('#bill-amount').fill(amount)
  if (name !== undefined) await page.locator('#bill-title').fill(name)
  if (date) await page.locator('#bill-date').fill(date)
  if (card) await page.getByRole('button', { name: card }).click()
}
const clickAdd = (page) => page.locator('.formpage').getByRole('button', { name: 'Add recurring bill' }).click()
const run = async (label, opts) => {
  const { page, errors, close } = await openApp(app, { data: mk(opts.theme), now, width: opts.width, height: 790, font: opts.font ?? 100 })
  const tag = `${opts.width}-${opts.theme}${opts.font ? '-' + opts.font : ''}`
  await toRecurring(page)
  let t = await S(page).innerText()
  check(`${label} empty page`, ['No recurring bills yet', 'Start with one', 'Tap one. It opens Add with the name filled in.', 'Add a recurring bill'].every((x) => t.includes(x)) && ['Rent', 'EMI', 'Netflix', 'Electricity', 'Insurance', 'Something else'].every((x) => t.includes(x)), t)
  check(`${label} empty page: no overflow`, (await overflowing(page)).length === 0, JSON.stringify(await overflowing(page)))
  await shot(page, `${tag}-1-empty`)

  // Add with errors first (from the footer button)
  await page.getByRole('button', { name: 'Add a recurring bill' }).click()
  await page.locator('#bill-title').waitFor()
  await page.locator('#bill-date').fill('2026-12-12')
  await clickAdd(page)
  let f = await page.locator('.formpage').innerText()
  check(`${label} errors in words`, ['Enter an amount', 'Give it a name', 'Choose today or a later date'].every((x) => f.includes(x)), f)
  await shot(page, `${tag}-2-add-errors`)
  await page.locator('.formpage').getByRole('button', { name: 'Back' }).first().click().catch(() => {})
  await page.waitForTimeout(300)
  if (await page.locator('.formpage').count()) { await page.getByRole('button', { name: 'Discard' }).click(); await page.waitForTimeout(300) }

  // Netflix from a chip
  await page.getByRole('button', { name: 'Netflix', exact: true }).click()
  await page.locator('#bill-title').waitFor()
  check(`${label} chip fills the name`, (await page.locator('#bill-title').inputValue()) === 'Netflix')
  await fillForm(page, { amount: '649', date: '2026-12-28', card: 'Amazon Pay ••9007' })
  await page.getByRole('radio', { name: 'After N payments' }).click()
  await page.locator('#bill-left').fill('12')
  f = await page.locator('.formpage').innerText()
  check(`${label} next entry and last payment`, f.includes('28 Dec · ₹649') && f.includes('Last payment 28 Nov 2027'), f)
  check(`${label} add form: no overflow`, (await overflowing(page)).length === 0, JSON.stringify(await overflowing(page)))
  await shot(page, `${tag}-3-add`)
  await clickAdd(page)
  await page.locator('.formpage').waitFor({ state: 'detached' })
  check(`${label} added snackbar`, (await page.locator('.snack').innerText()).includes('Added Netflix · next entry 28 Dec'))

  // Electricity: varies
  await page.getByRole('button', { name: 'Add a recurring bill' }).click()
  await fillForm(page, { amount: '2800', name: 'Electricity', date: '2026-12-22' })
  await page.getByRole('switch', { name: 'Amount changes each time' }).click()
  await clickAdd(page)
  await page.locator('.formpage').waitFor({ state: 'detached' })
  t = await S(page).innerText()
  check(`${label} list`, ['Planned this month', 'Coming up', 'In 15 days', 'Estimate', 'Amazon Pay card', '12 payments left', '₹0 added', '₹649 still to come'].every((x) => t.includes(x)) && t.indexOf('Electricity') < t.indexOf('Netflix'), t)
  check(`${label} list: no overflow`, (await overflowing(page)).length === 0, JSON.stringify(await overflowing(page)))
  await shot(page, `${tag}-4-list`)

  // Pause, Resume in place
  await S(page).locator('.rec__row', { hasText: 'Netflix' }).click()
  t = await S(page).innerText()
  check(`${label} panel`, t.includes('Every month on the 28th · Amazon Pay card'), t)
  await shot(page, `${tag}-5-open`)
  await S(page).getByRole('button', { name: 'Pause Netflix' }).click()
  t = await S(page).innerText()
  check(`${label} paused`, t.includes('Paused · was due 28 Dec') && t.includes('No reminder and no entry until you resume') && t.includes('₹0 still to come'), t)
  await shot(page, `${tag}-6-paused`)
  await S(page).getByRole('button', { name: 'Resume Netflix' }).click()
  t = await S(page).innerText()
  check(`${label} resumed`, t.includes('₹649 still to come') && (await page.locator('.snack').innerText()).includes('Resumed Netflix · next entry 28 Dec'), t)

  // Edit
  await S(page).getByRole('button', { name: 'Edit Netflix' }).click()
  await page.locator('#bill-amount').waitFor()
  f = await page.locator('.formpage').innerText()
  check(`${label} edit page`, f.includes('Edit recurring bill') && f.includes('Changes apply from the next entry. Entries already added stay.') && (await page.locator('#bill-amount').inputValue()) === '649', f)
  await shot(page, `${tag}-7-edit`)
  await page.locator('#bill-amount').fill('799')
  await page.locator('.formpage').getByRole('button', { name: 'Save', exact: true }).click()
  await page.locator('.formpage').waitFor({ state: 'detached' })
  check(`${label} edit saved`, (await S(page).innerText()).includes('₹799'))

  // Stop: asks first, then Undo
  await S(page).locator('.rec__row', { hasText: 'Netflix' }).click().catch(() => {})
  if (!(await S(page).getByRole('button', { name: 'Stop Netflix' }).count())) await S(page).locator('.rec__row', { hasText: 'Netflix' }).click()
  await S(page).getByRole('button', { name: 'Stop Netflix' }).click()
  t = await S(page).innerText()
  check(`${label} stop asks`, t.includes('Stop Netflix?') && t.includes('Its reminder and future entries stop. Entries already added stay.') && t.includes('Keep it'), t)
  await shot(page, `${tag}-8-stop-ask`)
  await S(page).getByRole('button', { name: 'Keep it' }).click()
  await S(page).getByRole('button', { name: 'Stop Netflix' }).click()
  await S(page).getByRole('button', { name: 'Stop', exact: true }).click()
  await page.waitForTimeout(500)
  t = await S(page).innerText()
  check(`${label} stopped`, !t.includes('Netflix') && (await page.locator('.snack').innerText()).includes('Stopped'), t)
  await shot(page, `${tag}-9-stopped`)
  await page.locator('.snack').getByRole('button', { name: 'Undo' }).click()
  await page.waitForTimeout(300)
  check(`${label} undo brings it back`, (await S(page).innerText()).includes('Netflix'))
  check(`${label} no console errors`, errors.length === 0, errors.join('|'))
  await close()
}
const app = await startApp()
try {
  await run('360 dark', { width: 360, theme: 'dark' })
  await run('412 light', { width: 412, theme: 'light' })
  await run('360 dark 200%', { width: 360, theme: 'dark', font: 200 })
  {
    // The way in from Paid with: See all recurring bills, and Back returns to Paid with.
    const { page, close } = await openApp(app, { data: mk(), now })
    await tab(page, 'Budget'); await budgetGo(page, 'Cards and accounts')
    await page.locator('.screen[aria-label="Paid with"]').waitFor()
    await page.getByRole('button', { name: /See all recurring bills/ }).click()
    await S(page).waitFor()
    check('way in from Paid with opens Recurring', true)
    await S(page).getByRole('button', { name: 'Back' }).first().click(); await page.waitForTimeout(300)
    check('Back returns to Paid with', (await page.locator('.screen[aria-label="Paid with"]').count()) === 1)
    await close()
  }
} finally { await app.stop() }
console.log(`${pass} pass, ${fail} fail`)
process.exit(fail ? 1 : 0)

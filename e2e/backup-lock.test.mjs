// Backup and export: locked backups (Q3), the newer-version warning on restore (Q10), the weekly backup row (Q2).
// Run: node e2e/backup-lock.test.mjs     Screenshots: e2e/shots/backup-*.png (look at them).
import { readFileSync } from 'node:fs'
import { startApp, openApp, stored, overflowing } from './lib.mjs'

let failed = 0
const check = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${msg}`); if (!cond) failed++ }
const shot = (page, name) => page.screenshot({ path: new URL(`./shots/backup-${name}.png`, import.meta.url).pathname })
const wait = (p, ms) => p.waitForTimeout(ms)
const card = (id, title) => ({ id, title, kind: 'text', toolId: null, inputs: null, summary: 'Keep this', amount: null, lines: [], note: 'Keep this', tags: [], pinned: false, createdAt: 1_763_000_000_000, updatedAt: 1_763_000_000_000, deletedAt: null })
const seed = { schemaVersion: 3, settings: {}, history: [], cards: [card('n1', 'Locker number')], reminders: [], memory: null, input: { expr: '', fresh: false }, budget: { overall: null, categories: [], instruments: [], expenses: [] } }

async function backupScreen(p) {
  await p.click('[aria-label=Settings]'); await wait(p, 150)
  await p.getByText('Backup and export', { exact: true }).first().click(); await wait(p, 150)
}
const upload = (p, name, text) => p.setInputFiles('input[type=file]', { name, mimeType: 'application/json', buffer: Buffer.from(text) })

const app = await startApp()
try {
  for (const [font, theme] of [[100, 'dark'], [200, 'light']]) {
    const o = await openApp(app, { data: seed, font, theme })
    const p = o.page
    await backupScreen(p)
    check(await p.getByRole('switch', { name: 'Weekly backup on this phone' }).isVisible(), `BK01 the weekly backup switch is there (${theme} ${font}%)`)
    check((await p.getByRole('switch', { name: 'Weekly backup on this phone' }).getAttribute('aria-checked')) === 'true', 'BK02 it is on by default')
    check(/keeps the last 3/.test(await p.locator('.screen[aria-label="Backup and export"] .screen__body').innerText()), 'BK03 it says how many it keeps')

    // Locking: too short, then not matching, then saved.
    await p.getByText('Export a locked backup').click()
    await p.locator('#bk-pass').fill('short')
    await p.getByRole('button', { name: 'Save locked backup' }).click()
    check(await p.getByText('Use at least 8 characters.').isVisible(), 'BK04 a short passphrase is refused in words')
    await p.locator('#bk-pass').fill('mango season 2026')
    await p.locator('#bk-pass2').fill('mango season 2025')
    await p.getByRole('button', { name: 'Save locked backup' }).click()
    check(await p.getByText("The two don't match").isVisible(), 'BK05 a typo in the second box is caught')
    check((await overflowing(p)).length === 0, `BK06 the sheet has no sideways overflow (${theme} ${font}%)`)
    await shot(p, `lock-sheet-${theme}-${font}`)
    await p.locator('#bk-pass2').fill('mango season 2026')
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.getByRole('button', { name: 'Save locked backup' }).click()])
    const text = readFileSync(await dl.path(), 'utf8')
    check(/-locked\.json$/.test(dl.suggestedFilename()), `BK07 the file name says it is locked (${dl.suggestedFilename()})`)
    check((await stored(p)).cards.length === 1, 'BK07b the seeded note loaded (so BK08 means something)')
    check(!text.includes('Locker number') && JSON.parse(text).kind === 'vkcalc-backup-locked', 'BK08 the note is not readable in the file')
    await wait(p, 800)
    check((await stored(p)).settings.lastBackupAt > 0, 'BK09 a locked backup counts as a backup (the reminder stops)')

    // Restoring it: wrong passphrase, then right.
    await upload(p, dl.suggestedFilename(), text)
    await wait(p, 200)
    check(await p.getByRole('heading', { name: 'Open a locked backup' }).isVisible(), 'BK10 choosing a locked file asks for the passphrase')
    await p.locator('#bk-pass').fill('mango season 2025')
    await p.getByRole('button', { name: 'Open', exact: true }).click()
    await p.getByText("That passphrase doesn't open this backup").waitFor({ timeout: 15000 })
    check(true, 'BK11 a wrong passphrase says so')
    await shot(p, `unlock-wrong-${theme}-${font}`)
    await p.locator('#bk-pass').fill('mango season 2026')
    await p.getByRole('button', { name: 'Open', exact: true }).click()
    await p.getByRole('button', { name: 'Replace everything' }).waitFor({ timeout: 15000 })
    const conf = await p.locator('.confirm').innerText()
    check(/notes and lists \(1\)/.test(conf), 'BK12 the right one reaches the usual confirm, with the counts ' + conf.slice(0, 200))
    check((await p.locator('.confirm [role=alert]').count()) === 0, 'BK13 no newer-version warning for this version\'s own file')
    await p.getByRole('button', { name: 'Cancel' }).click()

    // A backup from a newer Calc: still restorable, with a warning first.
    const newer = JSON.stringify({ kind: 'vkcalc-backup', schemaVersion: 99, exportedAt: '2027-01-01T00:00:00.000Z', app: 'Calc', data: { ...seed, schemaVersion: 99, future: { x: 1 } } })
    await upload(p, 'newer.json', newer)
    await wait(p, 200)
    const warn = p.locator('.confirm [role=alert]')
    check(await warn.isVisible(), 'BK14 a newer backup shows a warning before restoring')
    check(/newer version of Calc/.test(await warn.innerText()) && /left out/.test(await warn.innerText()), 'BK15 it says what will be lost, in words')
    await shot(p, `newer-${theme}-${font}`)
    await p.getByRole('button', { name: 'Replace everything' }).click()
    await wait(p, 300)
    check(/Restored/.test(await p.locator('.screen[aria-label="Backup and export"] .screen__body').innerText()), 'BK16 it still restores')

    // A huge file is refused from its size alone.
    await upload(p, 'big.json', 'x'.repeat(25 * 1024 * 1024 + 10))
    await p.getByText('That file is too large to be a Calc backup.').waitFor({ timeout: 10000 })
    check(true, 'BK17 a too-large file is refused')

    // The switch turns it off and the choice is kept.
    await p.getByRole('switch', { name: 'Weekly backup on this phone' }).click()
    await wait(p, 300)
    check((await stored(p)).settings.autoBackup === false, 'BK18 turning it off is saved')
    check(o.errors.length === 0, `BK19 no console errors ${o.errors.join('|')}`)
    await o.close()
  }
} finally {
  await app.stop()
}
console.log(failed ? `\n${failed} FAILED` : '\nall passed')
process.exit(failed ? 1 : 0)

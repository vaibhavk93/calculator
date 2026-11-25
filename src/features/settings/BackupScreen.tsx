import { useRef, useState } from 'react'
import { Icon } from '../../components/Icon'
import { ScreenHeader } from '../../components/ScreenHeader'
import { Sheet } from '../../components/Sheet'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { useBackHandler } from '../../components/useBackHandler'
import { FormField } from '../../components/FormField'
import { AUTO_KEEP, autoBackupWords } from '../../lib/autoBackup'
import { saveBackupFile } from '../../lib/backupFile'
import { isLockedBackup, lockBackup, passphraseProblem, unlockBackup } from '../../lib/backupCrypto'
import { DATE_LOCALE } from '../../lib/dateLocale'
import { plural } from '../../lib/format'
import { moduleOn } from '../../lib/modules'
import { exportableCards, notesExportText } from '../../lib/notes'
import { backupFilename, backupTooLarge, buildBackup, parseBackup, TOO_LARGE } from '../../store/backup'
import type { PersistedData } from '../../store/types'
import { ExportSheet } from '../budget/ExportSheet'
import { Row, Toggle } from './controls'

type Backup =
  | { state: 'idle' }
  | { state: 'confirm'; data: PersistedData; exportedAt: string | null; newer: boolean }
  | { state: 'done'; text: string }
  | { state: 'error'; text: string }

/** Settings > Backup and export: save a backup file, save expenses as a spreadsheet, or restore a backup. A full screen with a visible Back. */
export function BackupScreen({ onBack }: { onBack: () => void }) {
  useBackHandler(true, onBack)
  const store = useAppStore()
  const update = useApp((x) => x.updateSettings)
  const showLinkSnack = useApp((x) => x.showLinkSnack)
  const toast = useApp((x) => x.toast)
  const notesOn = useApp((x) => moduleOn(x.settings, 'notes'))
  const budgetOn = useApp((x) => moduleOn(x.settings, 'budget'))

  const fileRef = useRef<HTMLInputElement>(null)
  const [backup, setBackup] = useState<Backup>({ state: 'idle' })
  const [exportCsv, setExportCsv] = useState(false)
  // Asks before the first save creates the Calc folder in Downloads. Resolves true to go ahead.
  const [folderAsk, setFolderAsk] = useState<((ok: boolean) => void) | null>(null)
  // The passphrase sheet: 'lock' when saving a locked backup, or the locked file's text while asking to open it.
  const [pass, setPass] = useState<{ mode: 'lock' } | { mode: 'unlock'; text: string } | null>(null)
  const auto = useApp((x) => x.settings.autoBackup)
  const autoAt = useApp((x) => x.settings.lastAutoBackupAt)

  // `toast`, not `showNotice`: a notice only draws on the Calculate tab, and this screen is never on it.
  const exportBackup = async (passphrase?: string) => {
    const plain = buildBackup(store.getState().snapshot())
    const text = passphrase ? await lockBackup(plain, passphrase) : plain
    const name = passphrase ? backupFilename().replace(/\.json$/, '-locked.json') : backupFilename()
    const r = await saveBackupFile(name, text, () => new Promise<boolean>((resolve) => setFolderAsk(() => resolve)))
    setFolderAsk(null)
    if (r.ok) update({ lastBackupAt: Date.now() })
    const what = passphrase ? 'Locked backup' : 'Backup'
    if (r.ok && r.open) showLinkSnack(`${what} saved to ${r.where}`, { label: 'Open folder', run: () => void r.open!() })
    else if (r.ok) toast(`${what} saved to ${r.where}`)
    else if (r.reason === 'failed') toast(r.message)
    else toast('No backup was made')
  }

  // All notes, lists and saved calculations as one plain text file, the same way a backup is saved.
  const exportNotes = async () => {
    const { cards, settings } = store.getState()
    if (exportableCards(cards).length === 0) return toast('There are no notes to export yet')
    const now = new Date()
    const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const text = notesExportText(cards, { system: settings.numberSystem, decimals: settings.decimals }, now.getTime())
    const r = await saveBackupFile(`calc-notes-${day}.txt`, text, () => new Promise<boolean>((resolve) => setFolderAsk(() => resolve)), 'text/plain')
    setFolderAsk(null)
    if (r.ok && r.open) showLinkSnack(`Notes saved to ${r.where}`, { label: 'Open folder', run: () => void r.open!() })
    else if (r.ok) toast(`Notes saved to ${r.where}`)
    else if (r.reason === 'failed') toast(r.message)
    else toast('No file was made')
  }

  const showParsed = (text: string) => {
    const parsed = parseBackup(text)
    setBackup(parsed.ok ? { state: 'confirm', data: parsed.data, exportedAt: parsed.exportedAt, newer: parsed.newer } : { state: 'error', text: parsed.message })
  }

  const chooseFile = async (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = ''
    if (!file) return
    // The size first: a huge wrong file is refused before it is read into memory.
    if (backupTooLarge(file.size)) return setBackup({ state: 'error', text: TOO_LARGE })
    const text = await file.text()
    if (isLockedBackup(text)) {
      setBackup({ state: 'idle' })
      return setPass({ mode: 'unlock', text })
    }
    showParsed(text)
  }

  const restore = (data: PersistedData) => {
    store.getState().restore(data)
    setBackup({ state: 'done', text: `Restored ${plural(data.history.length, 'calculation', 'calculations')}, ${plural(data.cards.length, 'note or list', 'notes and lists')}, ${plural(data.reminders.length, 'reminder', 'reminders')} and ${plural(data.budget.expenses.length, 'budget entry', 'budget entries')}.` })
  }

  const row = (label: string, hint: string, onClick: () => void) => (
    <button type="button" className="row row--button tap-row" onClick={onClick}>
      <span className="row__text">
        <span className="row__label">{label}</span>
        <span className="row__hint">{hint}</span>
      </span>
      <Icon name="chevron" size={18} className="tap-row__chev" />
    </button>
  )

  return (
    <div className="screen" role="dialog" aria-modal="true" aria-label="Backup and export">
      <ScreenHeader title="Backup and export" onBack={onBack} />
      <div className="screen__body">
        <section className="sect sect--settings" aria-label="Backup">
          <h2 className="sect__head">Backup</h2>
          <div className="settings__panel">
          {row('Export a backup', 'Budget, notes, reminders, history and settings in one file', () => void exportBackup())}
          {row('Export a locked backup', 'The same file, opened only with a passphrase you choose', () => setPass({ mode: 'lock' }))}
          {notesOn && row('Export notes', 'Notes, lists and saved calculations as a text file. To-dos are in the full backup', () => void exportNotes())}
          {row('Restore from a backup', 'Replaces what is on this phone now', () => fileRef.current?.click())}
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Choose a backup file" tabIndex={-1} onChange={(e) => void chooseFile(e.target.files?.[0])} />
          </div>
        </section>


        {backup.state === 'confirm' && (
          <div className="confirm" style={{ margin: '16px 16px 0' }}>
            <p>
              Replace <strong>everything</strong> on this phone with the backup
              {backup.exportedAt ? ` from ${new Date(backup.exportedAt).toLocaleDateString(DATE_LOCALE)}` : ''}? That means your calculations ({backup.data.history.length}), notes and lists ({backup.data.cards.length}), reminders ({backup.data.reminders.length}),
              budget entries ({backup.data.budget.expenses.length}) and settings. What is on this phone now is lost. Save a backup of it first if you want to keep it.
            </p>
            {backup.newer && (
              <p role="alert">
                This backup was made by a newer version of Calc. Anything this version doesn't know about is left out. To keep all of it, update Calc
                first, then restore.
              </p>
            )}
            <div className="confirm__actions">
              <button type="button" className="btn" onClick={() => setBackup({ state: 'idle' })}>
                Cancel
              </button>
              <button type="button" className="btn" onClick={() => void exportBackup()}>
                Back up this phone first
              </button>
              <button type="button" className="btn btn--primary" onClick={() => restore(backup.data)}>
                Replace everything
              </button>
            </div>
          </div>
        )}
        {(backup.state === 'done' || backup.state === 'error') && (
          <p className="note" role="status" data-tone={backup.state === 'error' ? 'error' : undefined}>
            {backup.text}
          </p>
        )}

        <section className="sect sect--settings" aria-label="Automatic backup">
          <h2 className="sect__head">Automatic backup</h2>
          <div className="settings__panel">
            <Row
              label="Weekly backup on this phone"
              hint={`Saves a backup in Download/Calc once a week and keeps the last ${AUTO_KEEP}. It stays on this phone, so still export one somewhere else now and then. ${auto ? autoBackupWords(autoAt, Date.now()) + '.' : 'Off.'}`}
            >
              <Toggle label="Weekly backup on this phone" checked={auto} onChange={(v) => update({ autoBackup: v })} />
            </Row>
          </div>
        </section>

        {budgetOn && (
          <section className="sect sect--settings" aria-label="Export">
            <h2 className="sect__head">Export</h2>
            <div className="settings__panel">{row('Export expenses', 'Budget entries as a spreadsheet file (CSV)', () => setExportCsv(true))}</div>
          </section>
        )}
      </div>
      {exportCsv && <ExportSheet onClose={() => setExportCsv(false)} />}
      {pass && (
        <PassphraseSheet
          mode={pass.mode}
          onClose={() => setPass(null)}
          onDone={async (p) => {
            if (pass.mode === 'lock') {
              setPass(null)
              await exportBackup(p)
              return null
            }
            const r = await unlockBackup(pass.text, p)
            if (!r.ok) return r.message
            setPass(null)
            showParsed(r.text)
            return null
          }}
        />
      )}
      {folderAsk && (
        <Sheet
          title="Make a Calc folder?"
          onClose={() => folderAsk(false)}
          footer={
            <>
              <button type="button" className="btn btn--primary" onClick={() => folderAsk(true)}>Create folder and save</button>
              <button type="button" className="btn" onClick={() => folderAsk(false)}>Not now</button>
            </>
          }
        >
          <p className="note" style={{ margin: 0 }}>
            Backups are kept together in a <strong>Calc</strong> folder inside your Downloads, so they do not get lost among other files.
            It does not exist yet.
          </p>
        </Sheet>
      )}
    </div>
  )
}

/**
 * Asks for a passphrase: twice when locking a backup (a typo would lose the file for good), once when opening one.
 * `onDone` returns an error in words, or null when it went through.
 */
function PassphraseSheet({ mode, onClose, onDone }: { mode: 'lock' | 'unlock'; onClose: () => void; onDone: (p: string) => Promise<string | null> }) {
  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')
  const [err, setErr] = useState<{ p1?: string; p2?: string }>({})
  const [busy, setBusy] = useState(false)
  const lock = mode === 'lock'
  const submit = async () => {
    if (busy) return
    if (lock) {
      const weak = passphraseProblem(p1)
      if (weak) return setErr({ p1: weak })
      if (p1 !== p2) return setErr({ p2: "The two don't match. Type the same passphrase twice." })
    } else if (p1 === '') return setErr({ p1: 'Type the passphrase this backup was saved with.' })
    setErr({})
    setBusy(true)
    const problem = await onDone(p1)
    setBusy(false)
    if (problem) setErr({ p1: problem })
  }
  return (
    <Sheet
      title={lock ? 'Lock the backup' : 'Open a locked backup'}
      onClose={onClose}
      footer={
        <button type="button" className="btn btn--primary" disabled={busy} onClick={() => void submit()}>
          {busy ? (lock ? 'Saving…' : 'Opening…') : lock ? 'Save locked backup' : 'Open'}
        </button>
      }
    >
      <form className="save" onSubmit={(e) => { e.preventDefault(); void submit() }}>
        {lock && (
          <p className="note" style={{ margin: 0 }}>
            Anyone who gets this file needs the passphrase to read it. <strong>If you forget it, the file can't be opened</strong>: Calc can't recover it.
            Keep it in your password manager.
          </p>
        )}
        <div className="save__card">
          <FormField label="Passphrase" htmlFor="bk-pass" required error={err.p1} hint={lock ? 'At least 8 characters. A short sentence is easy to remember.' : undefined}>
            <input
              id="bk-pass"
              className="field"
              type="password"
              autoComplete={lock ? 'new-password' : 'current-password'}
              value={p1}
              aria-required="true"
              aria-invalid={err.p1 ? true : undefined}
              aria-describedby="bk-pass-msg"
              onChange={(e) => setP1(e.target.value)}
            />
          </FormField>
          {lock && (
            <FormField label="Passphrase again" htmlFor="bk-pass2" required error={err.p2}>
              <input
                id="bk-pass2"
                className="field"
                type="password"
                autoComplete="new-password"
                value={p2}
                aria-required="true"
                aria-invalid={err.p2 ? true : undefined}
                aria-describedby={err.p2 ? 'bk-pass2-msg' : undefined}
                onChange={(e) => setP2(e.target.value)}
              />
            </FormField>
          )}
        </div>
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </Sheet>
  )
}

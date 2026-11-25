import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// A native API used without its permission fails only on a phone, and quietly: Lock Calc could never be turned on
// because USE_BIOMETRIC was missing (found on the phone 2026-11-25; Android threw SecurityException, the app said
// "the phone did not confirm it was you"). Each native API the Java code calls must have its permission declared.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const JAVA = join(ROOT, 'android/app/src/main/java/com/vaibhavkumawat/vkcalc')
const manifest = readFileSync(join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8')
const java = readdirSync(JAVA).filter((f) => f.endsWith('.java')).map((f) => readFileSync(join(JAVA, f), 'utf8')).join('\n')

const NEEDS: { api: RegExp; permission: string }[] = [
  { api: /\bBiometricPrompt\b/, permission: 'android.permission.USE_BIOMETRIC' },
  { api: /Telephony\.Sms\.Inbox|content:\/\/sms/, permission: 'android.permission.READ_SMS' },
  { api: /SMS_RECEIVED/, permission: 'android.permission.RECEIVE_SMS' },
]

describe('Android manifest declares what the native code uses', () => {
  it.each(NEEDS)('$permission', ({ api, permission }) => {
    if (!api.test(java)) return
    expect(manifest).toContain(`<uses-permission android:name="${permission}" />`)
  })
  it('the native lock is really there (so the check above is not vacuous)', () => {
    expect(java).toMatch(/\bBiometricPrompt\b/)
  })
})

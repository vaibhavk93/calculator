/** Every date the app shows is formatted for India, whatever language the phone is set to (owner decision, 2026-11-04). */
export const DATE_LOCALE = 'en-IN'

const formats = new Map<string, Intl.DateTimeFormat>()

/**
 * A date formatter for DATE_LOCALE, made once per set of options and kept. Building an Intl.DateTimeFormat costs far
 * more than using one; a list of 1,000 day headings used to build 2,000 of them on every render.
 */
export function dateFormat(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify(options)
  let f = formats.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat(DATE_LOCALE, options)
    formats.set(key, f)
  }
  return f
}

import type { ElementType, HTMLAttributes, ReactNode } from 'react'

/**
 * A named section: a heading (with an optional count) and a hairline-grouped list under it. Same markup the screens wrote by
 * hand (`h2.group__title` then `div.group`), so it looks identical. A section with no `title` is just the group.
 */
export function Section({ title, count, as: H = 'h2', label, className, children }: {
  title?: ReactNode
  count?: number | string
  as?: ElementType
  /** Accessible name of the list; defaults to the title when that is plain text. */
  label?: string
  className?: string
  children: ReactNode
}) {
  const name = label ?? (typeof title === 'string' ? title : undefined)
  return (
    <>
      {title != null && (
        <H className="group__title">
          <span>{title}</span>
          {count != null && <span className="group__count">{count}</span>}
        </H>
      )}
      <div className={className ? `group ${className}` : 'group'} aria-label={name}>{children}</div>
    </>
  )
}

/**
 * A row in a list: label, optional hint underneath, optional value at the right. A button when `onClick` is given.
 * Uses the app's `.row` (hairline above, 56px, 16px sides), so a Section's last row closes the group with a hairline.
 */
export function Row({ label, hint, value, onClick, disabled }: {
  label: ReactNode
  hint?: ReactNode
  value?: ReactNode
  onClick?: () => void
  disabled?: boolean
}) {
  const body = (
    <>
      <span className="row__text">
        <span className="row__label">{label}</span>
        {hint != null && <span className="row__hint">{hint}</span>}
      </span>
      {value != null && <span className="row__value">{value}</span>}
    </>
  )
  return onClick
    ? <button type="button" className="row row--button" onClick={onClick} disabled={disabled}>{body}</button>
    : <div className="row">{body}</div>
}

/**
 * A slim row inside a list screen (a bill nudge, a toast, a banner): 44px or taller, its own 1px border and `--r-md` corners,
 * 12px above and below and 18px at the sides, so it never touches a heading, a band or the header block beside it.
 */
export function SlimRow({ className, children, ...rest }: { className?: string; children: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  return <div className={className ? `slim ${className}` : 'slim'} {...rest}>{children}</div>
}

import { useState, type ReactNode } from 'react'
import { Icon, type IconName } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import { monthKey } from '../../lib/budget'
import { dateFormat } from '../../lib/dateLocale'

export interface MenuTile {
  id: string
  label: string
  sub?: string
  icon: IconName
  onOpen: () => void
}

const MONTH = (m: number) => dateFormat({ month: 'short' }).format(new Date(2000, m, 1))

/**
 * The month menu (boards F3-13, F3-14): a year with a grid of its twelve months, then "Also in Budget", the pages that used to
 * sit behind "More in Budget". Choosing a month closes it. The months after this one are drawn quieter but can still be chosen
 * (a limit can be planned ahead). A sheet, not a page: it is a choice, not a task.
 */
export function MonthMenu({ month, onMonth, onClose, tiles }: { month: string; onMonth: (m: string) => void; onClose: () => void; tiles: MenuTile[] }) {
  const [year, setYear] = useState(() => Number(month.slice(0, 4)))
  const now = monthKey(new Date())
  const key = (i: number) => `${year}-${String(i + 1).padStart(2, '0')}`
  const years: ReactNode = (
    <div className="mmenu__year">
      <button type="button" className="icon-btn" aria-label="Previous year" title="Previous year" onClick={() => setYear((y) => y - 1)}>
        <Icon name="back" size={18} />
      </button>
      <span className="mn mmenu__yearnum" aria-live="polite">{year}</span>
      <button type="button" className="icon-btn" aria-label="Next year" title="Next year" onClick={() => setYear((y) => y + 1)}>
        <Icon name="chevron" size={18} />
      </button>
    </div>
  )
  return (
    <Sheet title="Select month" onClose={onClose}>
      {years}
      <div className="mmenu__grid" role="group" aria-label={`Months of ${year}`}>
        {Array.from({ length: 12 }, (_, i) => (
          <button
            key={i}
            type="button"
            className={key(i) > now ? 'chip mmenu__m mmenu__m--later' : 'chip mmenu__m'}
            aria-pressed={key(i) === month}
            aria-label={`${MONTH(i)} ${year}`}
            onClick={() => { onMonth(key(i)); onClose() }}
          >
            {MONTH(i)}
          </button>
        ))}
      </div>
      {tiles.length > 0 && (
        <>
          <h2 className="mmenu__also">Also in Budget</h2>
          <div className="mmenu__tiles">
            {tiles.map((t) => (
              <button key={t.id} type="button" className="mmenu__tile" onClick={() => { onClose(); t.onOpen() }}>
                <Icon name={t.icon} size={22} />
                <span className="mmenu__tlabel">{t.label}</span>
                {t.sub && <span className="mmenu__tsub">{t.sub}</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </Sheet>
  )
}

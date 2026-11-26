import { ScreenHeader } from '../../components/ScreenHeader'
import { useBackHandler } from '../../components/useBackHandler'
import type { Values } from '../../lib/tool'
import type { SavedCard } from '../../store/types'
import { ALL_TOOLS } from '../tools/registry'
import { ToolScreen } from '../tools/ToolScreen'
import { NoteSheet } from './NoteSheet'
import { TapeScreen } from './TapeScreen'
import { TaskSheet } from './TaskSheet'

/** Opens a saved card as what it is: a calculator with its inputs restored, a tape, or a note or task in its sheet. */
export function CardView({ card, inputs, scroll, tab = 'saved', onBack }: { card: SavedCard; /** What was typed in a saved calculator before a hand-off left it; its saved inputs otherwise. */ inputs?: Values; scroll?: number; /** The tab it is open in: a hand-off's Back returns there. */ tab?: 'saved' | 'due'; onBack: () => void }) {
  if (card.kind === 'task') return <TaskSheet card={card} onClose={onBack} />
  if (card.kind === 'text') return <NoteSheet card={card} onClose={onBack} />
  if (card.kind === 'tape') return <TapeScreen card={card} onBack={onBack} />
  const spec = ALL_TOOLS.find((t) => t.id === card.toolId)
  if (!spec) return <MissingTool card={card} onBack={onBack} />
  return <ToolScreen spec={spec} initial={inputs ?? card.inputs ?? undefined} card={card} cardTab={tab} scroll={scroll} onBack={onBack} />
}

/**
 * A card saved from a calculator this version of the app does not have (N36). It used to open nothing at all, so the tap
 * looked broken. Shows what was saved, in its own words, and says why it cannot be reopened. Nothing is deleted.
 */
function MissingTool({ card, onBack }: { card: SavedCard; onBack: () => void }) {
  useBackHandler(true, onBack)
  return (
    <div className="screen" role="dialog" aria-modal="true" aria-label={card.title}>
      <ScreenHeader title={card.title} onBack={onBack} />
      <div className="screen__body empty">
        {card.summary && <p className="item-card__num">{card.summary}</p>}
        {card.note && <p>{card.note}</p>}
        <p className="row__hint">The calculator this was saved from is not in this version of Calc, so it cannot be opened again. The saved result above is kept.</p>
      </div>
    </div>
  )
}

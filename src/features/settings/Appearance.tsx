import type { CSSProperties } from 'react'
import { Icon } from '../../components/Icon'
import { useApp } from '../../components/StoreProvider'
import { HEADER_CHOICES, HEADER_COLORS, HEADER_INK, THEMES, THEME_NAMES, headerFill, previewVars, resolveTheme, systemPrefersDark, type HeaderColor, type ResolvedTheme, type ThemeName } from '../../lib/theme'
import { Row, Segmented } from './controls'

/**
 * Settings > Appearance: the colour theme (Graphite, Marigold, Aurora) and Dark / Light / Follow phone.
 * Each theme is a whole row you tap (a radio with its state), with a small picture of the theme drawn in the mode you are
 * in now, so you see what you would get before choosing. A change applies at once and the snackbar offers Undo.
 */
export function AppearanceRows() {
  const colorTheme = useApp((x) => x.settings.colorTheme)
  const mode = useApp((x) => x.settings.theme)
  const headerColor = useApp((x) => x.settings.headerColor)
  const setAppearance = useApp((x) => x.setAppearance)
  const setHeaderColor = useApp((x) => x.setHeaderColor)
  const shown = resolveTheme(mode, systemPrefersDark())

  return (
    <>
      <div role="radiogroup" aria-label="Colour theme">
        {THEME_NAMES.map((name) => (
          <ThemeOption key={name} name={name} mode={shown} checked={colorTheme === name} onSelect={() => setAppearance({ colorTheme: name })} />
        ))}
      </div>
      <Row label="Dark or light">
        <Segmented
          label="Dark or light"
          value={mode}
          onChange={(theme) => setAppearance({ theme })}
          options={[
            { value: 'dark', label: 'Dark' },
            { value: 'light', label: 'Light' },
            { value: 'system', label: 'Follow phone' },
          ]}
        />
      </Row>
      <Row label="Header colour" hint="Top of Budget Home and Summary" />
      <div className="hdrpick" role="radiogroup" aria-label="Header colour">
        {HEADER_CHOICES.map((id) => (
          <HeaderOption key={id} id={id} fill={headerFill(shown, colorTheme, id)} checked={headerColor === id} onSelect={() => setHeaderColor(id)} />
        ))}
      </div>
    </>
  )
}

/** One header colour tile: a swatch and its name. The chosen one has a tick on the swatch as well as the heavier border. */
function HeaderOption({ id, fill, checked, onSelect }: { id: HeaderColor; fill: string; checked: boolean; onSelect: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={checked} className="hdrpick__opt" onClick={onSelect}>
      <span className="hdrpick__swatch" style={{ '--sw': fill, '--sw-ink': HEADER_INK } as CSSProperties} aria-hidden="true">
        {checked && <Icon name="check" size={18} />}
      </span>
      <span className="hdrpick__name">{id === 'theme' ? 'Theme default' : HEADER_COLORS[id].label}</span>
    </button>
  )
}

function ThemeOption({ name, mode, checked, onSelect }: { name: ThemeName; mode: ResolvedTheme; checked: boolean; onSelect: () => void }) {
  const t = THEMES[name]
  return (
    <button type="button" role="radio" aria-checked={checked} className="row row--button theme-opt" onClick={onSelect}>
      {/* A picture, not text: the answer line, a label line, a link, two keys and the "=" key, in this theme's colours. */}
      <span className="theme-pv" style={previewVars(mode, name) as CSSProperties} aria-hidden="true">
        <span className="theme-pv__answer" />
        <span className="theme-pv__line">
          <span className="theme-pv__label" />
          <span className="theme-pv__link" />
        </span>
        <span className="theme-pv__keys">
          <span className="theme-pv__key" />
          <span className="theme-pv__key" />
          <span className="theme-pv__eq">=</span>
        </span>
      </span>
      <span className="row__text theme-opt__text">
        <span className="row__label">{t.label}</span>
        <span className="row__hint">{t.blurb[mode]}</span>
      </span>
      {checked ? <Icon name="check" size={20} className="check" /> : <span className="radio-ring" aria-hidden="true" />}
    </button>
  )
}

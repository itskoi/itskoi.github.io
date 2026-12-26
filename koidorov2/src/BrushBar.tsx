import { BRUSHES, type Brush, type BrushKind, brush } from './brushes'
import { paint } from './palette'
import { isUnlocked } from './unlocks'

const GROUPS: [BrushKind, string][] = [
  ['ground', 'Ground'],
  ['plant', 'Plants'],
  ['mix', 'Mixes'],
  ['tree', 'Trees'],
  ['decoration', 'Decorations'],
  ['animal', 'Animals'],
  ['tool', 'Tools'],
]

type Props = {
  count: number
  picked: string
  fresh: readonly string[]
  size: number
  spacing: number
  canUndo: boolean
  canRedo: boolean
  onPick: (id: string) => void
  onSize: (size: number) => void
  onSpacing: (spacing: number) => void
  onUndo: () => void
  onRedo: () => void
}

const hex = (color: string) => `#${paint(color).getHexString()}`

// A mix's swatch splits into one plant from each layer, so it reads as a mix at a glance.
function swatch(b: Brush) {
  if (b.kind !== 'mix') return hex(b.color)
  const stops = [b.low[0], b.mid[0], b.tall[0]].map(
    (id, i) => `${hex(brush(id).color)} ${i * 120}deg ${(i + 1) * 120}deg`,
  )
  return `conic-gradient(${stops.join(', ')})`
}

function label(b: Brush, locked: boolean, fresh: boolean) {
  if (locked) return `${b.name}, unlocks at ${b.at} sessions`
  return fresh ? `${b.name}, new` : b.name
}

export function BrushBar(props: Props) {
  const { count, picked, fresh } = props
  return (
    <div className="brushbar">
      <div className="brush-groups">
        {GROUPS.map(([kind, name]) => (
          // biome-ignore lint/a11y/useSemanticElements: a <fieldset> would need its own reset styles for no benefit here
          <div key={kind} className="brush-group" role="group" aria-label={name}>
            <span className="brush-group-name" aria-hidden="true">
              {name}
            </span>
            <div className="brush-row">
              {BRUSHES.filter((b) => b.kind === kind).map((b) => {
                const locked = !isUnlocked(b, count)
                const isNew = fresh.includes(b.id)
                return (
                  <button
                    key={b.id}
                    type="button"
                    className="brush"
                    disabled={locked}
                    aria-pressed={b.id === picked}
                    aria-label={label(b, locked, isNew)}
                    onClick={() => props.onPick(b.id)}
                  >
                    <span
                      className="brush-swatch"
                      data-kind={b.kind}
                      style={{ background: swatch(b) }}
                      aria-hidden="true"
                    />
                    <span aria-hidden="true">{locked ? `at ${b.at}` : b.name}</span>
                    {isNew && (
                      <span className="brush-new" aria-hidden="true">
                        New
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="brush-controls">
        <label>
          Size
          <input
            type="range"
            min={1}
            max={10}
            value={props.size}
            onChange={(ev) => props.onSize(Number(ev.target.value))}
          />
        </label>
        <label>
          Spacing
          <input
            type="range"
            min={1}
            max={10}
            value={props.spacing}
            onChange={(ev) => props.onSpacing(Number(ev.target.value))}
          />
        </label>
        <button type="button" onClick={props.onUndo} disabled={!props.canUndo}>
          Undo
        </button>
        <button type="button" onClick={props.onRedo} disabled={!props.canRedo}>
          Redo
        </button>
      </div>
    </div>
  )
}

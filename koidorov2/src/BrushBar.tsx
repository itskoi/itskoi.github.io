import { type KeyboardEvent, useRef, useState } from 'react'
import { hasAvatar, useAvatar } from './avatars'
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

// Line icons in the ink colour, one per tool.
const TOOL_ICONS: Record<string, string[]> = {
  eraser: ['M16 3.5l4.5 4.5-9.5 9.5H6.5L3.5 14.5z', 'M10.5 9l4.5 4.5', 'M11 17.5h9.5'],
  select: ['M4 4h3M10 4h3M4 4v3M4 10v3', 'M10 10l9 3.5-4 1.5-1.5 4z'],
  move: ['M12 3v18M3 12h18', 'M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3'],
}

const Dot = ({ b }: { b: Brush }) => (
  <span
    className="brush-swatch"
    data-kind={b.kind}
    style={{ background: swatch(b) }}
    aria-hidden="true"
  />
)

// The colour dot stands in while the avatar is drawn, or for good without WebGL.
function Avatar({ b }: { b: Brush }) {
  const url = useAvatar(b.id)
  return url ? <img className="brush-avatar" src={url} alt="" /> : <Dot b={b} />
}

function Picture({ b }: { b: Brush }) {
  if (b.kind === 'tool')
    return (
      <svg className="brush-icon" viewBox="0 0 24 24" aria-hidden="true">
        {TOOL_ICONS[b.id].map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    )
  return hasAvatar(b) ? <Avatar b={b} /> : <Dot b={b} />
}

const STEPS: Record<string, (i: number) => number> = {
  ArrowRight: (i) => i + 1,
  ArrowLeft: (i) => i - 1,
  Home: () => 0,
  End: () => GROUPS.length - 1,
}

function label(b: Brush, locked: boolean, fresh: boolean) {
  if (locked) return `${b.name}, unlocks at ${b.at} sessions`
  return fresh ? `${b.name}, new` : b.name
}

export function BrushBar(props: Props) {
  const { count, picked, fresh } = props
  // The panel mounts each time Edit starts, so it opens on the picked brush's tab then.
  const [open, setOpen] = useState<BrushKind>(() => brush(picked).kind)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (ev: KeyboardEvent, i: number) => {
    const step = STEPS[ev.key]
    if (!step) return
    ev.preventDefault()
    const next = (step(i) + GROUPS.length) % GROUPS.length
    setOpen(GROUPS[next][0])
    tabs.current[next]?.focus()
  }
  return (
    <div className="brushbar">
      <div className="brush-top">
        <div className="brush-tabs" role="tablist" aria-label="Brushes">
          {GROUPS.map(([kind, name], i) => {
            const isOpen = kind === open
            const hasNew = BRUSHES.some(
              (b) => b.kind === kind && fresh.includes(b.id) && isUnlocked(b, count),
            )
            return (
              <button
                key={kind}
                ref={(el) => {
                  tabs.current[i] = el
                }}
                type="button"
                role="tab"
                id={`brush-tab-${kind}`}
                className="brush-tab"
                aria-selected={isOpen}
                aria-controls="brush-panel"
                aria-label={hasNew ? `${name}, new` : undefined}
                tabIndex={isOpen ? 0 : -1}
                onClick={() => setOpen(kind)}
                onKeyDown={(ev) => onKey(ev, i)}
              >
                {name}
                {hasNew && <span className="brush-tab-new" aria-hidden="true" />}
              </button>
            )
          })}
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
      <div
        className="brush-row"
        role="tabpanel"
        id="brush-panel"
        aria-labelledby={`brush-tab-${open}`}
      >
        {BRUSHES.filter((b) => b.kind === open).map((b) => {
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
              <span className="brush-picture" aria-hidden="true">
                <Picture b={b} />
              </span>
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
  )
}

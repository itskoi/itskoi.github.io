import type { Brush } from './brushes'
import { nextUnlock } from './unlocks'

type Props = { brushes: Brush[]; count: number; onBreak: () => void; onPaint: () => void }

export function UnlockDialog({ brushes, count, onBreak, onPaint }: Props) {
  const next = nextUnlock(count)
  const names = brushes.map((b) => b.name).join(' and ')
  return (
    <div className="unlock-backdrop">
      <dialog open className="unlock" aria-labelledby="unlock-title">
        <span className="unlock-kicker">Work session complete</span>
        <h2 id="unlock-title">
          {count} sessions. You unlocked {brushes.length > 1 ? 'new brushes' : 'a brush'}.
        </h2>
        <ul className="unlock-list">
          {brushes.map((b) => (
            <li key={b.id}>
              <span className="brush-swatch" data-kind={b.kind} style={{ background: b.color }} />
              <strong>{b.name}</strong>
              <span className="brush-new">New</span>
            </li>
          ))}
        </ul>
        <p className="hint">
          {names} {brushes.length > 1 ? 'are' : 'is'} waiting in your brush bar, yours for good.
          {next &&
            ` Next up: ${next.brushes.map((b) => b.name).join(' and ')} at ${count + next.left}.`}
        </p>
        <div className="unlock-actions">
          <button type="button" className="primary" onClick={onBreak}>
            Start break
          </button>
          <button type="button" onClick={onPaint}>
            Paint with it
          </button>
        </div>
      </dialog>
    </div>
  )
}

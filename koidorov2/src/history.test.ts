import { blankGarden, paint } from './garden'
import { canRedo, canUndo, push, redo, start, undo } from './history'
import { mulberry32 } from './random'

const stroke = (g = blankGarden()) =>
  paint(g, 'lantern', [{ x: 1, z: 1 }], { size: 1, spacing: 1 }, mulberry32(1)).garden

describe('history', () => {
  it('undoes a stroke and redoes it', () => {
    const before = blankGarden()
    const after = stroke(before)
    const h = push(start(before), after)
    expect(undo(h).present).toBe(before)
    expect(redo(undo(h)).present).toBe(after)
  })

  it('drops the redo steps after a new stroke', () => {
    const a = blankGarden()
    const h = undo(push(start(a), stroke(a)))
    expect(canRedo(push(h, stroke(a)))).toBe(false)
  })

  it('does nothing when there is nothing to undo or redo', () => {
    const h = start(blankGarden())
    expect(canUndo(h)).toBe(false)
    expect(undo(h)).toBe(h)
    expect(redo(h)).toBe(h)
  })

  it('keeps at most 50 steps', () => {
    let h = start(blankGarden())
    for (let i = 0; i < 60; i++) h = push(h, stroke(h.present))
    expect(h.past).toHaveLength(50)
  })
})

import { BUTTERFLY_KINDS, butterflyKind, drawWings, WING_TEXTURE_SIZE, wingOutlines } from './wings'

// Records what each paint call draws through, so a test can see where paint lands.
function record(kind: (typeof BUTTERFLY_KINDS)[number]) {
  const paints: { call: string; clipped: number }[] = []
  const clips: [number, number][][] = []
  let path: [number, number][] = []
  let saved = 0
  let clipped = 0
  const ctx = new Proxy(
    {},
    {
      get: (_, key) => {
        if (key === 'createRadialGradient') return () => ({ addColorStop() {} })
        if (key === 'beginPath') return () => (path = [])
        if (key === 'moveTo' || key === 'lineTo') return (x: number, y: number) => path.push([x, y])
        if (key === 'save') return () => saved++
        if (key === 'restore')
          return () => {
            saved--
            clipped = Math.min(clipped, saved)
          }
        if (key === 'clip')
          return () => {
            clips.push(path)
            clipped = saved
          }
        if (key === 'fill' || key === 'fillRect' || key === 'stroke')
          return () => paints.push({ call: String(key), clipped })
        return () => {}
      },
      set: () => true,
    },
  ) as CanvasRenderingContext2D
  drawWings(ctx, kind)
  return { paints, clips }
}

describe('butterfly wings', () => {
  it('shows all four kinds over 200 seeds', () => {
    const seen = new Set(Array.from({ length: 200 }, (_, s) => butterflyKind(s * 7919)))
    expect([...seen].sort()).toEqual([...BUTTERFLY_KINDS].sort())
  })

  it.each(BUTTERFLY_KINDS)(
    'paints a %s only inside its wing outlines, filling each one',
    (kind) => {
      const { paints, clips } = record(kind)
      expect(paints.length).toBeGreaterThan(0)
      // nothing is drawn outside a clip, so the texture stays clear outside the wings
      for (const p of paints) expect(p.clipped).toBeGreaterThan(0)
      const S = WING_TEXTURE_SIZE
      const outlines = wingOutlines(kind)
      expect(clips).toHaveLength(outlines.length)
      clips.forEach((clip, i) => {
        expect(clip).toHaveLength(outlines[i].length)
        for (const [x, y] of clip) {
          expect(x).toBeGreaterThanOrEqual(0)
          expect(x).toBeLessThanOrEqual(S)
          expect(y).toBeGreaterThanOrEqual(0)
          expect(y).toBeLessThanOrEqual(S)
        }
      })
      // each wing starts with a fill of the whole texture, so it is opaque right up to its edge
      expect(paints.filter((p) => p.call === 'fillRect').length).toBeGreaterThanOrEqual(
        outlines.length,
      )
    },
  )
})

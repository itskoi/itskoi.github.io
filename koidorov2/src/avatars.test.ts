import { Box3, PerspectiveCamera, Vector3 } from 'three'
import { avatarQueue, frame } from './avatars'

// A queue whose frames run only when the test says so.
function setup(draw: (id: string) => string = (id) => `url:${id}`) {
  const frames: (() => void)[] = []
  const spy = vi.fn(draw)
  const q = avatarQueue(spy, (f) => frames.push(f))
  const frame = () => frames.shift()?.()
  const flush = () => {
    while (frames.length) frame()
  }
  return { q, spy, frame, flush }
}

describe('avatar queue', () => {
  it('draws one avatar per frame', () => {
    const { q, spy, frame } = setup()
    const done = vi.fn()
    for (const id of ['mai', 'dao', 'tre']) q.request(id, done)
    expect(spy).not.toHaveBeenCalled()
    frame()
    expect(spy).toHaveBeenCalledTimes(1)
    expect(done).toHaveBeenCalledWith('url:mai')
    frame()
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('Opening Trees twice: draws no avatar again', () => {
    const { q, spy, flush } = setup()
    for (const id of ['mai', 'dao']) q.request(id, () => {})
    flush()
    const again = vi.fn()
    for (const id of ['mai', 'dao']) q.request(id, again)
    flush()
    expect(spy).toHaveBeenCalledTimes(2)
    expect(again.mock.calls).toEqual([['url:mai'], ['url:dao']])
    expect(q.drawn('mai')).toBe('url:mai')
  })

  it('never draws an avatar whose request was cancelled', () => {
    const { q, spy, flush } = setup()
    q.request('mai', () => {})
    const cancel = q.request('dao', () => {})
    cancel()
    flush()
    expect(spy.mock.calls).toEqual([['mai']])
  })

  it('gives null once drawing fails, and never tries again', () => {
    const { q, spy, flush } = setup(() => {
      throw new Error('no WebGL')
    })
    const first = vi.fn()
    q.request('mai', first)
    flush()
    expect(first).toHaveBeenCalledWith(null)
    const later = vi.fn()
    q.request('dao', later)
    flush()
    expect(later).toHaveBeenCalledWith(null)
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it("waits for a pet's model before drawing it, whether it loads or not", async () => {
    const frames: (() => void)[] = []
    const spy = vi.fn((id: string) => `url:${id}`)
    const loads: Record<string, Promise<void>> = {
      corgi: Promise.resolve(),
      retriever: Promise.reject(new Error('offline')),
    }
    const q = avatarQueue(
      spy,
      (f) => frames.push(f),
      (id) => loads[id],
    )
    const done = vi.fn()
    q.request('corgi', done)
    q.request('retriever', done)
    expect(frames).toHaveLength(0)
    await Promise.allSettled(Object.values(loads))
    await Promise.resolve()
    while (frames.length) frames.shift()?.()
    expect(done.mock.calls).toEqual([['url:corgi'], ['url:retriever']])
  })

  it('never draws a pet whose request was cancelled while its model loaded', async () => {
    const frames: (() => void)[] = []
    const spy = vi.fn((id: string) => `url:${id}`)
    const load = Promise.resolve()
    const q = avatarQueue(
      spy,
      (f) => frames.push(f),
      () => load,
    )
    q.request('corgi', () => {})()
    await load
    await Promise.resolve()
    while (frames.length) frames.shift()?.()
    expect(spy).not.toHaveBeenCalled()
  })
})

describe('avatar framing', () => {
  // The share of the frame a set of points spans once framed, and its centre on screen.
  const framed = (points: Vector3[]) => {
    const camera = new PerspectiveCamera(30, 1, 0.01, 500)
    frame(camera, points)
    const seen = new Box3().setFromPoints(points.map((p) => p.clone().project(camera)))
    const size = seen.getSize(new Vector3())
    return { span: Math.max(size.x, size.y) / 2, mid: seen.getCenter(new Vector3()) }
  }
  // A ball of points: a crown, much rounder than its box.
  const ball = (radius: number, y: number) =>
    Array.from({ length: 200 }, (_, i) => {
      const t = i * 2.4
      const h = 1 - (2 * i) / 199
      const r = Math.sqrt(1 - h * h)
      return new Vector3(Math.cos(t) * r, h, Math.sin(t) * r)
        .multiplyScalar(radius)
        .setY(y + h * radius)
    })

  it('fills the frame the same way for a 0.3 m fescue and a 12 m tree, centred', () => {
    for (const points of [ball(0.15, 0.15), ball(6, 6)]) {
      const { span, mid } = framed(points)
      expect(span).toBeCloseTo(0.92, 2)
      expect(Math.abs(mid.x)).toBeLessThan(0.01)
      expect(Math.abs(mid.y)).toBeLessThan(0.01)
    }
  })
})

import { MATURE, type Tree } from '@/pomo/session'
import { BRUSHES, type Brush } from './brushes'

export const sessionCount = (trees: readonly Tree[]) =>
  trees.filter((t) => t.stage === MATURE).length

// A lost or reset timer save must not take brushes away, so the best count seen wins.
export const effectiveCount = (best: number, live: number) => Math.max(best, live)

export const isUnlocked = (b: Brush, count: number) => b.at <= count

export function nextUnlock(count: number): { left: number; brushes: Brush[] } | null {
  const at = Math.min(...BRUSHES.filter((b) => b.at > count).map((b) => b.at))
  if (!Number.isFinite(at)) return null
  return { left: at - count, brushes: BRUSHES.filter((b) => b.at === at) }
}

export const crossed = (from: number, to: number) =>
  BRUSHES.filter((b) => b.at > from && b.at <= to)

import type { Garden } from './garden'

const LIMIT = 50

export type History = { past: Garden[]; present: Garden; future: Garden[] }

export const start = (present: Garden): History => ({ past: [], present, future: [] })

export const push = (h: History, next: Garden): History => ({
  past: [...h.past, h.present].slice(-LIMIT),
  present: next,
  future: [],
})

export const canUndo = (h: History) => h.past.length > 0
export const canRedo = (h: History) => h.future.length > 0

export const undo = (h: History): History =>
  canUndo(h)
    ? {
        past: h.past.slice(0, -1),
        present: h.past[h.past.length - 1],
        future: [h.present, ...h.future],
      }
    : h

export const redo = (h: History): History =>
  canRedo(h) ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h

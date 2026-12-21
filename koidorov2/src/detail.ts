export const DETAIL_KEY = 'koidorov2.detail'
// The highest level that held 60 fps on the demo garden on an M4; see design.md §Measurement.
export const DEFAULT_DETAIL = 3

const isLevel = (n: number) => Number.isInteger(n) && n >= 1 && n <= 5

// A viewing preference, kept apart from the saved garden so it never touches undo or backups.
export function loadDetail(): number {
  try {
    const raw = localStorage.getItem(DETAIL_KEY)
    const n = raw === null || raw === '' ? Number.NaN : Number(raw)
    return isLevel(n) ? n : DEFAULT_DETAIL
  } catch {
    return DEFAULT_DETAIL
  }
}

export function saveDetail(level: number) {
  try {
    localStorage.setItem(DETAIL_KEY, String(level))
  } catch {
    // Storage can be full or blocked; the level still applies for this visit.
  }
}

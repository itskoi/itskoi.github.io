export const LIGHT_KEY = 'koidorov2.light'
export const DEFAULT_LIGHT = 100
export const LIGHT_MIN = 50
export const LIGHT_MAX = 150

const isLight = (n: number) => Number.isInteger(n) && n >= LIGHT_MIN && n <= LIGHT_MAX

// A viewing preference, kept apart from the saved garden so it never touches undo or backups.
export function loadLight(): number {
  try {
    const raw = localStorage.getItem(LIGHT_KEY)
    const n = raw === null || raw === '' ? Number.NaN : Number(raw)
    return isLight(n) ? n : DEFAULT_LIGHT
  } catch {
    return DEFAULT_LIGHT
  }
}

export function saveLight(percent: number) {
  try {
    localStorage.setItem(LIGHT_KEY, String(percent))
  } catch {
    // Storage can be full or blocked; the light still applies for this visit.
  }
}

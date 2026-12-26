import { Color, SRGBColorSpace } from 'three'

// The one place to tune the garden's look: every drawn colour passes through paint(),
// and the scene and the growing tree share these lights.
export const SKY = '#f5f1e7'
export const SKY_LIGHT = '#ffffff'

// What lies behind the garden: paper and its grid, dark paper with a lighter grid in a dark theme.
// The lights stay the same in both, so plants look the same; only the backdrop changes.
export const backdrop = (dark: boolean): { paper: string; grid: [string, string] } =>
  dark
    ? { paper: '#1a1f26', grid: ['#48515d', '#363d47'] }
    : { paper: SKY, grid: ['#c9bfa8', '#d9d1bf'] }
export const GROUND_LIGHT = '#f5f1e7'
export const SUN_LIGHT = '#ffffff'
export const HEMI_INTENSITY = 1.2
export const SUN_INTENSITY = 1.25
export const SHADOW_INTENSITY = 1

// The lawn's jx3d grass and olive tones, used raw (not clamped into the band).
export const LAWN = [
  '#838230',
  '#7c8521',
  '#81892c',
  '#a4a739',
  '#b99a44',
  '#757433',
  '#a1ae39',
  '#839334',
  '#adae3f',
  '#aab739',
  '#799128',
  '#718438',
]

const hsl = { h: 0, s: 0, l: 0 }

// HSL lightness a drawn colour keeps to: authored darks show, near-black and glare do not.
export const BAND = { min: 0.2, max: 0.92 }

export const SHADE_FLOOR = BAND.min

// Moves a colour's lightness toward SHADE_FLOOR: k = 1 keeps it, k = 0 lands on the floor.
export function deepen(color: Color, k: number): Color {
  color.getHSL(hsl, SRGBColorSpace)
  if (k >= 1 || hsl.l <= SHADE_FLOOR) return color.clone()
  const l = SHADE_FLOOR + (hsl.l - SHADE_FLOOR) * Math.max(0, Math.min(1, k))
  return new Color().setHSL(hsl.h, hsl.s, l, SRGBColorSpace)
}

// Keeps hue, saturation and lightness as authored, clamping lightness into BAND, in sRGB.
export function paint(color: string | Color): Color {
  const c = new Color(color)
  // White is the "no tint" multiplier for blades and untinted instances, not a drawn colour.
  if (c.getHex() === 0xffffff) return c
  c.getHSL(hsl, SRGBColorSpace)
  return c.setHSL(hsl.h, hsl.s, Math.min(BAND.max, Math.max(BAND.min, hsl.l)), SRGBColorSpace)
}

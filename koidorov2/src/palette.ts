import { Color, SRGBColorSpace } from 'three'

// The one place to tune the garden's look: every drawn colour passes through pastel(),
// and the scene and the growing tree share these lights.
export const SKY = '#e6eef6'
export const SKY_LIGHT = '#eef4ff'
export const GROUND_LIGHT = '#efe4d2'
export const SUN_LIGHT = '#fff3dc'
export const HEMI_INTENSITY = 1.2
export const SUN_INTENSITY = 1.25
export const SHADOW_INTENSITY = 1

// The lawn's jx3d grass and olive tones, used raw (not lifted into the pastel band).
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

// Shade never goes below this lightness, so even the darkest per-item tint (×0.92) keeps it
// inside the pastel band's 45%.
export const SHADE_FLOOR = 0.5

// Moves a colour's lightness toward SHADE_FLOOR: k = 1 keeps it, k = 0 lands on the floor.
export function deepen(color: Color, k: number): Color {
  color.getHSL(hsl, SRGBColorSpace)
  if (k >= 1 || hsl.l <= SHADE_FLOOR) return color.clone()
  const l = SHADE_FLOOR + (hsl.l - SHADE_FLOOR) * Math.max(0, Math.min(1, k))
  return new Color().setHSL(hsl.h, hsl.s, l, SRGBColorSpace)
}

// Keeps the hue, lifts saturation a little and maps lightness into 52–88%, in sRGB.
export function pastel(color: string | Color): Color {
  const c = new Color(color)
  // White is the "no tint" multiplier for blades and untinted instances, not a drawn colour.
  if (c.getHex() === 0xffffff) return c
  c.getHSL(hsl, SRGBColorSpace)
  const s = hsl.s < 0.06 ? hsl.s : Math.min(0.85, hsl.s * 1.15 + 0.05)
  return c.setHSL(hsl.h, s, 0.52 + Math.min(1, hsl.l) * 0.36, SRGBColorSpace)
}

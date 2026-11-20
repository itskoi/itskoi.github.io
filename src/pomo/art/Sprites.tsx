import { memo } from 'react'
import { SPECIES_IDS, type Species } from '../session'
import { paint } from './cubes'
import {
  boulder,
  can,
  egret,
  flowers,
  meadow,
  PLOT_KINDS,
  plot,
  pond,
  reeds,
  rocks,
  small,
} from './decor'
import {
  buildPet,
  buildWalk,
  PET_FRAME,
  PET_IDS,
  PETS,
  type PetId,
  partsOf,
  WALK_PARTS,
} from './pets'
import { buildTree, SPECIES } from './trees'

type Frame = { x: number; y: number; w: number; h: number; scale: number }

const TREE_FRAME: Frame = { x: -60, y: -100, w: 120, h: 132, scale: 5 }
const TREE_CUBE = 2 // A tree cube is half a plot cube.

function image(frame: Frame, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = frame.w * frame.scale
  c.height = frame.h * frame.scale
  const ctx = c.getContext('2d') as CanvasRenderingContext2D
  ctx.scale(frame.scale, frame.scale)
  ctx.translate(-frame.x, -frame.y)
  draw(ctx)
  return `<image href="${c.toDataURL('image/png')}" x="${frame.x}" y="${frame.y}" width="${frame.w}" height="${frame.h}"/>`
}

const PLOT_FRAME = { x: -34, y: -24, w: 68, h: 64 } // Its grass top, the bits on it and the cliff below.

// As an <image>, the browser rasterizes a plot's shapes once and reuses the bitmap on every repaint.
function plotArt(v: number) {
  const { x, y, w, h } = PLOT_FRAME
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}">${plot(v)}</svg>`
  return `<image href="data:image/svg+xml,${encodeURIComponent(svg)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`
}

function treeArt(id: Species, stage: number) {
  return image(TREE_FRAME, (ctx) => {
    // A soft shadow falls away from the light, onto the grass.
    const R = [12, 15, 21, Math.min(SPECIES[id].shadow * 0.82, 30)][stage]
    ctx.save()
    // Clipped to the plot, so a shadow never lands on the sky at the edge of the garden.
    ctx.beginPath()
    ctx.moveTo(0, -16)
    ctx.lineTo(32, 0)
    ctx.lineTo(0, 16)
    ctx.lineTo(-32, 0)
    ctx.closePath()
    ctx.clip()
    ctx.translate(R * 0.24, R * 0.1)
    ctx.scale(1, 0.5)
    const grad = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R)
    grad.addColorStop(0, 'rgba(18,46,28,.46)')
    grad.addColorStop(0.7, 'rgba(18,46,28,.26)')
    grad.addColorStop(1, 'rgba(18,46,28,0)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(0, 0, R, 0, 6.3)
    ctx.fill()
    ctx.restore()
    paint(ctx, buildTree(id, stage), TREE_CUBE)
  })
}

function petArt(id: PetId) {
  const shadow = PETS[id].tu * 15
  const base = image(PET_FRAME, (ctx) => {
    ctx.translate(3, 2)
    ctx.scale(1, 0.5)
    const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, shadow)
    grad.addColorStop(0, 'rgba(18,46,28,.42)')
    grad.addColorStop(1, 'rgba(18,46,28,0)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(0, 0, shadow, 0, 6.3)
    ctx.fill()
  })
  const parts = buildPet(id),
    walk = buildWalk(id)
  const art = (name: string, grid: Parameters<typeof paint>[1]) =>
    `<g id="pet-${id}-${name}">${image(PET_FRAME, (ctx) => paint(ctx, grid, PETS[id].tu))}</g>`
  return (
    `<g id="pet-${id}-base">${base}</g>` +
    partsOf(id)
      .map((k) => art(k, parts[k]))
      .join('') +
    WALK_PARTS.map((k) => art(`walk-${k}`, walk[k])).join('')
  )
}

function buildAll() {
  const trees = SPECIES_IDS.flatMap((id) =>
    [0, 1, 2, 3].map((st) => `<g id="tree-${id}-${st}">${treeArt(id, st)}</g>`),
  )
  const plots = Array.from({ length: PLOT_KINDS }, (_, v) => `<g id="plot-${v}">${plotArt(v)}</g>`)
  const glows = `<radialGradient id="lamp-glow"><stop offset="0" stop-color="#FFE08A" stop-opacity=".75"/><stop offset=".45" stop-color="#FFC95A" stop-opacity=".28"/><stop offset="1" stop-color="#FFC95A" stop-opacity="0"/></radialGradient><radialGradient id="firefly-glow"><stop offset="0" stop-color="#F4FF9A" stop-opacity=".9"/><stop offset="1" stop-color="#C8F25A" stop-opacity="0"/></radialGradient><linearGradient id="tower-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFF6C8" stop-opacity=".7"/><stop offset="1" stop-color="#FFF6C8" stop-opacity="0"/></linearGradient><radialGradient id="tower-wash"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".6"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>`
  const decor = `<g id="pond-ground">${pond()}</g><g id="egret">${small(egret(), 3.1, -2.6)}</g><g id="rocks">${rocks()}</g><g id="meadow">${meadow()}</g><g id="flowers">${flowers()}</g><g id="reeds">${reeds()}</g><g id="boulder">${boulder()}</g><g id="can">${can()}</g>`
  return [...trees, ...plots, decor, glows, ...PET_IDS.map(petArt)].join('')
}

let markup: string | null = null

// Each grid is painted once to an image, and the garden and Work view reuse them through <use>.
export const Sprites = memo(function Sprites() {
  markup ??= buildAll()
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: markup is generated by this app, with no outside input */}
      <defs dangerouslySetInnerHTML={{ __html: markup }} />
    </svg>
  )
})

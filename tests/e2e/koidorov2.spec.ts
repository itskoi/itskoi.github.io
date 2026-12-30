import { expect, type Page, test } from '@playwright/test'
import { PerspectiveCamera, Vector3 } from 'three'
import { DEMO_PLANTS, DEMO_TREES, demoGarden, seedDemo } from './koidorov2-demo'

// Each page renders WebGL in software here, so several at once starve the browser and time out.
// Tests write localStorage from /favicon.svg, a cheap page on the same origin, then open the app
// once.
test.describe.configure({ mode: 'default' })

test('/pomo/ renders the Koidoro v2 timer', async ({ page }) => {
  await page.goto('/pomo/')
  await expect(page.getByRole('heading', { name: 'Koidoro' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Start/ })).toBeVisible()
})

test('/pomo without a slash redirects to v2', async ({ page }) => {
  await page.goto('/pomo')
  await expect(page).toHaveURL(/\/pomo\/$/)
})

type SavedGarden = { ground: string; items: [string, number, number, number, number, number][] }
const savedGarden = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem('koidorov2.garden') ?? 'null') as SavedGarden | null,
  )
// A new garden is all bare (cell code 6), which base64 encodes as repeating "BgYG".
const untouched = (g: SavedGarden | null) => !g || /^(BgYG)+(Bg==|BgY=)?$/.test(g.ground)

async function drag(page: Page, dx = 160) {
  const canvas = page.locator('.garden-view canvas')
  // Picking a brush low in the tall brush bar scrolls the garden out of view.
  await canvas.scrollIntoViewIfNeeded()
  const box = await canvas.boundingBox()
  if (!box) throw new Error('no canvas')
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  await page.mouse.move(x - dx / 2, y)
  await page.mouse.down()
  for (let i = 1; i <= 10; i++) await page.mouse.move(x - dx / 2 + (dx * i) / 10, y)
  await page.mouse.up()
}

// Brushes sit under tabs: open the tab, then pick from its panel.
async function pickBrush(page: Page, tab: string, name: string) {
  await page.getByRole('tab', { name: new RegExp(`^${tab}`) }).click()
  await page.getByRole('tabpanel').getByRole('button', { name, exact: true }).click()
}

// Share of pixels that differ noticeably between two screenshots of the same size.
async function changedShare(page: Page, a: Buffer, b: Buffer) {
  return page.evaluate(
    async ([a, b]) => {
      const pixels = async (png: string) => {
        const img = new Image()
        img.src = `data:image/png;base64,${png}`
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.width
        c.height = img.height
        const ctx = c.getContext('2d') as CanvasRenderingContext2D
        ctx.drawImage(img, 0, 0)
        return ctx.getImageData(0, 0, c.width, c.height).data
      }
      const [pa, pb] = await Promise.all([pixels(a), pixels(b)])
      let n = 0
      for (let i = 0; i < pa.length; i += 4)
        if (
          Math.abs(pa[i] - pb[i]) +
            Math.abs(pa[i + 1] - pb[i + 1]) +
            Math.abs(pa[i + 2] - pb[i + 2]) >
          12
        )
          n++
      return n / (pa.length / 4)
    },
    [a.toString('base64'), b.toString('base64')] as const,
  )
}

// RGB of one pixel of an element's screenshot, x and y in CSS pixels from its top left.
async function pixelAt(page: Page, selector: string, x: number, y: number) {
  const png = (await page.locator(selector).screenshot()).toString('base64')
  return page.evaluate(
    async ([png, x, y]) => {
      const img = new Image()
      img.src = `data:image/png;base64,${png}`
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d') as CanvasRenderingContext2D
      ctx.drawImage(img, 0, 0)
      return [...ctx.getImageData(x as number, y as number, 1, 1).data.slice(0, 3)]
    },
    [png, x, y] as const,
  )
}

// Share of the canvas in warm tan, the colour of soil and of the old slab under the garden.
async function tanShare(page: Page) {
  const png = (await page.locator('.garden-view canvas').screenshot()).toString('base64')
  return page.evaluate(async (png) => {
    const img = new Image()
    img.src = `data:image/png;base64,${png}`
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const ctx = c.getContext('2d') as CanvasRenderingContext2D
    ctx.drawImage(img, 0, 0)
    const d = ctx.getImageData(0, 0, c.width, c.height).data
    let n = 0
    for (let i = 0; i < d.length; i += 4)
      if (d[i] > d[i + 1] && d[i + 1] > d[i + 2] && d[i] - d[i + 2] > 45) n++
    return n / (d.length / 4)
  }, png)
}

const PAPER = [0xf5, 0xf1, 0xe7]
const isPaper = (rgb: number[]) => rgb.every((v, i) => Math.abs(v - PAPER[i]) <= 2)

// Level 1 keeps these software-rendered frames quick.
const openQuick = async (page: Page) => {
  await page.goto('/favicon.svg')
  await page.evaluate(() => localStorage.setItem('koidorov2.detail', '1'))
  await page.goto('/pomo/')
}

test('draws the garden on paper', async ({ page }) => {
  await openQuick(page)
  await expect(page.locator('.garden-view canvas')).toBeVisible()
  await page.waitForTimeout(400)
  const box = await page.locator('.garden-view canvas').boundingBox()
  if (!box) throw new Error('no canvas')
  expect(isPaper(await pixelAt(page, '.garden-view canvas', box.width / 2, 6))).toBe(true)
})

test('stands the growing tree on paper during Work', async ({ page }) => {
  await openQuick(page)
  await page.getByRole('button', { name: 'Start Work' }).click()
  await expect(page.locator('canvas.growing-tree')).toBeVisible()
  await page.waitForTimeout(400)
  expect(isPaper(await pixelAt(page, 'canvas.growing-tree', 14, 14))).toBe(true)
})

async function click(page: Page) {
  // Picking a brush low in the bar scrolls the page; bring the canvas back as a user would.
  await page.locator('.garden-view canvas').scrollIntoViewIfNeeded()
  const box = await page.locator('.garden-view canvas').boundingBox()
  if (!box) throw new Error('no canvas')
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
}

test('loads the demo garden', async ({ page }) => {
  await seedDemo(page)
  const label = await page.locator('.garden-view canvas').getAttribute('aria-label')
  expect(label).toContain(`${demoGarden().items.length} things planted`)
  expect(demoGarden().items.length).toBeGreaterThan(DEMO_TREES + DEMO_PLANTS)
})

test.describe('the 3D garden', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/favicon.svg')
    // Headless Chromium draws without a GPU; level 1 keeps these frames quick.
    await page.evaluate(() => {
      localStorage.clear()
      localStorage.setItem('koidorov2.detail', '1')
    })
    await page.goto('/pomo/')
    await expect(page.locator('.garden-view canvas')).toBeVisible()
  })

  test('a new garden is bare grid on paper, with no grass and no slab', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('koidorov2.detail', '3'))
    await page.reload()
    const canvas = page.locator('.garden-view canvas')
    await expect(canvas).toHaveAttribute('data-grass', '0')
    await page.waitForTimeout(400)
    expect(await tanShare(page)).toBe(0)
    await page.getByRole('button', { name: 'Edit' }).click()
    await pickBrush(page, 'Ground', 'Soil')
    await drag(page)
    await page.waitForTimeout(400)
    expect(await tanShare(page)).toBeGreaterThan(0.001)
  })

  test('a drag in View changes nothing', async ({ page }) => {
    await drag(page)
    expect(untouched(await savedGarden(page))).toBe(true)
  })

  test('paints soil and a drift in Edit, kept after a reload', async ({ page }) => {
    await page.getByRole('button', { name: 'Edit' }).click()
    await pickBrush(page, 'Ground', 'Soil')
    await drag(page)
    await pickBrush(page, 'Plants', 'Feather grass')
    await drag(page)
    await page.reload()
    const g = await savedGarden(page)
    expect(untouched(g)).toBe(false)
    expect(g?.items.filter((i) => i[0] === 'feather').length).toBeGreaterThan(0)
  })

  test('turns the camera with Move in Edit, then paints again with a brush', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('button', { name: 'Edit' }).click()
    await pickBrush(page, 'Tools', 'Move')
    const canvas = page.locator('.garden-view canvas')
    // With the pointer off the canvas no cursor is drawn, so only a camera turn changes much of the picture.
    const still = async () => {
      await page.mouse.move(0, 0)
      await page.waitForTimeout(600)
      return canvas.screenshot()
    }
    const before = await still()
    await drag(page)
    expect(untouched(await savedGarden(page))).toBe(true)
    await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled()
    expect(await changedShare(page, before, await still())).toBeGreaterThan(0.05)

    await pickBrush(page, 'Ground', 'Soil')
    await drag(page)
    expect(untouched(await savedGarden(page))).toBe(false)
  })

  test('selects a tree and deletes it', async ({ page }) => {
    await page.getByRole('button', { name: 'Edit' }).click()
    await pickBrush(page, 'Trees', 'Phượng')
    await click(page)
    expect((await savedGarden(page))?.items).toHaveLength(1)
    await pickBrush(page, 'Tools', 'Select')
    await click(page)
    await page.getByRole('button', { name: 'Delete' }).click()
    expect((await savedGarden(page))?.items).toHaveLength(0)
  })
})

test.describe('grass field', () => {
  // Soil with an optional square of grass in the middle, so few blades are drawn without a GPU.
  async function soilGarden(page: Page, detail: number, patch = 0) {
    await page.goto('/favicon.svg')
    await page.evaluate(
      ([level, side]) => {
        localStorage.clear()
        const cells = Array.from({ length: 64 * 64 }, (_, i) =>
          Math.abs((i % 64) - 32) < side && Math.abs(Math.floor(i / 64) - 32) < side
            ? '\x01'
            : '\0',
        )
        const ground = btoa(cells.join(''))
        localStorage.setItem(
          'koidorov2.garden',
          JSON.stringify({ v: 1, best: 1, fresh: [], ground, items: [] }),
        )
        localStorage.setItem('koidorov2.detail', String(level))
      },
      [detail, patch / 2],
    )
    await page.goto('/pomo/')
  }
  const blades = (page: Page) => page.locator('.garden-view canvas').getAttribute('data-grass')

  test('grows on painted grass, goes under a path, and only from level 2', async ({ page }) => {
    await soilGarden(page, 3)
    expect(await blades(page)).toBe('0')
    await page.getByRole('button', { name: 'Edit' }).click()
    await pickBrush(page, 'Ground', 'Grass')
    await drag(page)
    expect(Number(await blades(page))).toBeGreaterThan(0)
    await page.getByRole('slider', { name: 'Detail' }).fill('1')
    expect(await blades(page)).toBe('0')
    await page.getByRole('slider', { name: 'Detail' }).fill('3')
    await pickBrush(page, 'Ground', 'Path')
    await drag(page)
    expect(await blades(page)).toBe('0')
  })

  test('lays stepping stones over grass from level 2, with the dev unlock-all', async ({
    page,
  }) => {
    await soilGarden(page, 3, 16)
    await page.goto('/pomo/?unlock=all')
    const stones = () => page.locator('.garden-view canvas').getAttribute('data-stones')
    const grassBefore = Number(await blades(page))
    expect(await stones()).toBe('0')
    await page.getByRole('button', { name: 'Edit' }).click()
    await pickBrush(page, 'Ground', 'Stepping stones')
    await drag(page)
    expect(Number(await stones())).toBeGreaterThan(0)
    expect(Number(await blades(page))).toBeLessThan(grassBefore)
    await page.getByRole('slider', { name: 'Detail' }).fill('1')
    expect(await stones()).toBe('0')
  })

  test('paints a Dry meadow bed as only its own plants, with the dev unlock-all', async ({
    page,
  }) => {
    await soilGarden(page, 1)
    await page.goto('/pomo/?unlock=all')
    await page.getByRole('button', { name: 'Edit' }).click()
    await pickBrush(page, 'Mixes', 'Dry meadow')
    await drag(page)
    await expect.poll(async () => (await savedGarden(page))?.items.length ?? 0).toBeGreaterThan(0)
    const kinds = new Set((await savedGarden(page))?.items.map(([id]) => id))
    expect(kinds.size).toBeGreaterThan(1)
    for (const id of kinds)
      expect(['fescue', 'feather', 'yarrow', 'daisy', 'cone', 'verbena']).toContain(id)
  })

  test('paints a Tropical bed as only its own plants, with the dev unlock-all', async ({
    page,
  }) => {
    await soilGarden(page, 1)
    await page.goto('/pomo/?unlock=all')
    await page.getByRole('button', { name: 'Edit' }).click()
    await pickBrush(page, 'Mixes', 'Tropical bed')
    await drag(page)
    await expect.poll(async () => (await savedGarden(page))?.items.length ?? 0).toBeGreaterThan(0)
    const kinds = new Set((await savedGarden(page))?.items.map(([id]) => id))
    expect(kinds.size).toBeGreaterThan(1)
    const own = [
      'caladium',
      'anthurium',
      'calathea',
      'alocasia',
      'monstera',
      'strelitzia',
      'banana',
    ]
    for (const id of kinds) expect(own).toContain(id)
  })

  test('paints grass and a drift at Detail 3, kept after a reload', async ({ page }) => {
    await soilGarden(page, 3)
    await page.getByRole('button', { name: 'Edit' }).click()
    await pickBrush(page, 'Ground', 'Grass')
    await drag(page)
    await pickBrush(page, 'Plants', 'Feather grass')
    await drag(page)
    await page.reload()
    const g = await savedGarden(page)
    expect(g?.ground).not.toMatch(/^A+=*$/)
    expect(g?.items.filter((i) => i[0] === 'feather').length).toBeGreaterThan(0)
  })

  test('stands still under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await soilGarden(page, 3, 8)
    expect(Number(await blades(page))).toBeGreaterThan(0)
    const canvas = page.locator('.garden-view canvas')
    await surfacesReady(page)
    const first = await canvas.screenshot()
    await page.waitForTimeout(1000)
    expect((await canvas.screenshot()).equals(first)).toBe(true)
  })
})

// The ground's fine surfaces arrive a moment after the garden, which changes the picture once.
async function surfacesReady(page: Page) {
  await page.locator('.garden-view canvas[data-surfaces="ready"]').waitFor({ timeout: 20_000 })
  await page.waitForTimeout(500)
}

// Bare soil at Detail 3, so nothing but the animals can move.
async function wildGarden(page: Page, items: unknown[], detail = 3) {
  await page.goto('/favicon.svg')
  await page.evaluate(
    ({ items, detail }) => {
      localStorage.clear()
      const ground = btoa('\0'.repeat(64 * 64))
      localStorage.setItem(
        'koidorov2.garden',
        JSON.stringify({ v: 1, best: 0, fresh: [], ground, items }),
      )
      localStorage.setItem('koidorov2.detail', String(detail))
    },
    { items, detail },
  )
  await page.goto('/pomo/')
  await page.waitForTimeout(500)
  if (detail >= 3) await surfacesReady(page)
  return page.locator('.garden-view canvas').screenshot()
}

test.describe('songbirds and butterflies', () => {
  const flock = [0, 1, 2, 3, 4].flatMap((k) => [
    ['songbird', k - 2, 1, 0, 1, 10 + k],
    ['butterfly', k - 2, -1, 0, 1, 20 + k],
  ])

  test('show on the canvas and move', async ({ page }) => {
    const empty = await wildGarden(page, [])
    const first = await wildGarden(page, flock)
    expect(first.equals(empty)).toBe(false)
    await page.waitForTimeout(1000)
    const later = await page.locator('.garden-view canvas').screenshot()
    expect(later.equals(first)).toBe(false)
  })

  test('rest still under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const first = await wildGarden(page, flock)
    await page.waitForTimeout(1000)
    expect((await page.locator('.garden-view canvas').screenshot()).equals(first)).toBe(true)
  })
})

test.describe('pets', () => {
  const pets = [
    ['corgi', -2, 0, 0, 1, 31],
    ['retriever', 0, 0, 0, 1, 32],
    ['shorthair', 2, 0, 0, 1, 33],
  ]

  // The model files themselves; in dev, Vite also serves each import as a `.glb?import&url` module.
  const MODEL = /\.glb$/

  test('fetch no model for a garden without pets', async ({ page }) => {
    const glbs: string[] = []
    page.on('request', (r) => {
      if (MODEL.test(r.url())) glbs.push(r.url())
    })
    await wildGarden(page, [['songbird', 0, 0, 0, 1, 1]])
    await page.waitForTimeout(500)
    expect(glbs).toEqual([])
  })

  test('load their models, show on the canvas and move', async ({ page }) => {
    const empty = await wildGarden(page, [])
    const loaded = ['corgi', 'retriever', 'shorthair'].map((id) =>
      page.waitForResponse((r) => r.url().endsWith(`/${id}.glb`) && r.ok()),
    )
    const first = await wildGarden(page, pets)
    await Promise.all(loaded)
    expect(first.equals(empty)).toBe(false)
    await page.waitForTimeout(1000)
    expect((await page.locator('.garden-view canvas').screenshot()).equals(first)).toBe(false)
  })

  test('still show and move as drafts when their models cannot load', async ({ page }) => {
    await page.route(MODEL, (route) => route.abort())
    const empty = await wildGarden(page, [])
    const first = await wildGarden(page, pets)
    expect(first.equals(empty)).toBe(false)
    await page.waitForTimeout(1000)
    expect((await page.locator('.garden-view canvas').screenshot()).equals(first)).toBe(false)
  })

  test('bend their models with no shader error', async ({ page }) => {
    const errors: string[] = []
    page.on('console', (m) => {
      if (/error|warning/.test(m.type()) && m.text().includes('THREE.WebGLProgram'))
        errors.push(m.text())
    })
    const loaded = ['corgi', 'retriever', 'shorthair'].map((id) =>
      page.waitForResponse((r) => r.url().endsWith(`/${id}.glb`) && r.ok()),
    )
    await wildGarden(page, pets)
    await Promise.all(loaded)
    await page.waitForTimeout(1500)
    expect(errors).toEqual([])
  })

  test('still walk as unbent drafts at Detail 1', async ({ page }) => {
    const first = await wildGarden(page, pets, 1)
    await page.waitForTimeout(1000)
    expect((await page.locator('.garden-view canvas').screenshot()).equals(first)).toBe(false)
  })

  test('stand still under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const loaded = page.waitForResponse((r) => r.url().endsWith('/shorthair.glb'))
    await wildGarden(page, pets)
    await loaded
    await page.waitForTimeout(500)
    const first = await page.locator('.garden-view canvas').screenshot()
    await page.waitForTimeout(1000)
    expect((await page.locator('.garden-view canvas').screenshot()).equals(first)).toBe(true)
  })
})

test('draws every ground and decoration surface at each level without a shader error', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('THREE')) errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/favicon.svg')
  await page.evaluate(() => {
    localStorage.clear()
    // Columns of soil, path, gravel and stepping stones in the middle of a bare garden.
    const cells = Array.from({ length: 64 * 64 }, (_, i) => {
      const [x, z] = [(i % 64) - 26, Math.floor(i / 64) - 26]
      return x >= 0 && z >= 0 && x < 12 && z < 12 ? '\x00\x02\x04\x05'[Math.floor(x / 3)] : '\x06'
    })
    const items = ['rocks', 'boulder', 'cairn', 'lantern', 'bench'].map((brush, i) => [
      brush,
      i - 2,
      0,
      0,
      1,
      i,
    ])
    localStorage.setItem(
      'koidorov2.garden',
      JSON.stringify({ v: 1, best: 200, fresh: [], ground: btoa(cells.join('')), items }),
    )
    localStorage.setItem('koidorov2.detail', '3')
  })
  await page.goto('/pomo/')
  await expect(page.getByLabel(/^Your garden: 5 things/)).toBeVisible()
  await surfacesReady(page)
  for (const level of [5, 4, 2, 1, 3]) {
    await page.getByRole('slider', { name: 'Detail' }).fill(String(level))
    await page.waitForTimeout(300)
  }
  expect(errors).toEqual([])
})

test.describe('pond', () => {
  // A pond of Water in the middle of bare soil, so nothing else can move.
  async function pondGarden(page: Page, detail: number) {
    await page.goto('/favicon.svg')
    await page.evaluate((detail) => {
      localStorage.clear()
      const cells = Array.from({ length: 64 * 64 }, (_, i) =>
        Math.abs((i % 64) - 31.5) < 6 && Math.abs(Math.floor(i / 64) - 31.5) < 6 ? '\x03' : '\0',
      )
      localStorage.setItem(
        'koidorov2.garden',
        JSON.stringify({ v: 1, best: 0, fresh: [], ground: btoa(cells.join('')), items: [] }),
      )
      localStorage.setItem('koidorov2.detail', String(detail))
    }, detail)
    await page.goto('/pomo/')
    await page.waitForTimeout(500)
    if (detail >= 3) await surfacesReady(page)
  }
  const canvas = (page: Page) => page.locator('.garden-view canvas')

  test('moves its water from Detail 3', async ({ page }) => {
    await pondGarden(page, 3)
    expect(Number(await canvas(page).getAttribute('data-pond'))).toBe(144)
    const first = await canvas(page).screenshot()
    await page.waitForTimeout(1000)
    expect((await canvas(page).screenshot()).equals(first)).toBe(false)
  })

  test('stands still under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await pondGarden(page, 3)
    const first = await canvas(page).screenshot()
    await page.waitForTimeout(1000)
    expect((await canvas(page).screenshot()).equals(first)).toBe(true)
  })

  test('has no moving surface at Detail 2', async ({ page }) => {
    await pondGarden(page, 2)
    expect(await canvas(page).getAttribute('data-pond')).toBe('0')
  })
})

test('returns to the exact level-1 picture after visiting level 5', async ({ page }) => {
  test.setTimeout(90_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/favicon.svg')
  await page.evaluate(() => {
    localStorage.clear()
    const ground = btoa('\0'.repeat(64 * 64))
    const items = [
      ['phuong', 0, 0, 0, 1, 1],
      ['feather', 3, 2, 0, 1, 2],
      ['lantern', -3, 2, 0, 1, 3],
    ]
    localStorage.setItem(
      'koidorov2.garden',
      JSON.stringify({ v: 1, best: 0, fresh: [], ground, items }),
    )
    localStorage.setItem('koidorov2.detail', '1')
  })
  await page.goto('/pomo/')
  const canvas = page.locator('.garden-view canvas')
  const slider = page.getByRole('slider', { name: 'Detail' })
  await page.waitForTimeout(500)
  const first = await canvas.screenshot()
  await slider.fill('5')
  await page.waitForTimeout(1000)
  await slider.fill('1')
  await slider.blur()
  await page.waitForTimeout(500)
  expect((await canvas.screenshot()).equals(first)).toBe(true)
})

for (const light of [100, 50, 150])
  test(`casts soft tree shadows from level 4, and none below, at Light ${light}%`, async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/favicon.svg')
    await page.evaluate((light) => {
      localStorage.clear()
      localStorage.setItem('koidorov2.light', String(light))
      const ground = btoa('\0'.repeat(64 * 64))
      const items = [['mai', 0, 0, 0, 1, 1]]
      localStorage.setItem(
        'koidorov2.garden',
        JSON.stringify({ v: 1, best: 3, fresh: [], ground, items }),
      )
    }, light)
    await page.goto('/pomo/')
    const canvas = page.locator('.garden-view canvas')
    const box = await canvas.boundingBox()
    if (!box) throw new Error('no canvas')
    // The scene's starting camera, so a ground point can be found on screen.
    const camera = new PerspectiveCamera(40, box.width / box.height, 0.1, 200)
    camera.position.set(20, 18, 20)
    camera.zoom = Math.min(1, camera.aspect * 1.1)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const onScreen = (x: number, z: number) => {
      const p = new Vector3(x, 0, z).project(camera)
      return {
        x: Math.round(((p.x + 1) / 2) * box.width),
        y: Math.round(((1 - p.y) / 2) * box.height),
      }
    }
    // The sun sits up and to +x, +z, so the crown's shadow falls toward -x, -z, about 2 m out for a 3 m crown.
    const shadowSide = onScreen(-1.8, -0.9)
    const sunnySide = onScreen(2, 1)
    async function darkness(level: number) {
      await page.getByRole('slider', { name: 'Detail' }).fill(String(level))
      await page.getByRole('slider', { name: 'Detail' }).blur()
      await page.waitForTimeout(1500)
      const png = (await canvas.screenshot()).toString('base64')
      return page.evaluate(
        async ([png, a, b]) => {
          const img = new Image()
          img.src = `data:image/png;base64,${png}`
          await img.decode()
          const c = document.createElement('canvas')
          c.width = img.width
          c.height = img.height
          const ctx = c.getContext('2d') as CanvasRenderingContext2D
          ctx.drawImage(img, 0, 0)
          const light = (p: { x: number; y: number }) => {
            // A wide patch: the level-4 shadow is speckled, and the page layout shifts the spot by
            // a few pixels, so a small patch can land on a dark fleck.
            const d = ctx.getImageData(p.x - 15, p.y - 15, 31, 31).data
            let sum = 0
            for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2]
            return sum
          }
          return light(a) / light(b)
        },
        [png, shadowSide, sunnySide] as const,
      )
    }
    // Each spot is compared with itself, so the ground's own patchiness cancels out.
    const none = await darkness(3)
    // Darker in shadow, but soft: at least 60% as bright as in sun.
    for (const level of [4, 5]) {
      const ratio = (await darkness(level)) / none
      expect(ratio).toBeLessThan(0.8)
      expect(ratio).toBeGreaterThan(0.6)
    }
  })

test.describe('the Light slider', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/favicon.svg')
    await page.evaluate(() => {
      localStorage.clear()
      const ground = btoa('\0'.repeat(64 * 64))
      localStorage.setItem(
        'koidorov2.garden',
        JSON.stringify({ v: 1, best: 0, fresh: [], ground, items: [] }),
      )
      localStorage.setItem('koidorov2.detail', '1')
    })
    await page.goto('/pomo/')
    await expect(page.locator('.garden-view canvas')).toBeVisible()
  })

  // Summed brightness of a patch of open soil in the middle of the canvas.
  async function soil(page: Page) {
    await page.waitForTimeout(400)
    const png = (await page.locator('.garden-view canvas').screenshot()).toString('base64')
    return page.evaluate(async (png) => {
      const img = new Image()
      img.src = `data:image/png;base64,${png}`
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d') as CanvasRenderingContext2D
      ctx.drawImage(img, 0, 0)
      const d = ctx.getImageData(img.width / 2 - 5, img.height / 2 - 5, 11, 11).data
      let sum = 0
      for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2]
      return sum
    }, png)
  }

  test('dims the garden at once and is kept after a reload', async ({ page }) => {
    const slider = page.getByRole('slider', { name: 'Light' })
    await expect(slider).toHaveValue('100')
    const full = await soil(page)
    await slider.fill('70')
    await slider.blur()
    expect(await soil(page)).toBeLessThan(full * 0.9)
    await slider.fill('80')
    await page.reload()
    await expect(page.getByRole('slider', { name: 'Light' })).toHaveValue('80')
  })

  test('keeps the timer running while it moves', async ({ page }) => {
    await page.getByRole('button', { name: 'Start Work' }).click()
    await page.getByRole('slider', { name: 'Light' }).fill('60')
    await expect(page.getByRole('timer')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Give up' })).toBeVisible()
  })
})

test.describe('grid on the paper', () => {
  const openAt = async (page: Page, detail: string) => {
    await page.goto('/favicon.svg')
    await page.evaluate((d) => {
      localStorage.clear()
      localStorage.setItem('koidorov2.detail', d)
    }, detail)
    await page.goto('/pomo/')
    await expect(page.locator('.garden-view canvas')).toBeVisible()
  }

  test('lays a faint grid on the paper that fades with distance', async ({ page }) => {
    await openAt(page, '3')
    const canvas = page.locator('.garden-view canvas')
    const box = await canvas.boundingBox()
    if (!box) throw new Error('no canvas')
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400)
    await page.waitForTimeout(800)
    const png = (await canvas.screenshot()).toString('base64')
    // Darkest brightness in a band of rows of the left strip, as a share of the paper's.
    const darkest = await page.evaluate(async (png) => {
      const img = new Image()
      img.src = `data:image/png;base64,${png}`
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d') as CanvasRenderingContext2D
      ctx.drawImage(img, 0, 0)
      const paper = 0xf5 + 0xf1 + 0xe7
      return [0.02, 0.3].map((top) => {
        const y0 = Math.floor(img.height * top)
        const d = ctx.getImageData(0, y0, Math.floor(img.width * 0.15), 20).data
        let min = paper
        for (let i = 0; i < d.length; i += 4) min = Math.min(min, d[i] + d[i + 1] + d[i + 2])
        return min / paper
      })
    }, png)
    const [far, near] = darkest
    expect(near).toBeGreaterThanOrEqual(0.85)
    expect(near).toBeLessThanOrEqual(0.98)
    expect(far).toBeGreaterThan(near)
  })
})

test.describe('brush panel', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/favicon.svg')
    await page.evaluate(() => localStorage.clear())
    await page.goto('/pomo/?unlock=all')
    await page.getByRole('button', { name: 'Edit' }).click()
  })

  test('shows each tree as an avatar of its own model', async ({ page }) => {
    await page.getByRole('tab', { name: /^Trees/ }).click()
    const src = async (name: string) => {
      const img = page
        .getByRole('tabpanel')
        .getByRole('button', { name, exact: true })
        .locator('img')
      await expect(img).toHaveAttribute('src', /^data:image\/png/)
      return (await img.getAttribute('src')) ?? ''
    }
    const [phuong, mai] = [await src('Phượng'), await src('Mai')]
    expect(phuong).not.toBe(mai)
    // Share of pixels that are not see-through, so a blank buffer cannot pass.
    const inked = await page.evaluate(async (url) => {
      const img = new Image()
      img.src = url
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d') as CanvasRenderingContext2D
      ctx.drawImage(img, 0, 0)
      const d = ctx.getImageData(0, 0, c.width, c.height).data
      let n = 0
      for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++
      return n / (d.length / 4)
    }, phuong)
    expect(inked).toBeGreaterThan(0.05)
  })

  test('stays short with every plant unlocked at 1280×800', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.getByRole('tab', { name: /^Plants/ }).click()
    const box = await page.locator('.brushbar').boundingBox()
    expect(box?.height).toBeLessThanOrEqual(460)
  })
})

test.describe('paper page style', () => {
  const INK = 'rgb(37, 35, 30)'
  const PAPER_RGB = 'rgb(245, 241, 231)'
  const LEAF = 'rgb(77, 106, 72)'
  const CLAY = 'rgb(166, 99, 74)'
  const TOMATO = 'rgb(191, 59, 43)'
  const style = (page: Page, selector: string, prop: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((e, p) => getComputedStyle(e).getPropertyValue(p), prop)

  test.beforeEach(async ({ page }) => {
    await page.goto('/favicon.svg')
    await page.evaluate(() => {
      localStorage.clear()
      localStorage.setItem('koidorov2.detail', '1')
    })
    await page.goto('/pomo/')
    await expect(page.locator('.garden-view canvas')).toBeVisible()
  })

  test('sets text in Instrument Sans and the clock in IBM Plex Mono', async ({ page }) => {
    expect(await style(page, 'body', 'font-family')).toMatch(/^"?Instrument Sans/)
    expect(await style(page, '.v2-clock', 'font-family')).toMatch(/^"?IBM Plex Mono/)
  })

  test('uses ink on paper with a leaf-green accent and no tomato red', async ({ page }) => {
    expect(await style(page, '.v2-side', 'background-color')).toBe(PAPER_RGB)
    expect(await style(page, 'body', 'color')).toBe(INK)
    expect(await style(page, 'button.primary', 'background-color')).toBe(LEAF)
    expect(await style(page, '.detail input', 'accent-color')).toBe(LEAF)
    const tomato = await page.evaluate((t) => {
      const props = [
        'color',
        'background-color',
        'border-top-color',
        'outline-color',
        'accent-color',
      ]
      return [...document.querySelectorAll('*')].some((e) => {
        const s = getComputedStyle(e)
        return props.some((p) => s.getPropertyValue(p) === t)
      })
    }, TOMATO)
    expect(tomato).toBe(false)
  })

  test('draws Delete in clay', async ({ page }) => {
    await page.getByRole('button', { name: 'Edit' }).click()
    await pickBrush(page, 'Trees', 'Phượng')
    await click(page)
    await pickBrush(page, 'Tools', 'Select')
    await click(page)
    const del = page.getByRole('button', { name: 'Delete' })
    expect(await del.evaluate((e) => getComputedStyle(e).color)).toBe(CLAY)
  })

  test('draws the pressed mode as an ink pill', async ({ page }) => {
    await page.getByRole('button', { name: 'View' }).click()
    const view = page.getByRole('button', { name: 'View' })
    const edit = page.getByRole('button', { name: 'Edit' })
    expect(await view.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(INK)
    expect(await view.evaluate((e) => getComputedStyle(e).color)).toBe(PAPER_RGB)
    expect(await edit.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe(INK)
  })

  test('draws the open tab as an ink pill and the picked brush as an ink ring', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Edit' }).click()
    await pickBrush(page, 'Trees', 'Phượng')
    const tab = page.getByRole('tab', { name: 'Trees' })
    expect(await tab.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(INK)
    expect(await tab.evaluate((e) => getComputedStyle(e).color)).toBe(PAPER_RGB)
    const phuong = page.getByRole('tabpanel').getByRole('button', { name: 'Phượng' })
    expect(await phuong.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe(INK)
    expect(await phuong.evaluate((e) => getComputedStyle(e).boxShadow)).toContain(INK)
  })

  test('uses a dark panel with readable text in the dark theme', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    expect(await style(page, '.v2-side', 'background-color')).toBe('rgb(34, 41, 50)')
    const contrast = await page.evaluate(() => {
      const rgb = (c: string) => (c.match(/\d+/g) ?? []).slice(0, 3).map(Number)
      const lum = (c: string) => {
        const [r, g, b] = rgb(c).map((v) => {
          const s = v / 255
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const ratio = (a: string, b: string) => {
        const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m)
        return (x + 0.05) / (y + 0.05)
      }
      const panel = getComputedStyle(document.querySelector('.v2-side') as Element).backgroundColor
      const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()
      const probe = document.createElement('span')
      probe.style.color = accent
      document.body.append(probe)
      const accentRgb = getComputedStyle(probe).color
      probe.remove()
      return [ratio(getComputedStyle(document.body).color, panel), ratio(accentRgb, panel)]
    })
    for (const c of contrast) expect(c).toBeGreaterThanOrEqual(4.5)
  })
})

test.describe('dark garden backdrop', () => {
  const DARK = [0x1a, 0x1f, 0x26]
  const isDark = (rgb: number[]) => rgb.every((v, i) => Math.abs(v - DARK[i]) <= 2)
  const top = async (page: Page) => {
    const box = await page.locator('.garden-view canvas').boundingBox()
    if (!box) throw new Error('no canvas')
    return pixelAt(page, '.garden-view canvas', box.width / 2, 6)
  }

  test('draws the garden and the growing tree on dark paper', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await openQuick(page)
    await expect(page.locator('.garden-view canvas')).toBeVisible()
    await page.waitForTimeout(400)
    expect(isDark(await top(page))).toBe(true)
    await page.getByRole('button', { name: 'Start Work' }).click()
    await expect(page.locator('canvas.growing-tree')).toBeVisible()
    await page.waitForTimeout(400)
    expect(isDark(await pixelAt(page, 'canvas.growing-tree', 14, 14))).toBe(true)
  })

  test('turns dark when the theme changes, without a reload', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await openQuick(page)
    await expect(page.locator('.garden-view canvas')).toBeVisible()
    await page.waitForTimeout(400)
    expect(isPaper(await top(page))).toBe(true)
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.waitForTimeout(400)
    expect(isDark(await top(page))).toBe(true)
  })

  test('lays a light grid on the dark paper', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/favicon.svg')
    await page.evaluate(() => {
      localStorage.clear()
      localStorage.setItem('koidorov2.detail', '3')
    })
    await page.goto('/pomo/')
    await expect(page.locator('.garden-view canvas')).toBeVisible()
    const canvas = page.locator('.garden-view canvas')
    const box = await canvas.boundingBox()
    if (!box) throw new Error('no canvas')
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400)
    await page.waitForTimeout(800)
    const png = (await canvas.screenshot()).toString('base64')
    // Brightest pixel in a band of the left strip, above the dark paper, as a share of white.
    const lift = await page.evaluate(async (png) => {
      const img = new Image()
      img.src = `data:image/png;base64,${png}`
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d') as CanvasRenderingContext2D
      ctx.drawImage(img, 0, 0)
      const d = ctx.getImageData(
        0,
        Math.floor(img.height * 0.3),
        Math.floor(img.width * 0.15),
        20,
      ).data
      let max = 0
      for (let i = 0; i < d.length; i += 4) max = Math.max(max, d[i] + d[i + 1] + d[i + 2])
      return (max - (0x1a + 0x1f + 0x26)) / 765
    }, png)
    expect(lift).toBeGreaterThan(0.01)
    expect(lift).toBeLessThanOrEqual(0.2)
  })
})

import { expect, type Page, test } from '@playwright/test'
import { DEMO_PLANTS, DEMO_TREES, demoGarden, seedDemo } from './koidorov2-demo'

// Each page renders WebGL in software here, so several at once starve the browser and time out.
test.describe.configure({ mode: 'default' })

test('/koidorov2/ renders the Koidoro v2 timer', async ({ page }) => {
  await page.goto('/koidorov2/')
  await expect(page.getByRole('heading', { name: 'Koidoro' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Start/ })).toBeVisible()
})

test('/koidorov2 without a slash redirects to v2', async ({ page }) => {
  await page.goto('/koidorov2')
  await expect(page).toHaveURL(/\/koidorov2\/$/)
})

type SavedGarden = { ground: string; items: [string, number, number, number, number, number][] }
const savedGarden = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem('koidorov2.garden') ?? 'null') as SavedGarden | null,
  )
// A new garden is all grass (cell code 1), which base64 encodes as repeating "AQEB".
const untouched = (g: SavedGarden | null) => !g || /^(AQEB)+(AQ==|AQE=)?$/.test(g.ground)

async function drag(page: Page, dx = 160) {
  const box = await page.locator('.garden-view canvas').boundingBox()
  if (!box) throw new Error('no canvas')
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  await page.mouse.move(x - dx / 2, y)
  await page.mouse.down()
  for (let i = 1; i <= 10; i++) await page.mouse.move(x - dx / 2 + (dx * i) / 10, y)
  await page.mouse.up()
}

async function click(page: Page) {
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
    await page.goto('/koidorov2/')
    // Headless Chromium draws without a GPU; level 1 keeps these frames quick.
    await page.evaluate(() => {
      localStorage.clear()
      localStorage.setItem('koidorov2.detail', '1')
    })
    await page.reload()
    await expect(page.locator('.garden-view canvas')).toBeVisible()
  })

  test('a drag in View changes nothing', async ({ page }) => {
    await drag(page)
    expect(untouched(await savedGarden(page))).toBe(true)
  })

  test('paints soil and a drift in Edit, kept after a reload', async ({ page }) => {
    await page.getByRole('button', { name: 'Edit' }).click()
    await page.getByRole('button', { name: 'Soil', exact: true }).click()
    await drag(page)
    await page.getByRole('button', { name: 'Feather grass' }).click()
    await drag(page)
    await page.reload()
    const g = await savedGarden(page)
    expect(untouched(g)).toBe(false)
    expect(g?.items.filter((i) => i[0] === 'feather').length).toBeGreaterThan(0)
  })

  test('selects a tree and deletes it', async ({ page }) => {
    await page.getByRole('button', { name: 'Edit' }).click()
    await page.getByRole('group', { name: 'Trees' }).getByRole('button', { name: 'Phượng' }).click()
    await click(page)
    expect((await savedGarden(page))?.items).toHaveLength(1)
    await page.getByRole('button', { name: 'Select', exact: true }).click()
    await click(page)
    await page.getByRole('button', { name: 'Delete' }).click()
    expect((await savedGarden(page))?.items).toHaveLength(0)
  })
})

test.describe('grass field', () => {
  // Soil with an optional square of grass in the middle, so few blades are drawn without a GPU.
  async function soilGarden(page: Page, detail: number, patch = 0) {
    await page.goto('/koidorov2/')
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
    await page.reload()
  }
  const blades = (page: Page) => page.locator('.garden-view canvas').getAttribute('data-grass')

  test('grows on painted grass, goes under a path, and only from level 2', async ({ page }) => {
    await soilGarden(page, 3)
    expect(await blades(page)).toBe('0')
    await page.getByRole('button', { name: 'Edit' }).click()
    await page.getByRole('button', { name: 'Grass', exact: true }).click()
    await drag(page)
    expect(Number(await blades(page))).toBeGreaterThan(0)
    await page.getByRole('slider', { name: 'Detail' }).fill('1')
    expect(await blades(page)).toBe('0')
    await page.getByRole('slider', { name: 'Detail' }).fill('3')
    await page.getByRole('button', { name: 'Path', exact: true }).click()
    await drag(page)
    expect(await blades(page)).toBe('0')
  })

  test('paints grass and a drift at Detail 3, kept after a reload', async ({ page }) => {
    await soilGarden(page, 3)
    await page.getByRole('button', { name: 'Edit' }).click()
    await page.getByRole('button', { name: 'Grass', exact: true }).click()
    await drag(page)
    await page.getByRole('button', { name: 'Feather grass' }).click()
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
    await page.waitForTimeout(500)
    const first = await canvas.screenshot()
    await page.waitForTimeout(1000)
    expect((await canvas.screenshot()).equals(first)).toBe(true)
  })
})

test('returns to the exact level-1 picture after visiting level 5', async ({ page }) => {
  test.setTimeout(90_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/koidorov2/')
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
  await page.reload()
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

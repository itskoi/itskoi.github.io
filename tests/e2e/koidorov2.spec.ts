import { expect, test } from '@playwright/test'

test('/koidorov2/ renders the Koidoro v2 timer', async ({ page }) => {
  await page.goto('/koidorov2/')
  await expect(page.getByRole('heading', { name: 'Koidoro' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Start/ })).toBeVisible()
})

test('/koidorov2 without a slash redirects to v2', async ({ page }) => {
  await page.goto('/koidorov2')
  await expect(page).toHaveURL(/\/koidorov2\/$/)
})

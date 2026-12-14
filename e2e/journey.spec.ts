import { chromium, expect, test, type Page } from '@playwright/test'

const viewports = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'tablet-1024', width: 1024, height: 768 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'mobile-360', width: 360, height: 740 },
]

const collectErrors = (page: Page) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

test('drive, map, checkpoints, and links', async ({ page }) => {
  const errors = collectErrors(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Indra Putra', exact: true })).toBeVisible()
  const start = page.getByRole('button', { name: /click to start/i })
  if (await start.count()) {
    await start.click()
    await expect(page.locator('canvas')).toBeVisible()
    await page.getByRole('button', { name: 'Open map' }).click()
    await page.getByRole('button', { name: 'Orbit-3 Japan (ACN and Prama Plus)' }).click()
    await expect(page.getByRole('heading', { name: /Orbit-3 Japan/ })).toBeVisible()
    await page.screenshot({ path: 'test-results/chapters/desktop-experience.png', fullPage: false })
    await page.keyboard.press('KeyM')
    await page.getByRole('button', { name: 'Core practice' }).click()
    await expect(page.getByRole('heading', { name: 'Core practice' })).toBeVisible()
    await page.screenshot({ path: 'test-results/chapters/desktop-skills.png', fullPage: false })
  } else {
    await expect(page.getByTestId('fallback-note')).toBeVisible()
  }

  const cv = await page.request.get('/documents/Indra_Putra_CV_2026.pdf')
  expect(cv.status()).toBe(200)
  expect(cv.headers()['content-type'] ?? '').toMatch(/pdf/)
  await page.getByRole('button', { name: 'Read CV' }).click()
  await expect(page.getByRole('link', { name: /linkedin/i }).first()).toHaveAttribute('href', /linkedin\.com/)
  await expect(page.getByText(/Still learning/)).toBeVisible()

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    await expect(page.getByRole('link', { name: /download cv/i }).first()).toBeVisible()
  }

  expect(errors).toEqual([])
})

test('reduced motion opens the readable page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.getByTestId('document-layout')).toBeVisible()
  await expect(page.getByText(/Orbit-3 Japan/)).toBeVisible()
  await page.screenshot({ path: 'test-results/chapters/reduced-motion-mobile.png', fullPage: true })
})

test('webgl disabled falls back to the written journey', async () => {
  const browser = await chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis'] })
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.goto('http://127.0.0.1:4173/')
  await expect(page.getByTestId('fallback-note')).toBeVisible()
  await expect(page.getByText(/PT Blue Bird Group Indonesia/)).toBeVisible()
  await browser.close()
})

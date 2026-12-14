import { chromium } from 'playwright'
import fs from 'node:fs'

fs.mkdirSync('test-results/ats', { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
const errors = []
page.on('pageerror', (error) => errors.push(String(error)))
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text())
})
await page.goto('http://127.0.0.1:4173/stall-preview.html', { waitUntil: 'domcontentloaded' })
await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 }).catch(() => undefined)
await page.waitForTimeout(800)
await page.screenshot({ path: 'test-results/ats/preview.png' })
await browser.close()
console.log(JSON.stringify({ errors }, null, 2))

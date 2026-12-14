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
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('canvas', { timeout: 120000 })
await page.waitForFunction(() => !document.querySelector('.boot'), null, { timeout: 120000 })
await page.evaluate(() => document.querySelector('.start-hit')?.dispatchEvent(new MouseEvent('click', { bubbles: true })))
await page.waitForFunction(() => !document.querySelector('.start-hit'), null, { timeout: 8000 }).catch(() => undefined)
await page.waitForTimeout(1600)

const shot = async (name, pose) => {
  await page.evaluate((next) => {
    const state = window.__vehicle
    state.x = next.x
    state.z = next.z
    state.yaw = next.yaw
    state.speed = 0
  }, pose)
  await page.waitForTimeout(1400)
  const close = page.getByRole('button', { name: 'Close' })
  if (await close.count()) await close.click({ force: true, timeout: 3000 }).catch(() => undefined)
  await page.waitForTimeout(200)
  await page.screenshot({ path: `test-results/ats/${name}.png`, timeout: 60000, animations: 'disabled' })
}

await shot('close', { x: -4, z: -31.4, yaw: Math.PI })
await shot('near', { x: -4.1, z: -33.1, yaw: Math.PI })
await shot('side', { x: 5.2, z: -38, yaw: -Math.PI / 2 })
await browser.close()
console.log(JSON.stringify({ errors }, null, 2))

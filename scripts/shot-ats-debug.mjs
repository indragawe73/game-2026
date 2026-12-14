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
const start = page.getByRole('button', { name: /click to start/i })
if (await start.count()) await start.click()
await page.waitForTimeout(1800)
await page.evaluate(() => {
  const state = window.__vehicle
  state.x = -4
  state.z = -31.2
  state.yaw = Math.PI
  state.speed = 0
})
await page.waitForTimeout(1400)
const close = page.getByRole('button', { name: 'Close' })
if (await close.count()) await close.click({ force: true, timeout: 3000 }).catch(() => undefined)
await page.screenshot({ path: 'test-results/ats/debug-close.png' })
await page.evaluate(() => {
  const state = window.__vehicle
  state.x = -4
  state.z = -33.4
  state.yaw = Math.PI
  state.speed = 0
})
await page.waitForTimeout(1200)
await page.screenshot({ path: 'test-results/ats/debug-near.png' })
await page.evaluate(() => {
  const state = window.__vehicle
  state.x = 4.2
  state.z = -34.5
  state.yaw = -Math.PI / 2
  state.speed = 0
})
await page.waitForTimeout(1200)
await page.screenshot({ path: 'test-results/ats/debug-side.png' })
const maps = await page.evaluate(() => (window.__stallMaps ?? []).filter((item, index, all) => all.findIndex((other) => other.mesh === item.mesh) === index))
console.log('maps', JSON.stringify(maps))
const names = await page.evaluate(() => {
  const root = window.__stallRoot
  const rows = []
  root?.traverse((node) => {
    if (!node.isMesh || rows.length > 20) return
    const material = Array.isArray(node.material) ? node.material[0] : node.material
    rows.push({ mesh: node.name, type: material?.type, name: material?.name, hex: material?.color?.getHexString?.() })
  })
  return { names: window.__stallNames?.slice(0, 20) ?? null, rows }
})
console.log('names', JSON.stringify(names))
const hexes = await page.evaluate(() => (window.__stallHex ?? []).slice(0, 8))
console.log('hexes', JSON.stringify(hexes))
const types = await page.evaluate(() => (window.__stallTypes ?? []).slice(0, 6))
console.log('types', JSON.stringify(types))
const dump = await page.evaluate(() => {
  const root = window.__stallRoot
  if (!root) return { missing: true, mats: (window.__stallMats ?? []).length }
  const rows = []
  root.traverse((node) => {
    if (!node.isMesh || rows.length > 12) return
    const material = Array.isArray(node.material) ? node.material[0] : node.material
    rows.push({
      name: node.name,
      type: material?.type,
      hex: material?.color?.getHexString?.() ?? null,
      opacity: material?.opacity,
      visible: material?.visible,
      colorWrite: material?.colorWrite,
      uuidMatch: (window.__stallMats ?? []).includes(material),
      parentVisible: node.parent?.visible,
      layers: node.layers.mask,
    })
  })
  return { rows, matCount: (window.__stallMats ?? []).length, childCount: root.children.length }
})
await browser.close()
console.log(JSON.stringify({ errors, dump }, null, 2))

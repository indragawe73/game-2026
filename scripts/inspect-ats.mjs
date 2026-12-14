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
if (await start.count()) await start.click({ force: true, noWaitAfter: true, timeout: 8000 }).catch(() => undefined)
await page.waitForTimeout(2200)
await page.evaluate(() => {
  const state = window.__vehicle
  state.x = -4
  state.z = -32.6
  state.yaw = Math.PI
  state.speed = 0
})
await page.waitForTimeout(1600)
const close = page.getByRole('button', { name: 'Close' })
if (await close.count()) await close.click({ force: true, timeout: 3000 }).catch(() => undefined)

const dump = await page.evaluate(() => {
  const root = window.__stallRoot
  if (!root) return { missing: true, box: window.__stallBox ?? null }
  root.updateMatrixWorld(true)
  const rows = []
  const box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }
  root.traverse((node) => {
    if (!node.isMesh) return
    const materials = Array.isArray(node.material) ? node.material : [node.material]
    node.geometry.computeBoundingBox()
    const world = node.matrixWorld.elements
    rows.push({
      name: node.name,
      visible: node.visible,
      castShadow: node.castShadow,
      materials: materials.map((material) => ({
        name: material.name,
        type: material.type,
        hex: material.color?.getHexString?.() ?? null,
        metalness: material.metalness ?? null,
        roughness: material.roughness ?? null,
        map: Boolean(material.map),
        lights: material.lights ?? null,
        side: material.side,
        vertexColors: material.vertexColors ?? null,
        transparent: material.transparent,
        opacity: material.opacity,
      })),
    })
  })
  const parent = root.parent
  return {
    scale: root.scale.toArray(),
    position: root.position.toArray(),
    rotation: [root.rotation.x, root.rotation.y, root.rotation.z],
    parentPosition: parent?.position?.toArray?.() ?? null,
    parentWorld: parent ? parent.getWorldPosition(new parent.position.constructor()).toArray() : null,
    childCount: root.children.length,
    rows,
    box: window.__stallBox ?? null,
    world: worldPoint(root),
  }

  function worldPoint(object) {
    const e = object.matrixWorld.elements
    return [e[12], e[13], e[14]]
  }
})

await page.screenshot({ path: 'test-results/ats/inspect.png', timeout: 60000, animations: 'disabled' })
fs.writeFileSync('test-results/ats/inspect.json', JSON.stringify({ errors, dump }, null, 2))
await browser.close()
console.log(JSON.stringify({ errors, missing: dump.missing, scale: dump.scale, position: dump.position, world: dump.world, box: dump.box, count: dump.rows?.length, names: dump.rows?.map((row) => row.name) }, null, 2))

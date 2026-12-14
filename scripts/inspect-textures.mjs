import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/models')
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)

for (const name of fs.readdirSync(ROOT).filter((n) => /\.(glb|gltf)$/i.test(n)).sort()) {
  const file = path.join(ROOT, name)
  const doc = await io.read(file)
  const root = doc.getRoot()
  let tex = 0
  let mesh = 0
  const rows = []
  for (const t of root.listTextures()) {
    const n = t.getImage()?.byteLength ?? 0
    tex += n
    const [w, h] = t.getSize() || [0, 0]
    rows.push({ w, h, mime: t.getMimeType(), mb: +(n / 1e6).toFixed(2), name: t.getName() })
  }
  for (const a of root.listAccessors()) mesh += a.getArray()?.byteLength || 0
  rows.sort((a, b) => b.mb - a.mb)
  console.log(`\n=== ${name}  file=${(fs.statSync(file).size / 1e6).toFixed(1)}MB tex=${(tex / 1e6).toFixed(1)}MB mesh=${(mesh / 1e6).toFixed(1)}MB ===`)
  for (const r of rows.slice(0, 12)) {
    console.log(`  ${r.w}x${r.h}  ${r.mime.padEnd(12)} ${r.mb}MB  ${r.name || ''}`)
  }
  if (!rows.length) console.log('  (no textures)')
}

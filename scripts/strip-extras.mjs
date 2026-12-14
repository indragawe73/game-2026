/**
 * Strip unused CAD/exporter extras from GLBs.
 * Safe for Three.js: extras are never read by the game renderer.
 */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/models')
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)

const clear = (prop) => {
  const extras = prop.getExtras()
  if (extras && Object.keys(extras).length) prop.setExtras({})
}

for (const name of fs.readdirSync(ROOT).filter((n) => n.endsWith('.glb')).sort()) {
  const file = path.join(ROOT, name)
  const before = fs.statSync(file).size
  const doc = await io.read(file)
  const root = doc.getRoot()

  let cleared = 0
  for (const list of [
    root.listNodes(),
    root.listMeshes(),
    root.listMaterials(),
    root.listTextures(),
    root.listScenes(),
  ]) {
    for (const item of list) {
      const extras = item.getExtras()
      if (extras && Object.keys(extras).length) {
        item.setExtras({})
        cleared += 1
      }
    }
  }
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const extras = prim.getExtras()
      if (extras && Object.keys(extras).length) {
        prim.setExtras({})
        cleared += 1
      }
    }
  }

  if (!cleared) {
    console.log(`OK    ${name}`)
    continue
  }

  await io.write(file, doc)
  const after = fs.statSync(file).size
  console.log(
    `STRIP ${name.padEnd(28)} ${(before / 1e6).toFixed(1)} → ${(after / 1e6).toFixed(1)} MB  (cleared ${cleared})`,
  )
}

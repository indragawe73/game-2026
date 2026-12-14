import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import fs from 'fs'

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)

for (const file of ['public/models/carnival.glb', 'public/models/summer-cottage.glb']) {
  const bin = fs.readFileSync(file)
  const jsonLen = bin.readUInt32LE(12)
  const json = JSON.parse(bin.subarray(20, 20 + jsonLen).toString('utf8'))
  const binChunk = bin.length - (20 + jsonLen + 8)

  const doc = await io.read(file)
  const root = doc.getRoot()
  let accessorBytes = 0
  const byAttr = {}
  for (const a of root.listAccessors()) accessorBytes += a.getArray()?.byteLength || 0
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      for (const sem of prim.listSemantics()) {
        const a = prim.getAttribute(sem)
        byAttr[sem] = (byAttr[sem] || 0) + (a?.getArray()?.byteLength || 0)
      }
      const idx = prim.getIndices()
      if (idx) byAttr.INDICES = (byAttr.INDICES || 0) + (idx.getArray()?.byteLength || 0)
    }
  }

  const accessors = json.accessors?.length || 0
  const bufferViews = json.bufferViews?.length || 0
  const buffers = json.buffers || []
  console.log('\n', file)
  console.log('  fileMB', (bin.length / 1e6).toFixed(1), 'jsonKB', (jsonLen / 1024).toFixed(0), 'binChunkMB', (binChunk / 1e6).toFixed(1))
  console.log('  buffers', buffers.map((b) => ((b.byteLength || 0) / 1e6).toFixed(1) + 'MB').join(', '))
  console.log('  accessors', accessors, 'bufferViews', bufferViews, 'accessorDataMB', (accessorBytes / 1e6).toFixed(1))
  console.log('  meshes', root.listMeshes().length, 'nodes', root.listNodes().length)
  console.log('  byAttrMB', Object.fromEntries(Object.entries(byAttr).map(([k, v]) => [k, +(v / 1e6).toFixed(2)])))
}

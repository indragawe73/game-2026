/**
 * Safe texture-only pass: resize any texture above MAX px.
 * Does NOT simplify, meshopt, weld, or prune meshes.
 */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { textureCompress } from '@gltf-transform/functions'
import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/models')
const MAX = 2048
const QUALITY = 82

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)

const files = fs
  .readdirSync(ROOT)
  .filter((name) => name.endsWith('.glb') || name.endsWith('.gltf'))
  .sort()

const summarize = (doc) => {
  const textures = doc.getRoot().listTextures().map((t) => {
    const size = t.getSize() || [0, 0]
    const bytes = t.getImage()?.byteLength ?? 0
    return { w: size[0], h: size[1], mime: t.getMimeType(), kb: Math.round(bytes / 1024) }
  })
  const maxEdge = textures.reduce((m, t) => Math.max(m, t.w, t.h), 0)
  return { count: textures.length, maxEdge, textures }
}

for (const name of files) {
  const file = path.join(ROOT, name)
  const beforeBytes = fs.statSync(file).size
  const doc = await io.read(file)
  const before = summarize(doc)

  if (before.count === 0) {
    console.log(`SKIP  ${name}  (no textures, ${(beforeBytes / 1e6).toFixed(1)} MB)`)
    continue
  }
  if (before.maxEdge <= MAX) {
    console.log(`OK    ${name}  max ${before.maxEdge}px  ${(beforeBytes / 1e6).toFixed(1)} MB`)
    continue
  }

  console.log(`FIX   ${name}  max ${before.maxEdge}px → ${MAX}px …`)

  // Resize first (geometry untouched).
  const { resize } = await import('@gltf-transform/functions')
  await doc.transform(resize({ width: MAX, height: MAX }))

  // Re-encode: JPEG when no alpha needed, PNG when alpha/normal-ish stays fine as jpeg too for most PBR maps.
  // Keep PNG for baseColor that needs alpha; otherwise JPEG to avoid EXT_texture_webp.
  await doc.transform(
    textureCompress({
      encoder: sharp,
      targetFormat: 'jpeg',
      quality: QUALITY,
      resize: [MAX, MAX],
      slots: /(normal|metallic|occlusion|emissive)/i,
    }),
    textureCompress({
      encoder: sharp,
      targetFormat: 'png',
      slots: /baseColor/i,
      resize: [MAX, MAX],
    }),
  )

  // Drop unused webp extension if any texture was converted away from it.
  for (const ext of [
    ...doc.getRoot().listExtensionsRequired(),
    ...doc.getRoot().listExtensionsUsed(),
  ]) {
    if (ext.extensionName !== 'EXT_texture_webp') continue
    const stillWebp = doc.getRoot().listTextures().some((t) => t.getMimeType() === 'image/webp')
    if (!stillWebp) ext.dispose()
  }

  await io.write(file, doc)
  const afterBytes = fs.statSync(file).size
  const after = summarize(await io.read(file))
  console.log(
    `  → ${(beforeBytes / 1e6).toFixed(1)} MB → ${(afterBytes / 1e6).toFixed(1)} MB  max ${after.maxEdge}px  tex ${after.count}`,
  )
}

console.log('Done.')

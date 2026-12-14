import {
  CanvasTexture,
  DoubleSide,
  MeshStandardMaterial,
  SRGBColorSpace,
  type Side,
  type Texture,
} from 'three'

export type Materials = {
  terrain: MeshStandardMaterial
  road: MeshStandardMaterial
  earth: MeshStandardMaterial
  edge: MeshStandardMaterial
  curb: MeshStandardMaterial
  line: MeshStandardMaterial
  water: MeshStandardMaterial
  mountain: MeshStandardMaterial
  mountainFar: MeshStandardMaterial
  moon: MeshStandardMaterial
  leaf: MeshStandardMaterial
  leafMid: MeshStandardMaterial
  leafDark: MeshStandardMaterial
  trunk: MeshStandardMaterial
  wood: MeshStandardMaterial
  stone: MeshStandardMaterial
  facade: MeshStandardMaterial
  trim: MeshStandardMaterial
  accent: MeshStandardMaterial
  screen: MeshStandardMaterial
  lamp: MeshStandardMaterial
  metal: MeshStandardMaterial
  skin: MeshStandardMaterial
  hair: MeshStandardMaterial
  jacket: MeshStandardMaterial
  pants: MeshStandardMaterial
  shoes: MeshStandardMaterial
  book: MeshStandardMaterial
  eye: MeshStandardMaterial
  iris: MeshStandardMaterial
  taxi: MeshStandardMaterial
  sand: MeshStandardMaterial
  indigo: MeshStandardMaterial
}

type StandardOptions = {
  roughness?: number
  metalness?: number
  emissive?: string
  emissiveIntensity?: number
  map?: Texture
  side?: Side
  vertexColors?: boolean
}

const standard = (color: string, extras: StandardOptions = {}) =>
  new MeshStandardMaterial({ color, roughness: 0.86, metalness: 0.02, ...extras })

const windowTexture = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) return null
  context.fillStyle = '#1b2233'
  context.fillRect(0, 0, 128, 256)
  for (let y = 18; y < 246; y += 34) {
    for (let x = 12; x < 118; x += 24) {
      context.fillStyle = (x + y) % 48 === 0 ? '#d7e6ff' : '#8fb4e6'
      context.globalAlpha = 0.45 + ((x * y) % 5) * 0.08
      context.fillRect(x, y, 12, 18)
    }
  }
  context.globalAlpha = 1
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

export const createMaterials = (): Materials => {
  const windows = windowTexture()
  return {
    terrain: standard('#ffffff', { vertexColors: true, roughness: 0.94, metalness: 0, side: DoubleSide }),
    road: standard('#3c4e46', { roughness: 0.92, side: DoubleSide }),
    earth: standard('#6a5134', { roughness: 0.96, side: DoubleSide }),
    edge: standard('#cbb992', { roughness: 0.82, side: DoubleSide }),
    curb: standard('#1a140e', { roughness: 1, side: DoubleSide }),
    line: standard('#ffefcd', { roughness: 0.62, emissive: '#f8a41e', emissiveIntensity: 0.18, side: DoubleSide }),
    water: standard('#0c3f36', { roughness: 0.62, metalness: 0.08 }),
    mountain: standard('#1d5a3a', { roughness: 1 }),
    mountainFar: standard('#0e3a2a', { roughness: 1 }),
    moon: standard('#ffefcd', { emissive: '#ffefcd', emissiveIntensity: 0.55, roughness: 1 }),
    leaf: standard('#2f8a4e', { roughness: 0.86 }),
    leafMid: standard('#1f6a40', { roughness: 0.9 }),
    leafDark: standard('#145233', { roughness: 0.92 }),
    trunk: standard('#6b4530', { roughness: 0.96 }),
    wood: standard('#a07858', { roughness: 0.8 }),
    stone: standard('#1b5c3c'),
    facade: standard('#d5deee', { map: windows ?? undefined, roughness: 0.78 }),
    trim: standard('#151822', { roughness: 0.7 }),
    accent: standard('#f8a41e', { emissive: '#f8a41e', emissiveIntensity: 0.28, roughness: 0.5 }),
    screen: standard('#ffefcd', { emissive: '#f8a41e', emissiveIntensity: 0.55, roughness: 0.35 }),
    lamp: standard('#ffefcd', { emissive: '#f8a41e', emissiveIntensity: 0.7, roughness: 0.4 }),
    metal: standard('#9aa3b5', { metalness: 0.55, roughness: 0.35 }),
    skin: standard('#c9956c', { roughness: 0.62 }),
    hair: standard('#1c140f', { roughness: 0.9 }),
    jacket: standard('#f3eadf', { roughness: 0.72 }),
    pants: standard('#3c4660', { roughness: 0.84 }),
    shoes: standard('#12141c', { roughness: 0.7 }),
    book: standard('#f8a41e', { roughness: 0.7 }),
    eye: standard('#f7f4ee', { roughness: 0.28, emissive: '#f7f4ee', emissiveIntensity: 0.35 }),
    iris: standard('#4a2e22', { roughness: 0.4 }),
    taxi: standard('#1d4e89', { roughness: 0.42, metalness: 0.12 }),
    sand: standard('#d9c4a2', { roughness: 0.88 }),
    indigo: standard('#2a365f', { roughness: 0.72 }),
  }
}

export const disposeMaterials = (materials: Materials) => {
  const textures = new Set<Texture>()
  Object.values(materials).forEach((material) => {
    if (material.map) textures.add(material.map)
    material.dispose()
  })
  textures.forEach((texture) => texture.dispose())
}

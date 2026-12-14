import { BufferAttribute, PlaneGeometry, Vector3 } from 'three'
import { getJourneyCurve } from './splinePath'

let samples: Vector3[] | null = null

export const getPathSamples = () => {
  if (!samples) samples = getJourneyCurve().getSpacedPoints(160)
  return samples
}

export const samplePathHeight = (x: number, z: number, points = getPathSamples()) => {
  let nearest = Infinity
  let y = 0
  for (const point of points) {
    const dx = x - point.x
    const dz = z - point.z
    const distance = dx * dx + dz * dz
    if (distance < nearest) {
      nearest = distance
      y = point.y
    }
  }
  return { distance: Math.sqrt(nearest), y }
}

let ravineAnchor: { x: number; z: number } | null = null

const getRavineAnchor = () => {
  if (!ravineAnchor) {
    const point = getJourneyCurve().getPointAt(0.5)
    ravineAnchor = { x: point.x, z: point.z }
  }
  return ravineAnchor
}

/** A notch under one company-to-company step so the road reads as a short bridge. */
export const ravineDepth = (x: number, z: number) => {
  const anchor = getRavineAnchor()
  const dx = (x - anchor.x) / 5.2
  const dz = (z - anchor.z) / 3.8
  const d = dx * dx + dz * dz
  if (d >= 1) return 0
  return (1 - d) * 1.45
}

export const sampleGround = (x: number, z: number) => {
  const path = samplePathHeight(x, z)
  const radial = Math.hypot(x * 0.74, (z - 14) * 0.62)
  const island = 1 - smooth(10, 42, radial)
  let height = -1.15 + island * 1.08

  if (path.distance < 14) {
    const influence = 1 - smooth(2.4, 12, path.distance)
    const bed = path.y - 0.06
    height = height * (1 - influence) + bed * influence
  }

  const notch = ravineDepth(x, z)
  if (notch > 0 && path.distance > 1.15) {
    height -= notch * smooth(1.15, 2.7, path.distance)
  }

  if (path.distance > 4.2) {
    const wave = Math.sin(x * 0.33) * Math.cos(z * 0.21) * 0.16
    height += wave * smooth(4.2, 7.5, path.distance)
  }

  // Raised banks beside the corridor keep the road readable and close off the outer island.
  if (path.distance > 8.4 && path.distance < 13.8) {
    const bank = smooth(8.4, 10.1, path.distance) * (1 - smooth(12.1, 13.8, path.distance))
    height += bank * 0.62
  }

  return { height, distance: path.distance, pathY: path.y }
}

export const terrainHeight = (x: number, z: number) => sampleGround(x, z).height

export const getRavineSpan = () => {
  const curve = getJourneyCurve()
  let start = 1
  let end = 0
  const point = new Vector3()
  for (let i = 0; i <= 220; i += 1) {
    const u = i / 220
    curve.getPointAt(u, point)
    if (ravineDepth(point.x, point.z) > 0.2) {
      start = Math.min(start, u)
      end = Math.max(end, u)
    }
  }
  if (end <= start) return null
  return { u0: Math.max(0, start - 0.015), u1: Math.min(1, end + 0.015) }
}

const smooth = (edge0: number, edge1: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

export const createTerrainGeometry = () => {
  const geo = new PlaneGeometry(104, 104, 100, 100)
  geo.rotateX(-Math.PI / 2)
  const position = geo.attributes.position
  const colors = new Float32Array(position.count * 3)
  const shade = { r: 0.02, g: 0.22, b: 0.13 }
  const meadow = { r: 0.13, g: 0.42, b: 0.24 }
  const earth = { r: 0.42, g: 0.32, b: 0.18 }
  const ridge = { r: 0.5, g: 0.42, b: 0.26 }

  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i) - 2
    const z = position.getZ(i) + 18
    const ground = sampleGround(x, z)
    position.setX(i, x)
    position.setY(i, ground.height)
    position.setZ(i, z)

    const heightT = Math.min(1, Math.max(0, (ground.height + 1.25) / 2.3))
    let r = shade.r + (meadow.r - shade.r) * heightT
    let g = shade.g + (meadow.g - shade.g) * heightT
    let b = shade.b + (meadow.b - shade.b) * heightT
    if (ground.distance > 1.2 && ground.distance < 3.7) {
      const band = 1 - Math.abs(ground.distance - 2.3) / 1.4
      const mix = Math.max(0, band) * 0.72
      r = r * (1 - mix) + earth.r * mix
      g = g * (1 - mix) + earth.g * mix
      b = b * (1 - mix) + earth.b * mix
    }
    if (ground.height > 0.2) {
      const mix = Math.min(1, (ground.height - 0.2) / 0.55) * 0.5
      r = r * (1 - mix) + ridge.r * mix
      g = g * (1 - mix) + ridge.g * mix
      b = b * (1 - mix) + ridge.b * mix
    }
    const speck = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453
    const grain = (speck - Math.floor(speck) - 0.5) * 0.035
    r += grain
    g += grain * 0.7
    colors[i * 3] = r
    colors[i * 3 + 1] = g
    colors[i * 3 + 2] = b
  }

  geo.setAttribute('color', new BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

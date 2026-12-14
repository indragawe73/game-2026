import { mulberry32 } from '../utils/random'
import { checkpoints } from './checkpoints'

/** Local circles covering the ATS exhibition stall without extending past its walls. */
const EXHIBITION_COLLIDERS = [-2.65, -0.88, 0.88, 2.65].flatMap((x) =>
  [-1.32, 1.22].map((z) => ({ x, z, r: 1.45 })),
)

export type Collider = {
  x: number
  z: number
  r: number
}

export type ScatterItem = {
  x: number
  z: number
  s: number
  tone: number
}

export const ISLAND_RX = 78
export const ISLAND_RZ = 72
export const SPAWN = { x: 0, z: 20, yaw: Math.PI }

export const islandMetric = (x: number, z: number) => Math.hypot(x / ISLAND_RX, z / ISLAND_RZ)

/** Sign stands in front of the building that now sits on the checkpoint circle. */
export const checkpointSignZ = (id: string, kind: string) => {
  if (id === 'bluebird') return 5.2
  if (id === 'contact') return 2.6
  if (
    id === 'homecredit' ||
    id === 'klikeat' ||
    id === 'docart' ||
    id === 'blanja' ||
    id === 'ats' ||
    id === 'klema' ||
    id === 'orbit-3'
  ) {
    return 4.5
  }
  if (kind === 'career' || kind === 'project') return 2.4
  return -1.6
}

const flatten = (x: number, z: number, height: number) => {
  let next = height
  const ring = Math.abs(Math.hypot(x, z) - 58)
  if (ring < 5.5) next *= 0.22
  for (const item of checkpoints) {
    const dist = Math.hypot(x - item.x, z - item.z)
    if (dist < 7) {
      const t = dist / 7
      next = next * t + 0.18 * (1 - t)
    }
  }
  const spawnDist = Math.hypot(x - SPAWN.x, z - SPAWN.z)
  if (spawnDist < 8) next *= spawnDist / 8
  return next
}

export const TERRAIN_WIDTH = 170
export const TERRAIN_DEPTH = 156
export const TERRAIN_SEG_X = 96
export const TERRAIN_SEG_Z = 88

export const groundHeight = (x: number, z: number) => {
  const metric = islandMetric(x, z)
  if (metric > 1.02) return -0.7
  const shore = Math.max(0, 1 - metric)
  const hills =
    Math.sin(x * 0.065) * Math.cos(z * 0.055) * 0.9 +
    Math.sin((x + z) * 0.03) * 0.42 +
    Math.cos(x * 0.02 - z * 0.025) * 0.28
  const base = 0.12 + hills * shore
  const sandDrop = metric > 0.9 ? (metric - 0.9) * 1.4 : 0
  return flatten(x, z, base) - sandDrop
}

const terrainVertexHeight = (ix: number, iy: number) => {
  const x = ix * (TERRAIN_WIDTH / TERRAIN_SEG_X) - TERRAIN_WIDTH / 2
  const z = iy * (TERRAIN_DEPTH / TERRAIN_SEG_Z) - TERRAIN_DEPTH / 2
  return groundHeight(x, z)
}

/** Height of the rendered terrain triangles, which can sit above `groundHeight` between vertices. */
export const terrainSurfaceHeight = (x: number, z: number) => {
  const halfW = TERRAIN_WIDTH / 2
  const halfD = TERRAIN_DEPTH / 2
  if (x <= -halfW || x >= halfW || z <= -halfD || z >= halfD) return groundHeight(x, z)

  const segW = TERRAIN_WIDTH / TERRAIN_SEG_X
  const segD = TERRAIN_DEPTH / TERRAIN_SEG_Z
  const gx = (x + halfW) / segW
  const gz = (z + halfD) / segD
  const ix = Math.min(TERRAIN_SEG_X - 1, Math.max(0, Math.floor(gx)))
  const iy = Math.min(TERRAIN_SEG_Z - 1, Math.max(0, Math.floor(gz)))
  const tx = gx - ix
  const tz = gz - iy

  const ha = terrainVertexHeight(ix, iy)
  const hb = terrainVertexHeight(ix, iy + 1)
  const hc = terrainVertexHeight(ix + 1, iy + 1)
  const hd = terrainVertexHeight(ix + 1, iy)

  if (tx + tz <= 1) return ha + tz * (hb - ha) + tx * (hd - ha)
  const alongC = tx + tz - 1
  const alongD = 1 - tz
  return hb + alongC * (hc - hb) + alongD * (hd - hb)
}

export const groundTint = (x: number, z: number): [number, number, number] => {
  const metric = islandMetric(x, z)
  const ring = Math.abs(Math.hypot(x, z) - 58)
  const beach = Math.hypot(x, z - 10)
  if (beach < 16) {
    const foam = Math.max(0, 1 - beach / 16)
    return [0.91 - foam * 0.05, 0.8 - foam * 0.08, 0.54 - foam * 0.1]
  }
  if (metric > 0.88) return [0.86, 0.74, 0.48]
  if (ring < 4.4) return [0.72, 0.58, 0.38]
  for (const item of checkpoints) {
    if (Math.hypot(x - item.x, z - item.z) < 4.2) return [0.78, 0.64, 0.42]
  }
  const n = Math.sin(x * 0.35) * Math.cos(z * 0.28)
  return [0.3 + n * 0.03, 0.56 + n * 0.05, 0.24 + n * 0.02]
}

const blocked = (x: number, z: number) => {
  if (islandMetric(x, z) > 0.84 || islandMetric(x, z) < 0.08) return true
  if (Math.abs(Math.hypot(x, z) - 58) < 6) return true
  if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 8) return true
  if (Math.hypot(x, z - 8) < 8) return true
  return checkpoints.some((item) => Math.hypot(x - item.x, z - item.z) < 11.5)
}

export const scatterTrees = (count: number): ScatterItem[] => {
  const rand = mulberry32(2026)
  const items: ScatterItem[] = []
  let guard = 0
  while (items.length < count && guard < count * 30) {
    guard += 1
    const x = (rand() - 0.5) * 150
    const z = (rand() - 0.5) * 140
    if (blocked(x, z)) continue
    items.push({ x, z, s: 0.75 + rand() * 0.7, tone: rand() })
  }
  return items
}

export const scatterRocks = (count: number): ScatterItem[] => {
  const rand = mulberry32(77)
  const items: ScatterItem[] = []
  let guard = 0
  while (items.length < count && guard < count * 30) {
    guard += 1
    const x = (rand() - 0.5) * 146
    const z = (rand() - 0.5) * 136
    if (blocked(x, z)) continue
    items.push({ x, z, s: 0.45 + rand() * 0.7, tone: rand() })
  }
  return items
}

export const trees = scatterTrees(86)
export const rocks = scatterRocks(22)

/** Set by the world so collisions follow the trees and rocks that are actually drawn. */
export const viewQuality = { low: false }

const treeRadius = (scale: number) => 0.42 * 0.56 * scale
const rockRadius = (scale: number) => 0.68 * scale

const buildColliders = (low: boolean): Collider[] => {
  const treeList = low ? trees.slice(0, 42) : trees
  const rockList = low ? rocks.slice(0, 12) : rocks
  const solids: Collider[] = [
    ...treeList.map((tree) => ({ x: tree.x, z: tree.z, r: treeRadius(tree.s) })),
    ...rockList.map((rock) => ({ x: rock.x, z: rock.z, r: rockRadius(rock.s) })),
    ...checkpoints.map((item) => ({ x: item.x, z: item.z + checkpointSignZ(item.id, item.kind), r: 0.18 })),
  ]

  for (const item of checkpoints) {
    if (item.kind === 'career' || item.kind === 'project') {
      if (item.id === 'ats') {
        for (const piece of EXHIBITION_COLLIDERS) {
          solids.push({ x: item.x + piece.x, z: item.z + piece.z, r: piece.r })
        }
      } else {
        solids.push(
          item.id === 'bluebird'
            ? { x: item.x, z: item.z, r: 4.2 }
            : item.id === 'klikeat' ||
                item.id === 'homecredit' ||
                item.id === 'docart' ||
                item.id === 'blanja' ||
                item.id === 'klema' ||
                item.id === 'orbit-3'
              ? { x: item.x, z: item.z, r: 3.9 }
              : { x: item.x, z: item.z, r: 0.92 },
        )
      }
    }
    if (item.id === 'contact') {
      solids.push({ x: item.x, z: item.z, r: 1.35 })
    }
  }

  for (let index = 0; index < 5; index += 1) {
    solids.push({ x: (index - 2) * 1.5, z: 6, r: 0.55 })
  }
  solids.push({ x: -4.8, z: 7.5, r: 0.45 }, { x: 4.6, z: 8.1, r: 0.45 })
  return solids
}

const fullColliders = buildColliders(false)
const lowColliders = buildColliders(true)

export const activeColliders = () => (viewQuality.low ? lowColliders : fullColliders)

export const staticColliders = fullColliders

export const keepOnIsland = (x: number, z: number) => {
  const metric = islandMetric(x, z)
  if (metric <= 0.93) return { x, z, hit: false }
  const scale = 0.93 / metric
  return { x: x * scale, z: z * scale, hit: true }
}

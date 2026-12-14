import { Vector3 } from 'three'
import { careerCheckpoints } from '../data/checkpoints'
import { placeOnPath } from './placements'
import { careerRoute } from './careerRoute'
import { samplePathHeight } from './terrain'

/** Finite island that contains the whole career road. Nothing outside this box is part of the journey. */
export const WORLD_BOUNDS = {
  minX: -34,
  maxX: 34,
  minZ: -32,
  maxZ: 58,
  corridor: 8.2,
  edgeSoft: 26,
} as const

export const isInsideWorld = (x: number, z: number) =>
  x >= WORLD_BOUNDS.minX && x <= WORLD_BOUNDS.maxX && z >= WORLD_BOUNDS.minZ && z <= WORLD_BOUNDS.maxZ

export const distanceToRoute = (x: number, z: number) => samplePathHeight(x, z).distance

export const isInsideCorridor = (x: number, z: number) => distanceToRoute(x, z) <= WORLD_BOUNDS.corridor

export const clampToWorld = (x: number, z: number) => ({
  x: Math.min(WORLD_BOUNDS.maxX, Math.max(WORLD_BOUNDS.minX, x)),
  z: Math.min(WORLD_BOUNDS.maxZ, Math.max(WORLD_BOUNDS.minZ, z)),
})

export type LocalZone = {
  id: string
  index: number
  x: number
  z: number
  radius: number
}

let zones: LocalZone[] | null = null

/** Small landmark clearings. Inspection stays inside the active zone and never leaves the road journey. */
export const localExplorationZones = (): readonly LocalZone[] => {
  if (zones) return zones
  zones = careerCheckpoints().map((checkpoint) => {
    const spot = placeOnPath(checkpoint.routeProgress, 2.35, 0.4)
    return {
      id: checkpoint.id,
      index: checkpoint.index,
      x: spot.position.x,
      z: spot.position.z,
      radius: checkpoint.radius,
    }
  })
  return zones
}

export const isInsideLocalZone = (index: number, x: number, z: number) => {
  const zone = localExplorationZones()[index]
  if (!zone) return false
  return Math.hypot(x - zone.x, z - zone.z) <= zone.radius
}

export const routeStaysBounded = () => {
  const point = new Vector3()
  for (let step = 0; step <= 80; step += 1) {
    careerRoute.getPositionAtProgress(step / 80, point)
    if (!isInsideWorld(point.x, point.z)) return false
    if (!isInsideCorridor(point.x, point.z)) return false
  }
  return true
}

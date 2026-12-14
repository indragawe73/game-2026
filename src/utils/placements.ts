import { Vector3 } from 'three'
import { getJourneyCurve } from './splinePath'
import { terrainHeight } from './terrain'

export type Placement = {
  position: Vector3
  rotation: number
}

export const placeOnPath = (u: number, side: number, forward = 0, facing: 'road' | 'path' = 'road'): Placement => {
  const curve = getJourneyCurve()
  const clamped = Math.min(0.999, Math.max(0.001, u))
  const position = curve.getPointAt(clamped)
  const tangent = curve.getTangentAt(clamped).normalize()
  const sideDir = new Vector3().crossVectors(new Vector3(0, 1, 0), tangent)
  if (sideDir.lengthSq() < 1e-8) sideDir.set(1, 0, 0)
  sideDir.normalize()
  position.addScaledVector(sideDir, side)
  position.addScaledVector(tangent, forward)
  position.y = terrainHeight(position.x, position.z)
  const towardRoad = side >= 0 ? sideDir.clone().multiplyScalar(-1) : sideDir.clone()
  const facingDir = facing === 'path' ? tangent : towardRoad
  return { position, rotation: Math.atan2(facingDir.x, facingDir.z) }
}

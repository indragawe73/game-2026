import { Vector3 } from 'three'
import { mulberry32 } from './random'
import { getJourneyCurve } from './splinePath'
import { terrainHeight, samplePathHeight } from './terrain'

export type ScatterItem = {
  position: [number, number, number]
  rotation: number
  scale: number
  variant: number
}

/** Trees stand in small groups beside the road, alternating sides, never on the spline. */
export const scatterTrees = (count: number): ScatterItem[] => {
  const curve = getJourneyCurve()
  const point = new Vector3()
  const tangent = new Vector3()
  const side = new Vector3()
  const trees: ScatterItem[] = []
  const clusters = Math.max(1, Math.ceil(count / 3))
  const members: readonly (readonly [number, number, number, number])[] = [
    [5.1, 0.2, 0, 1],
    [6.4, 1.3, 1, 1],
    [5.6, -0.9, 2, 1],
    [8.6, 0.4, 0, -1],
  ]

  for (let cluster = 0; cluster < clusters && trees.length < count; cluster += 1) {
    const u = 0.05 + (0.9 * cluster) / Math.max(clusters - 1, 1)
    const clamped = Math.min(0.999, Math.max(0.001, u))
    curve.getPointAt(clamped, point)
    curve.getTangentAt(clamped, tangent)
    side.crossVectors(new Vector3(0, 1, 0), tangent)
    if (side.lengthSq() < 1e-6) continue
    side.normalize()
    members.forEach(([distance, along, variant, sign], member) => {
      if (trees.length >= count) return
      if (sign < 0 && cluster % 2 === 1) return
      const x = point.x + side.x * sign * distance + tangent.x * along
      const z = point.z + side.z * sign * distance + tangent.z * along
      if (samplePathHeight(x, z).distance < 2.35) return
      if (Math.hypot(x * 0.74, (z - 14) * 0.64) > 36) return
      const y = terrainHeight(x, z)
      if (y < -0.4) return
      trees.push({
        position: [x, y, z],
        rotation: cluster * 0.65 + member * 0.4,
        scale: 0.82 + member * 0.16 + (cluster % 2) * 0.08,
        variant: (variant + cluster) % 3,
      })
    })
  }
  return trees
}

export const scatterRocks = (count: number): ScatterItem[] => {
  const random = mulberry32(77)
  const rocks: ScatterItem[] = []
  let guard = 0
  while (rocks.length < count && guard < count * 40) {
    guard += 1
    const x = (random() - 0.4) * 50
    const z = random() * 44
    const { distance } = samplePathHeight(x, z)
    if (distance < 2.5 || distance > 6.5) continue
    const y = terrainHeight(x, z)
    if (y < -0.35) continue
    rocks.push({
      position: [x, y + 0.04, z],
      rotation: random() * Math.PI,
      scale: 0.16 + random() * 0.22,
      variant: 0,
    })
  }
  return rocks
}

import { Vector3 } from 'three'
import { careerCheckpoints } from '../data/checkpoints'
import { getJourneyCurve, getPathDistance } from './splinePath'

const clampSample = (progress: number) => Math.min(0.999, Math.max(0.001, progress))

export type CareerRoute = {
  getPositionAtProgress: (progress: number, target?: Vector3) => Vector3
  getTangentAtProgress: (progress: number, target?: Vector3) => Vector3
  getCheckpointProgress: (id: string) => number
  getNearestProgress: (position: Vector3) => number
  getDistanceAtProgress: (progress: number) => number
}

/**
 * Shared career route. Character, camera, landmarks, and bounds all sample this path.
 * Progress is the normalized distance along the spline, from 0 to 1.
 */
export const careerRoute: CareerRoute = {
  getPositionAtProgress(progress, target = new Vector3()) {
    return getJourneyCurve().getPointAt(clampSample(progress), target)
  },
  getTangentAtProgress(progress, target = new Vector3()) {
    return getJourneyCurve().getTangentAt(clampSample(progress), target)
  },
  getCheckpointProgress(id) {
    return careerCheckpoints().find((item) => item.id === id)?.routeProgress ?? 0
  },
  getNearestProgress(position) {
    const curve = getJourneyCurve()
    const point = new Vector3()
    let best = 0
    let bestDistance = Infinity
    for (let step = 0; step <= 160; step += 1) {
      const u = step / 160
      curve.getPointAt(clampSample(u), point)
      const distance = point.distanceToSquared(position)
      if (distance < bestDistance) {
        bestDistance = distance
        best = u
      }
    }
    return best
  },
  getDistanceAtProgress(progress) {
    return getPathDistance(progress)
  },
}

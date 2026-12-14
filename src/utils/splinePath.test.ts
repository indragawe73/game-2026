import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { getJourneyCurve, getPathDistance, WAYPOINTS } from './splinePath'

describe('journey path', () => {
  it('builds a long continuous curve', () => {
    const curve = getJourneyCurve()
    const length = getPathDistance(1)
    expect(length).toBeGreaterThan(40)
    expect(WAYPOINTS.length).toBeGreaterThan(8)
    const point = new Vector3()
    const previous = new Vector3()
    const tangent = new Vector3()
    const previousTangent = curve.getTangentAt(0.01)
    for (let step = 1; step <= 80; step += 1) {
      const u = step / 80
      curve.getPointAt(u, point)
      expect(point.x).not.toBeNaN()
      expect(point.y).not.toBeNaN()
      expect(point.z).not.toBeNaN()
      if (step > 1) expect(point.distanceTo(previous)).toBeGreaterThan(0.05)
      curve.getTangentAt(Math.min(u, 0.999), tangent)
      expect(previousTangent.dot(tangent)).toBeGreaterThan(0.2)
      previous.copy(point)
      previousTangent.copy(tangent)
    }
  })
})

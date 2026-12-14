import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { careerCheckpoints } from '../data/checkpoints'
import { featuredExperience } from '../data/experience'
import { careerRoute } from './careerRoute'
import { getExperienceIndex } from './progress'
import { isInsideLocalZone, isInsideWorld, localExplorationZones, routeStaysBounded } from './worldBounds'
import { placeOnPath } from './placements'
import { CAMERA_BEATS, placeExperienceCamera, sampleCameraBeat } from '../animations/cameraAnimation'
import { terrainHeight } from './terrain'

describe('career route', () => {
  it('samples the same continuous path used by the journey', () => {
    const start = careerRoute.getPositionAtProgress(0)
    const end = careerRoute.getPositionAtProgress(1)
    expect(start.distanceTo(end)).toBeGreaterThan(20)
    expect(careerRoute.getDistanceAtProgress(1)).toBeGreaterThan(40)
    const tangent = careerRoute.getTangentAtProgress(0.4)
    expect(tangent.length()).toBeGreaterThan(0.5)
  })

  it('keeps every sampled point inside the designed world', () => {
    expect(routeStaysBounded()).toBe(true)
    const point = new Vector3()
    for (let step = 0; step <= 40; step += 1) {
      careerRoute.getPositionAtProgress(step / 40, point)
      expect(isInsideWorld(point.x, point.z)).toBe(true)
    }
  })

  it('stores one checkpoint per featured CV role', () => {
    const checkpoints = careerCheckpoints()
    expect(checkpoints.map((item) => item.id)).toEqual(featuredExperience.map((item) => item.id))
    expect(checkpoints[0].company).toContain('Orbit-3 Japan')
    expect(checkpoints[2].client).toContain('Bank BTPN Syariah')
    let previous = -1
    for (const checkpoint of checkpoints) {
      expect(checkpoint.routeProgress).toBeGreaterThan(previous)
      expect(careerRoute.getCheckpointProgress(checkpoint.id)).toBe(checkpoint.routeProgress)
      previous = checkpoint.routeProgress
      const landmark = placeOnPath(checkpoint.routeProgress, 2.35, 0.4)
      expect(isInsideLocalZone(checkpoint.index, landmark.position.x, landmark.position.z)).toBe(true)
    }
    expect(localExplorationZones()).toHaveLength(featuredExperience.length)
  })

  it('finds the nearest route progress for a path point', () => {
    const point = careerRoute.getPositionAtProgress(0.42)
    expect(careerRoute.getNearestProgress(point)).toBeCloseTo(0.42, 1)
  })

  it('restores the same company when progress moves backward', () => {
    const count = featuredExperience.length
    const forward = [0, 0.2, 0.45, 0.7, 0.95].map((value) => getExperienceIndex(value, count))
    const backward = [0.95, 0.7, 0.45, 0.2, 0].map((value) => getExperienceIndex(value, count))
    expect(backward).toEqual([...forward].reverse())
  })

  it('keeps checkpoint camera beats distinct', () => {
    const orbit = sampleCameraBeat(0.08)
    const klema = sampleCameraBeat(0.36)
    const ats = sampleCameraBeat(0.64)
    const bluebird = sampleCameraBeat(0.92)
    expect(orbit.back).toBeGreaterThan(klema.back)
    expect(ats.back).toBeGreaterThan(klema.back)
    expect(bluebird.back).toBeGreaterThan(ats.back)
    expect(bluebird.up).toBeGreaterThan(orbit.up)
    expect(CAMERA_BEATS[CAMERA_BEATS.length - 1].back).toBeGreaterThan(CAMERA_BEATS[0].back)
  })

  it('keeps the follow camera above the terrain', () => {
    const point = new Vector3()
    const tangent = new Vector3()
    const position = new Vector3()
    const look = new Vector3()
    for (let step = 0; step <= 20; step += 1) {
      const u = step / 20
      careerRoute.getPositionAtProgress(u, point)
      careerRoute.getTangentAtProgress(u, tangent)
      placeExperienceCamera(point, tangent, u, position, look)
      expect(position.y).toBeGreaterThan(terrainHeight(position.x, position.z) + 1.2)
      expect(isInsideWorld(position.x, position.z)).toBe(true)
    }
  })
})

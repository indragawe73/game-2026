import { describe, expect, it } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three'
import { featuredExperience } from '../data/experience'
import { experienceScrollFocus, scrollToPath } from '../utils/progress'
import { getJourneyCurve } from '../utils/splinePath'
import { CAMERA_BEATS, EXPERIENCE_FOV, followLambda, placeExperienceCamera, sampleCameraBeat } from './cameraAnimation'

describe('camera beats', () => {
  it('interpolates a finite follow offset', () => {
    const start = sampleCameraBeat(0)
    const end = sampleCameraBeat(1)
    expect(start.back).toBe(CAMERA_BEATS[0].back)
    expect(end.up).toBe(CAMERA_BEATS[CAMERA_BEATS.length - 1].up)
    expect(end.back).toBeGreaterThan(start.back)
    for (let step = 0; step <= 20; step += 1) {
      const beat = sampleCameraBeat(step / 20)
      expect(beat.back).toBeGreaterThan(2)
      expect(beat.up).toBeGreaterThan(1)
      expect(beat.side).toBeGreaterThan(0)
      expect(Number.isFinite(beat.fov)).toBe(true)
    }
  })

  it('carries the figure down the screen as later companies arrive', () => {
    const camera = new PerspectiveCamera(EXPERIENCE_FOV, 16 / 9, 0.1, 180)
    const curve = getJourneyCurve()
    const point = new Vector3()
    const tangent = new Vector3()
    const position = new Vector3()
    const look = new Vector3()
    const project = (progress: number) => {
      const u = Math.min(0.999, Math.max(0.001, scrollToPath(progress)))
      curve.getPointAt(u, point)
      curve.getTangentAt(u, tangent)
      placeExperienceCamera(point, tangent, u, position, look)
      camera.position.copy(position)
      camera.lookAt(look)
      camera.updateMatrixWorld()
      return point.clone().project(camera).y
    }
    const heights = featuredExperience.map((_, index) => project(experienceScrollFocus(index, featuredExperience.length)))
    for (let index = 1; index < heights.length; index += 1) {
      expect(heights[index]).toBeLessThan(heights[index - 1] - 0.08)
    }
    expect(heights[0]).toBeGreaterThan(0.15)
    expect(heights[heights.length - 1]).toBeLessThan(-0.15)
  })

  it('catches a fast camera gap without a snap rate', () => {
    expect(followLambda(0.2, 0)).toBeLessThan(followLambda(6, 0))
    expect(followLambda(0.2, 12)).toBeGreaterThan(followLambda(0.2, 0))
    expect(followLambda(20, 40)).toBeLessThan(30)
  })

  it('keeps the camera on a continuous path through the bends', () => {
    const curve = getJourneyCurve()
    const point = new Vector3()
    const tangent = new Vector3()
    const position = new Vector3()
    const look = new Vector3()
    const previous = new Vector3()
    curve.getPointAt(0.02, point)
    curve.getTangentAt(0.02, tangent)
    placeExperienceCamera(point, tangent, 0.02, previous, look)
    for (let step = 2; step <= 40; step += 1) {
      const u = step / 40
      curve.getPointAt(u, point)
      curve.getTangentAt(Math.min(u, 0.999), tangent)
      placeExperienceCamera(point, tangent, u, position, look)
      expect(position.distanceTo(previous)).toBeLessThan(3.2)
      previous.copy(position)
    }
  })
})

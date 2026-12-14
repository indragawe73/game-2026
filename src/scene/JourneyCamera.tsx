import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { PerspectiveCamera, Vector3 } from 'three'
import { followLambda, placeExperienceCamera, sampleCameraBeat } from '../animations/cameraAnimation'
import { damp } from '../animations/characterAnimation'
import { closeInspect, journeyRuntime } from '../app/journeyRuntime'
import { careerRoute } from '../utils/careerRoute'
import { placeOnPath } from '../utils/placements'
import { experienceStandPaths, scrollToPath } from '../utils/progress'
import { terrainHeight } from '../utils/terrain'
import { isInsideLocalZone } from '../utils/worldBounds'
import { experienceStageVisible } from './stageVisibility'

const stands = experienceStandPaths()

export const JourneyCamera = () => {
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const invalidate = useThree((state) => state.invalidate)
  const desired = useRef(new Vector3())
  const look = useRef(new Vector3())
  const lookSmoothed = useRef(new Vector3())
  const point = useRef(new Vector3())
  const tangent = useRef(new Vector3())
  const leadPoint = useRef(new Vector3())
  const inspectPoint = useRef(new Vector3())
  const inspectLook = useRef(new Vector3())
  const ready = useRef(false)
  const previousU = useRef(-1)
  const previousDesired = useRef(new Vector3())
  const leadVelocity = useRef(0)
  const fovTarget = useRef(camera.fov)

  const apply = (delta: number, snap: boolean) => {
    const u = scrollToPath(journeyRuntime.progress)
    const sample = Math.min(0.999, Math.max(0.001, u))
    careerRoute.getPositionAtProgress(sample, point.current)
    careerRoute.getTangentAtProgress(sample, tangent.current)
    placeExperienceCamera(point.current, tangent.current, u, desired.current, look.current)
    fovTarget.current = sampleCameraBeat(u).fov

    const du = previousU.current < 0 ? 0 : u - previousU.current
    previousU.current = u
    const instant = du / Math.max(delta, 0.008)
    leadVelocity.current = damp(leadVelocity.current, instant, 5, delta)
    const lead = Math.max(-0.01, Math.min(0.01, leadVelocity.current * 0.018))
    if (Math.abs(lead) > 0.0004) {
      const leadU = Math.min(0.999, Math.max(0.001, sample + lead))
      careerRoute.getPositionAtProgress(leadU, leadPoint.current)
      look.current.x += (leadPoint.current.x - point.current.x) * 0.45
      look.current.z += (leadPoint.current.z - point.current.z) * 0.45
    }

    const stand = stands[journeyRuntime.inspectIndex] ?? stands[0] ?? 0
    const dwelling = Math.abs(u - stand) < 0.035
    if (journeyRuntime.inspectOpen && !dwelling) closeInspect()
    const inspectTarget = journeyRuntime.inspectOpen && dwelling ? 1 : 0
    journeyRuntime.inspect = damp(journeyRuntime.inspect, inspectTarget, 3.1, delta)

    if (journeyRuntime.inspect > 0.001) {
      const landmark = placeOnPath(stand, 2.35, 0.4)
      const view = placeOnPath(stand, -1.6, -3.8)
      inspectLook.current.copy(landmark.position)
      inspectLook.current.y += 0.9
      inspectPoint.current.set(view.position.x, view.position.y + 3.15, view.position.z)
      if (!isInsideLocalZone(journeyRuntime.inspectIndex, inspectPoint.current.x, inspectPoint.current.z)) {
        inspectPoint.current.lerp(desired.current, 0.45)
      }
      const floor = terrainHeight(inspectPoint.current.x, inspectPoint.current.z) + 1.6
      if (inspectPoint.current.y < floor) inspectPoint.current.y = floor
      desired.current.lerp(inspectPoint.current, journeyRuntime.inspect)
      look.current.lerp(inspectLook.current, journeyRuntime.inspect)
    }

    const targetSpeed = previousDesired.current.distanceTo(desired.current) / Math.max(delta, 0.008)
    if (snap || !ready.current) {
      camera.position.copy(desired.current)
      lookSmoothed.current.copy(look.current)
      camera.fov = fovTarget.current
      camera.updateProjectionMatrix()
      previousDesired.current.copy(desired.current)
      ready.current = true
    } else {
      const gap = camera.position.distanceTo(desired.current)
      const k = 1 - Math.exp(-followLambda(gap, targetSpeed) * delta)
      previousDesired.current.copy(desired.current)
      camera.position.lerp(desired.current, k)
      lookSmoothed.current.lerp(look.current, k)
      if (Math.abs(camera.fov - fovTarget.current) > 0.01) {
        camera.fov = damp(camera.fov, fovTarget.current, gap > 2.2 ? 4 : 2.4, delta)
        camera.updateProjectionMatrix()
      }
    }
    camera.lookAt(lookSmoothed.current)
  }

  useLayoutEffect(() => {
    apply(0.016, true)
    invalidate()
    // Camera rig is stable for the lifetime of the canvas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, invalidate])

  useFrame((_, delta) => {
    if (!experienceStageVisible()) return
    apply(Math.min(delta, 0.05), false)
    const settled =
      camera.position.distanceToSquared(desired.current) < 0.0008 &&
      journeyRuntime.stride < 0.02 &&
      Math.abs(journeyRuntime.inspect - (journeyRuntime.inspectOpen ? 1 : 0)) < 0.01
    if (!settled) invalidate()
  })

  return null
}

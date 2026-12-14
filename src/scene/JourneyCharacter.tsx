import { useFrame } from '@react-three/fiber'
import { useCallback, useRef } from 'react'
import { Group, Object3D, Vector3 } from 'three'
import { damp, dampAngle, poseCharacter, walkWeight } from '../animations/characterAnimation'
import { journeyRuntime } from '../app/journeyRuntime'
import { careerRoute } from '../utils/careerRoute'
import { scrollToPath } from '../utils/progress'
import { getPathDistance } from '../utils/splinePath'
import { terrainHeight } from '../utils/terrain'
import { isInsideWorld } from '../utils/worldBounds'
import type { Materials } from './materials'
import { OptionalModel } from './models/OptionalModel'
import { experienceStageVisible } from './stageVisibility'

type Props = {
  materials: Materials
  shadows: boolean
}

const readStride = () => journeyRuntime.stride
/** Outward tilt of hanging GLB arms, in radians, so the hands clear the hips. */
const ARM_SPREAD = 0.12

export const JourneyCharacter = ({ materials, shadows }: Props) => {
  const root = useRef<Group>(null)
  const hips = useRef<Object3D>(null)
  const body = useRef<Object3D>(null)
  const head = useRef<Object3D>(null)
  const thighL = useRef<Object3D>(null)
  const thighR = useRef<Object3D>(null)
  const shinL = useRef<Object3D>(null)
  const shinR = useRef<Object3D>(null)
  const footL = useRef<Object3D>(null)
  const footR = useRef<Object3D>(null)
  const armL = useRef<Object3D>(null)
  const armR = useRef<Object3D>(null)
  const foreL = useRef<Object3D>(null)
  const foreR = useRef<Object3D>(null)
  const bones = { hips, body, head, thighL, thighR, shinL, shinR, footL, footR, armL, armR, foreL, foreR }
  const bonesRef = useRef(bones)
  bonesRef.current = bones

  // A rigged character.glb names its bones after these refs, so the same gait drives it.
  const attachBones = useCallback((scene: Object3D | null) => {
    for (const [name, ref] of Object.entries(bonesRef.current)) {
      ref.current = scene?.getObjectByName(name) ?? null
    }
    for (const arm of [armL.current, armR.current]) {
      const elbow = arm?.children[0]
      if (!arm || !elbow) continue
      const spread = Math.atan2(elbow.position.x, -elbow.position.y)
      arm.rotation.z = Math.sign(spread) * ARM_SPREAD - spread
    }
  }, [])
  const point = useRef(new Vector3())
  const tangent = useRef(new Vector3())
  const facing = useRef(new Vector3(0, 0, -1))
  const previousU = useRef(-1)
  const moving = useRef(0)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const rig = root.current
    if (!rig) return
    const u = scrollToPath(journeyRuntime.progress)
    const sample = Math.min(0.999, Math.max(0.001, u))
    careerRoute.getPositionAtProgress(sample, point.current)
    careerRoute.getTangentAtProgress(sample, tangent.current)
    const grounded = terrainHeight(point.current.x, point.current.z)
    point.current.y = Math.max(point.current.y, grounded)
    if (!isInsideWorld(point.current.x, point.current.z)) {
      careerRoute.getPositionAtProgress(sample, point.current)
    }
    if (tangent.current.dot(facing.current) < 0) tangent.current.multiplyScalar(-1)
    facing.current.lerp(tangent.current, 1 - Math.exp(-5 * dt)).normalize()
    // character.glb faces +Z; the path walks toward −Z, so yaw needs a half-turn.
    const yaw = Math.atan2(facing.current.x, facing.current.z) + Math.PI
    if (previousU.current < 0) {
      rig.position.copy(point.current)
      rig.rotation.y = yaw
      facing.current.copy(tangent.current).normalize()
      previousU.current = u
      return
    }
    // Position is the spline point for this progress. Do not damp it or the figure lags the scroll.
    rig.position.copy(point.current)
    rig.rotation.y = dampAngle(rig.rotation.y, yaw, 4.5, dt)
    const traveled = Math.abs(getPathDistance(u) - getPathDistance(previousU.current))
    previousU.current = u
    const speed = traveled / Math.max(dt, 0.008)
    moving.current = damp(moving.current, walkWeight(speed), 3.6, dt)
    journeyRuntime.stride = moving.current
    const pose = poseCharacter(getPathDistance(u), moving.current)
    if (hips.current) {
      hips.current.position.x = pose.sway
      hips.current.position.y = pose.bob
      hips.current.rotation.y = pose.hipYaw
    }
    if (body.current) {
      body.current.position.x = -pose.sway * 0.35
      body.current.position.y = pose.bob
      body.current.rotation.x = -pose.torsoPitch
      body.current.rotation.z = pose.torsoRoll
    }
    if (head.current) {
      head.current.rotation.x = pose.headPitch + pose.torsoPitch * 0.55
      head.current.rotation.y = pose.headYaw
    }
    if (thighL.current) thighL.current.rotation.x = pose.thighL
    if (thighR.current) thighR.current.rotation.x = pose.thighR
    if (shinL.current) shinL.current.rotation.x = pose.kneeL
    if (shinR.current) shinR.current.rotation.x = pose.kneeR
    if (footL.current) footL.current.rotation.x = -(pose.thighL + pose.kneeL)
    if (footR.current) footR.current.rotation.x = -(pose.thighR + pose.kneeR)
    if (armL.current) armL.current.rotation.x = pose.armL
    if (armR.current) armR.current.rotation.x = pose.armR
    if (foreL.current) foreL.current.rotation.x = -pose.elbowL
    if (foreR.current) foreR.current.rotation.x = -pose.elbowR
    if (moving.current > 0.02 && experienceStageVisible()) journeyRuntime.invalidate?.()
  })

  const rig = (
    <>
      <group ref={hips}>
        <group ref={thighL} position={[-0.08, 0.72, 0]}>
          <mesh position={[0, -0.19, 0]} material={materials.pants} castShadow={shadows}>
            <capsuleGeometry args={[0.048, 0.28, 3, 6]} />
          </mesh>
          <group ref={shinL} position={[0, -0.38, 0]}>
            <mesh position={[0, -0.17, 0]} material={materials.pants} castShadow={shadows}>
              <capsuleGeometry args={[0.04, 0.24, 3, 6]} />
            </mesh>
            <group ref={footL} position={[0, -0.34, 0]}>
              <mesh position={[0, -0.015, 0.04]} material={materials.shoes}>
                <boxGeometry args={[0.09, 0.045, 0.16]} />
              </mesh>
            </group>
          </group>
        </group>
        <group ref={thighR} position={[0.08, 0.72, 0]}>
          <mesh position={[0, -0.19, 0]} material={materials.pants} castShadow={shadows}>
            <capsuleGeometry args={[0.048, 0.28, 3, 6]} />
          </mesh>
          <group ref={shinR} position={[0, -0.38, 0]}>
            <mesh position={[0, -0.17, 0]} material={materials.pants} castShadow={shadows}>
              <capsuleGeometry args={[0.04, 0.24, 3, 6]} />
            </mesh>
            <group ref={footR} position={[0, -0.34, 0]}>
              <mesh position={[0, -0.015, 0.04]} material={materials.shoes}>
                <boxGeometry args={[0.09, 0.045, 0.16]} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
      <group ref={body}>
        <mesh position={[0, 1.05, 0]} material={materials.jacket} castShadow={shadows}>
          <capsuleGeometry args={[0.16, 0.38, 4, 8]} />
        </mesh>
        <mesh position={[0, 0.8, 0]} material={materials.pants} castShadow={shadows}>
          <sphereGeometry args={[0.13, 14, 12]} />
        </mesh>
        <mesh position={[0, 1.2, 0.1]} material={materials.accent}>
          <boxGeometry args={[0.12, 0.08, 0.04]} />
        </mesh>
        <mesh position={[0, 1.32, 0.02]} material={materials.skin}>
          <capsuleGeometry args={[0.055, 0.08, 3, 6]} />
        </mesh>
        <group ref={head} position={[0, 1.5, 0]}>
          <mesh material={materials.skin} castShadow={shadows}>
            <sphereGeometry args={[0.155, 22, 18]} />
          </mesh>
          <mesh position={[0, 0.07, -0.02]} material={materials.hair} scale={[1.05, 0.62, 0.98]}>
            <sphereGeometry args={[0.155, 18, 14]} />
          </mesh>
          <mesh position={[0, 0.02, 0.04]} material={materials.hair} scale={[1.08, 0.28, 0.7]}>
            <sphereGeometry args={[0.15, 12, 10]} />
          </mesh>
          <mesh position={[-0.05, 0.035, 0.125]} material={materials.eye}>
            <sphereGeometry args={[0.028, 12, 10]} />
          </mesh>
          <mesh position={[0.05, 0.035, 0.125]} material={materials.eye}>
            <sphereGeometry args={[0.028, 12, 10]} />
          </mesh>
          <mesh position={[-0.05, 0.032, 0.148]} material={materials.iris}>
            <sphereGeometry args={[0.014, 10, 8]} />
          </mesh>
          <mesh position={[0.05, 0.032, 0.148]} material={materials.iris}>
            <sphereGeometry args={[0.014, 10, 8]} />
          </mesh>
          <mesh position={[-0.05, 0.03, 0.16]} material={materials.shoes}>
            <sphereGeometry args={[0.007, 8, 6]} />
          </mesh>
          <mesh position={[0.05, 0.03, 0.16]} material={materials.shoes}>
            <sphereGeometry args={[0.007, 8, 6]} />
          </mesh>
          <mesh position={[-0.05, 0.062, 0.12]} rotation={[0, 0, 0.35]} material={materials.hair}>
            <boxGeometry args={[0.04, 0.012, 0.02]} />
          </mesh>
          <mesh position={[0.05, 0.062, 0.12]} rotation={[0, 0, -0.35]} material={materials.hair}>
            <boxGeometry args={[0.04, 0.012, 0.02]} />
          </mesh>
          <mesh position={[0, 0.005, 0.15]} material={materials.skin}>
            <boxGeometry args={[0.028, 0.04, 0.03]} />
          </mesh>
          <mesh position={[0, -0.045, 0.14]} material={materials.shoes}>
            <boxGeometry args={[0.045, 0.01, 0.016]} />
          </mesh>
          <mesh position={[-0.145, 0.0, 0]} material={materials.skin}>
            <sphereGeometry args={[0.032, 8, 8]} />
          </mesh>
          <mesh position={[0.145, 0.0, 0]} material={materials.skin}>
            <sphereGeometry args={[0.032, 8, 8]} />
          </mesh>
        </group>
        <group ref={armL} position={[-0.23, 1.26, 0]} rotation={[0, 0, 0.18]}>
          <mesh position={[0, -0.14, 0]} material={materials.jacket} castShadow={shadows}>
            <capsuleGeometry args={[0.04, 0.2, 3, 6]} />
          </mesh>
          <group ref={foreL} position={[0, -0.28, 0]}>
            <mesh position={[0, -0.13, 0]} material={materials.jacket} castShadow={shadows}>
              <capsuleGeometry args={[0.036, 0.16, 3, 6]} />
            </mesh>
            <mesh position={[0, -0.26, 0.02]} material={materials.skin}>
              <sphereGeometry args={[0.04, 10, 8]} />
            </mesh>
          </group>
        </group>
        <group ref={armR} position={[0.23, 1.26, 0]} rotation={[0, 0, -0.18]}>
          <mesh position={[0, -0.14, 0]} material={materials.jacket} castShadow={shadows}>
            <capsuleGeometry args={[0.04, 0.2, 3, 6]} />
          </mesh>
          <group ref={foreR} position={[0, -0.28, 0]}>
            <mesh position={[0, -0.13, 0]} material={materials.jacket} castShadow={shadows}>
              <capsuleGeometry args={[0.036, 0.16, 3, 6]} />
            </mesh>
            <mesh position={[0, -0.26, 0.02]} material={materials.skin}>
              <sphereGeometry args={[0.04, 10, 8]} />
            </mesh>
          </group>
        </group>
      </group>
    </>
  )

  return (
    <group ref={root}>
      <OptionalModel slot="character" shadows={shadows} animate stride={readStride} onScene={attachBones} fallback={rig} />
      {!shadows ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <circleGeometry args={[0.32, 16]} />
          <meshBasicMaterial color="#07080d" transparent opacity={0.4} />
        </mesh>
      ) : null}
    </group>
  )
}

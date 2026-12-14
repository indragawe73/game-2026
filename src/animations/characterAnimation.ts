const TAU = Math.PI * 2

export const damp = (current: number, target: number, lambda: number, delta: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * delta))

export const dampAngle = (current: number, target: number, lambda: number, delta: number) => {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current))
  return current + diff * (1 - Math.exp(-lambda * delta))
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** 0 at a standstill, 1 once the figure is clearly walking. The rise is continuous. */
export const walkWeight = (metersPerSecond: number) => {
  const speed = Math.max(0, metersPerSecond)
  const t = Math.min(1, Math.max(0, (speed - 0.05) / 0.7))
  return t * t * (3 - 2 * t)
}

/** Upper leg, lower leg, and the step they can reach without leaving the road. */
export const THIGH_LENGTH = 0.38
export const SHIN_LENGTH = 0.36
export const PLANT_Y = -0.68
export const STEP_LENGTH = 0.48
export const CYCLE_LENGTH = STEP_LENGTH * 2

export type WalkPose = {
  thighL: number
  kneeL: number
  thighR: number
  kneeR: number
  armL: number
  elbowL: number
  armR: number
  elbowR: number
  bob: number
  sway: number
  torsoRoll: number
  torsoPitch: number
  headPitch: number
  headYaw: number
  hipYaw: number
}

/**
 * Two-bone leg in the sagittal plane.
 * Hip is the origin, +Z is forward, −Y is down.
 * The knee points forward, and a positive knee rotation folds the shin back under it.
 */
export const solveLeg = (targetZ: number, targetY: number, thigh = THIGH_LENGTH, shin = SHIN_LENGTH) => {
  const maxReach = thigh + shin - 0.001
  const minReach = Math.abs(thigh - shin) + 0.001
  const dist = clamp(Math.hypot(targetZ, targetY), minReach, maxReach)
  const kneeCos = clamp((thigh * thigh + shin * shin - dist * dist) / (2 * thigh * shin), -1, 1)
  const knee = Math.PI - Math.acos(kneeCos)
  const hipCos = clamp((thigh * thigh + dist * dist - shin * shin) / (2 * thigh * dist), -1, 1)
  const hipBend = Math.acos(hipCos)
  const downAngle = Math.atan2(targetZ, -targetY)
  return { thigh: -(downAngle + hipBend), knee }
}

/** Where the foot lands after the solved rotations. Used to confirm the sole reaches the plant. */
export const legFoot = (thighRot: number, kneeRot: number, thigh = THIGH_LENGTH, shin = SHIN_LENGTH) => {
  const kneeZ = -Math.sin(thighRot) * thigh
  const kneeY = -Math.cos(thighRot) * thigh
  const localZ = -Math.sin(kneeRot) * shin
  const localY = -Math.cos(kneeRot) * shin
  const y = localY * Math.cos(thighRot) - localZ * Math.sin(thighRot)
  const z = localY * Math.sin(thighRot) + localZ * Math.cos(thighRot)
  return { y: kneeY + y, z: kneeZ + z }
}

const footPlant = (distance: number, offset: number) => {
  const phase = (((distance / CYCLE_LENGTH) * TAU + offset) % TAU + TAU) % TAU
  const stance = phase < Math.PI
  const t = stance ? phase / Math.PI : (phase - Math.PI) / Math.PI
  const z = stance ? lerp(STEP_LENGTH * 0.5, -STEP_LENGTH * 0.5, t) : lerp(-STEP_LENGTH * 0.5, STEP_LENGTH * 0.5, t)
  const y = stance ? 0 : Math.sin(t * Math.PI) * 0.05
  return { z, y }
}

/** Pose for a distance along the road and a 0–1 walk weight. Weight 0 is a stable idle. */
export const poseCharacter = (distance: number, moving: number): WalkPose => {
  const weight = clamp(moving, 0, 1)
  const phase = (distance / CYCLE_LENGTH) * TAU
  const swing = Math.sin(phase)
  const bob = Math.abs(Math.sin(phase * 2)) * 0.012 * weight
  const left = footPlant(distance, 0)
  const right = footPlant(distance, Math.PI)
  const legL = solveLeg(left.z * weight, PLANT_Y - bob + left.y * weight)
  const legR = solveLeg(right.z * weight, PLANT_Y - bob + right.y * weight)
  return {
    thighL: legL.thigh,
    kneeL: legL.knee,
    thighR: legR.thigh,
    kneeR: legR.knee,
    armL: lerp(0.12, swing * 0.52, weight),
    elbowL: lerp(0.4, 0.26 + Math.max(0, -swing) * 0.42, weight),
    armR: lerp(0.12, -swing * 0.52, weight),
    elbowR: lerp(0.4, 0.26 + Math.max(0, swing) * 0.42, weight),
    bob,
    sway: -swing * 0.035 * weight,
    torsoRoll: swing * 0.045 * weight,
    torsoPitch: lerp(0.03, 0.09, weight),
    headPitch: Math.sin(phase * 2) * 0.03 * weight,
    headYaw: swing * 0.04 * weight,
    hipYaw: swing * 0.05 * weight,
  }
}

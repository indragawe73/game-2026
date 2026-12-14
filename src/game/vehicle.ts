import { activeColliders, groundHeight, keepOnIsland, type Collider } from './world'

export type VehicleState = {
  x: number
  z: number
  y: number
  yaw: number
  speed: number
  vy: number
  steer: number
  grounded: boolean
  wheel: number
}

export type DriveInput = {
  throttle: number
  steer: number
  brake: boolean
  boost: boolean
  jump: boolean
}

export type Movable = {
  x: number
  z: number
  vx: number
  vz: number
  r: number
  homeX: number
  homeZ: number
}

/** Measured from van.glb after the visual centering and VAN_SCALE of 2.55. */
export const VAN_HALF_WIDTH = 0.844
export const VAN_HALF_LENGTH = 1.272
export const VAN_WHEELBASE = 1.372
const CONTACT_SKIN = 0.03
const HALF_WIDTH = VAN_HALF_WIDTH + CONTACT_SKIN
const HALF_LENGTH = VAN_HALF_LENGTH + CONTACT_SKIN
const MAX_STEER = 0.46

export const createVehicle = (x: number, z: number, yaw: number): VehicleState => ({
  x,
  z,
  y: groundHeight(x, z) + 0.42,
  yaw,
  speed: 0,
  vy: 0,
  steer: 0,
  grounded: true,
  wheel: 0,
})

export const createCrates = (): Movable[] => {
  const spots = [
    [26, 38],
    [28.4, 38.2],
    [27.2, 40.2],
    [30.2, 41.4],
    [25.2, 42.2],
    [31.4, 38.6],
  ]
  return spots.map(([x, z]) => ({
    x: x ?? 0,
    z: z ?? 0,
    vx: 0,
    vz: 0,
    r: 0.55,
    homeX: x ?? 0,
    homeZ: z ?? 0,
  }))
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

type Contact = {
  hit: boolean
  nx: number
  nz: number
  push: number
}

const contact: Contact = { hit: false, nx: 0, nz: 0, push: 0 }

/** Oriented box versus a circle. Normal points from the vehicle toward the obstacle. */
const overlapCircle = (state: VehicleState, cx: number, cz: number, radius: number): Contact => {
  const cos = Math.cos(state.yaw)
  const sin = Math.sin(state.yaw)
  const dx = cx - state.x
  const dz = cz - state.z
  const localX = dx * cos - dz * sin
  const localZ = dx * sin + dz * cos
  const closestX = clamp(localX, -HALF_WIDTH, HALF_WIDTH)
  const closestZ = clamp(localZ, -HALF_LENGTH, HALF_LENGTH)
  const diffX = localX - closestX
  const diffZ = localZ - closestZ
  const distSq = diffX * diffX + diffZ * diffZ

  let nx = 0
  let nz = 0
  let push = 0

  if (distSq > 1e-8) {
    if (distSq >= radius * radius) {
      contact.hit = false
      return contact
    }
    const dist = Math.sqrt(distSq)
    nx = diffX / dist
    nz = diffZ / dist
    push = radius - dist
  } else {
    const penX = HALF_WIDTH + radius - Math.abs(localX)
    const penZ = HALF_LENGTH + radius - Math.abs(localZ)
    if (penX < penZ) {
      nx = localX >= 0 ? 1 : -1
      push = penX
    } else {
      nz = localZ >= 0 ? 1 : -1
      push = penZ
    }
  }

  contact.hit = true
  contact.nx = nx * cos + nz * sin
  contact.nz = -nx * sin + nz * cos
  contact.push = push
  return contact
}

/** Latest collision impulse this frame; consumed by audio/FX. */
export const impactPulse = { strength: 0 }

const noteImpact = (speed: number, push: number) => {
  const strength = Math.abs(speed) * 0.55 + push * 1.8
  if (strength > impactPulse.strength) impactPulse.strength = strength
}

const separateFromCircle = (state: VehicleState, collider: Collider) => {
  const hit = overlapCircle(state, collider.x, collider.z, collider.r)
  if (!hit.hit) return false
  const before = Math.abs(state.speed)
  state.x -= hit.nx * hit.push
  state.z -= hit.nz * hit.push

  const forwardX = Math.sin(state.yaw)
  const forwardZ = Math.cos(state.yaw)
  const into = forwardX * hit.nx + forwardZ * hit.nz
  if (state.speed > 0 && into > 0.2) state.speed *= 0.9
  else if (state.speed < 0 && into < -0.2) state.speed *= 0.9
  else state.speed *= 0.985
  if (before > 1.4 && hit.push > 0.02) noteImpact(before, hit.push)
  return true
}

const resolveStatics = (state: VehicleState) => {
  const colliders = activeColliders()
  for (let pass = 0; pass < 2; pass += 1) {
    for (const collider of colliders) separateFromCircle(state, collider)
  }
}

const integrate = (
  state: VehicleState,
  input: DriveInput,
  step: number,
  crates: Movable[],
  jumpLatch: { current: boolean },
) => {
  const maxSpeed = input.boost ? 20 : 12.5
  const reverseMax = 7
  const targetSpeed = input.brake
    ? 0
    : input.throttle > 0
      ? maxSpeed * input.throttle
      : input.throttle < 0
        ? -reverseMax * -input.throttle
        : 0
  const rate = input.brake ? 8.5 : input.throttle === 0 ? 2.8 : input.boost ? 5.1 : input.throttle < 0 ? 3.6 : 4.2
  state.speed += (targetSpeed - state.speed) * (1 - Math.exp(-rate * step))
  if (Math.abs(state.speed) < 0.03 && input.throttle === 0) state.speed = 0

  const speedRatio = clamp(Math.abs(state.speed) / 12.5, 0, 1)
  const authority = 1 - speedRatio * 0.26
  const steerTarget = input.steer * authority
  const steerRate = Math.abs(steerTarget) > Math.abs(state.steer) ? 7.5 : 10
  state.steer += (steerTarget - state.steer) * (1 - Math.exp(-steerRate * step))

  const steerAngle = state.steer * MAX_STEER
  const yawRate = (state.speed / VAN_WHEELBASE) * Math.tan(steerAngle)
  state.yaw += clamp(yawRate, -2.6, 2.6) * step

  state.x += Math.sin(state.yaw) * state.speed * step
  state.z += Math.cos(state.yaw) * state.speed * step
  state.wheel += state.speed * step * 2.4

  resolveStatics(state)

  for (const crate of crates) {
    const hit = overlapCircle(state, crate.x, crate.z, crate.r)
    if (hit.hit) {
      const before = Math.abs(state.speed)
      crate.x += hit.nx * hit.push
      crate.z += hit.nz * hit.push
      crate.vx += hit.nx * (2.6 + Math.abs(state.speed) * 0.5)
      crate.vz += hit.nz * (2.6 + Math.abs(state.speed) * 0.5)
      state.x -= hit.nx * hit.push * 0.18
      state.z -= hit.nz * hit.push * 0.18
      const forwardX = Math.sin(state.yaw)
      const forwardZ = Math.cos(state.yaw)
      const into = forwardX * hit.nx + forwardZ * hit.nz
      if (Math.abs(into) > 0.25) state.speed *= 0.94
      if (before > 1.2) noteImpact(before, hit.push)
    }
    crate.x += crate.vx * step
    crate.z += crate.vz * step
    crate.vx *= Math.exp(-2.4 * step)
    crate.vz *= Math.exp(-2.4 * step)
    const kept = keepOnIsland(crate.x, crate.z)
    crate.x = kept.x
    crate.z = kept.z
  }

  const kept = keepOnIsland(state.x, state.z)
  if (kept.hit) {
    if (Math.abs(state.speed) > 1.5) noteImpact(state.speed, 0.35)
    state.speed *= 0.72
  }
  state.x = kept.x
  state.z = kept.z
  resolveStatics(state)

  if (input.jump && state.grounded && !jumpLatch.current) {
    state.vy = 8.4
    state.grounded = false
    jumpLatch.current = true
  }
  if (!input.jump) jumpLatch.current = false

  const floor = groundHeight(state.x, state.z) + 0.42
  if (!state.grounded || state.y > floor + 0.02) {
    state.vy -= 22 * step
    state.y += state.vy * step
    state.grounded = false
  }
  if (state.y <= floor) {
    state.y = floor
    state.vy = 0
    state.grounded = true
  } else if (state.grounded) {
    state.y += (floor - state.y) * (1 - Math.exp(-step * 14))
  }
}

export const stepVehicle = (
  state: VehicleState,
  input: DriveInput,
  dt: number,
  crates: Movable[],
  jumpLatch: { current: boolean },
) => {
  const total = clamp(dt, 0, 0.05)
  if (total <= 0) return state
  const steps = Math.max(1, Math.ceil(total / 0.016))
  const step = total / steps
  for (let i = 0; i < steps; i += 1) integrate(state, input, step, crates, jumpLatch)
  return state
}

export const placeVehicle = (state: VehicleState, x: number, z: number, yaw: number) => {
  state.x = x
  state.z = z
  state.yaw = yaw
  state.speed = 0
  state.vy = 0
  state.steer = 0
  state.grounded = true
  state.y = groundHeight(x, z) + 0.42
}

import { closestCheckpoint, nearestCheckpoint, type GameCheckpoint } from './checkpoints'
import { activeColliders } from './world'
import { createCrates, createVehicle, placeVehicle, stepVehicle, type DriveInput, type Movable, type VehicleState } from './vehicle'
import { SPAWN } from './world'

export type GameUi = {
  started: boolean
  menuOpen: boolean
  mapOpen: boolean
  readMode: boolean
  muted: boolean
  lowQuality: boolean
  activeId: string | null
  visited: string[]
  toast: string
  speed: number
}

type Listener = () => void

const listeners = new Set<Listener>()

export const vehicle: VehicleState = createVehicle(SPAWN.x, SPAWN.z, SPAWN.yaw)
export const crates: Movable[] = createCrates()
const jumpLatch = { current: false }

export const input: DriveInput & {
  honk: boolean
  orbitYaw: number
  orbitPitch: number
  zoom: number
} = {
  throttle: 0,
  steer: 0,
  brake: false,
  boost: false,
  jump: false,
  honk: false,
  orbitYaw: 0.35,
  orbitPitch: 0,
  zoom: 1,
}

export const keys = new Set<string>()

export const touch = {
  /** Analog stick contribution (−1…1). */
  throttle: 0,
  steer: 0,
  /** Discrete D-pad / hold-button contribution (−1…1). */
  btnThrottle: 0,
  btnSteer: 0,
  brake: false,
  boost: false,
  jump: false,
}

let dismissed: string | null = null
let toastUntil = 0
let snapshot = ''

export const ui: GameUi = {
  started: false,
  menuOpen: false,
  readMode: false,
  mapOpen: false,
  muted: false,
  lowQuality: false,
  activeId: null,
  visited: [],
  toast: '',
  speed: 0,
}

const emit = () => {
  // Cheap fingerprint — avoid JSON.stringify every physics frame (was hitching the drive loop).
  const next = `${ui.started}|${ui.menuOpen}|${ui.mapOpen}|${ui.readMode}|${ui.muted}|${ui.lowQuality}|${ui.activeId}|${ui.visited.length}|${ui.toast}`
  if (next === snapshot) return
  snapshot = next
  listeners.forEach((listener) => listener())
}

export const subscribeGame = (listener: Listener) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const getGameUi = () => ui

const readKeyboard = () => {
  const forward = keys.has('KeyW') || keys.has('ArrowUp')
  const back = keys.has('KeyS') || keys.has('ArrowDown')
  const left = keys.has('KeyA') || keys.has('ArrowLeft')
  const right = keys.has('KeyD') || keys.has('ArrowRight')
  input.throttle = (forward ? 1 : 0) + (back ? -1 : 0) + touch.throttle + touch.btnThrottle
  input.steer = (left ? 1 : 0) + (right ? -1 : 0) + touch.steer + touch.btnSteer
  input.throttle = Math.max(-1, Math.min(1, input.throttle))
  input.steer = Math.max(-1, Math.min(1, input.steer))
  input.brake = keys.has('ControlLeft') || keys.has('KeyB') || touch.brake
  input.boost = keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.boost
  input.jump = keys.has('Space') || touch.jump
}

export const startGame = () => {
  ui.started = true
  ui.menuOpen = false
  emit()
}

export const setMenuOpen = (open: boolean) => {
  ui.menuOpen = open
  emit()
}

export const setMapOpen = (open: boolean) => {
  ui.mapOpen = open
  emit()
}

export const setReadMode = (open: boolean) => {
  ui.readMode = open
  emit()
}

export const setMuted = (muted: boolean) => {
  ui.muted = muted
  emit()
}

export const setLowQuality = (low: boolean) => {
  ui.lowQuality = low
  emit()
}

export const closePanel = () => {
  dismissed = ui.activeId
  ui.activeId = null
  emit()
}

export const markVisited = (item: GameCheckpoint) => {
  if (ui.visited.includes(item.id)) return
  ui.visited = [...ui.visited, item.id]
  ui.toast = `Visited ${item.title}`
  toastUntil = performance.now() + 2200
  const careerIds = ['orbit-3', 'klema', 'ats', 'bluebird', 'blanja', 'docart', 'homecredit', 'klikeat']
  if (careerIds.every((id) => ui.visited.includes(id))) {
    ui.toast = 'All career stops visited'
  }
}

export const teleportTo = (id: string) => {
  const item = nearestById(id)
  if (!item) return
  placeVehicle(vehicle, item.x, item.z + 3.3, Math.PI)
  dismissed = null
  ui.activeId = item.id
  ui.mapOpen = false
  ui.menuOpen = false
  markVisited(item)
  emit()
}

const nearestById = (id: string) => {
  return closestCheckpoint(0, 0) && id
    ? (awaitImport(id) ?? null)
    : null
}

const awaitImport = (id: string) => checkpointLookup(id)

const checkpointLookup = (id: string) => {
  // Local lookup avoids a circular import through nearest helpers.
  return checkpointIndex.get(id) ?? null
}

import { checkpoints } from './checkpoints'

const checkpointIndex = new Map(checkpoints.map((item) => [item.id, item]))

export const respawn = () => {
  const target = closestCheckpoint(vehicle.x, vehicle.z)
  if (!target) {
    placeVehicle(vehicle, SPAWN.x, SPAWN.z, SPAWN.yaw)
  } else {
    placeVehicle(vehicle, target.x, target.z + 3.3, Math.PI)
  }
  emit()
}

export const resetProps = () => {
  for (const crate of crates) {
    crate.x = crate.homeX
    crate.z = crate.homeZ
    crate.vx = 0
    crate.vz = 0
  }
  emit()
}

if (import.meta.env.DEV) {
  const debugWindow = window as unknown as {
    __vehicle?: VehicleState
    __colliders?: () => ReturnType<typeof activeColliders>
  }
  debugWindow.__vehicle = vehicle
  debugWindow.__colliders = activeColliders
}

export const tickGame = (dt: number, now: number) => {
  if (!ui.started || ui.menuOpen || ui.mapOpen || ui.readMode) {
    input.throttle = 0
    input.steer *= 0.8
  } else {
    readKeyboard()
  }
  stepVehicle(vehicle, input, dt, crates, jumpLatch)
  ui.speed = vehicle.speed

  const near = nearestCheckpoint(vehicle.x, vehicle.z)
  if (!near) {
    dismissed = null
    if (ui.activeId) {
      ui.activeId = null
    }
  } else if (dismissed !== near.id) {
    ui.activeId = near.id
    markVisited(near)
  }

  if (ui.toast && now > toastUntil) ui.toast = ''
  emit()
}

export const safeRespawnPoint = () => closestCheckpoint(vehicle.x, vehicle.z)

import { Vector3 } from 'three'
import { clamp01, lerp, smoothstep } from '../utils/progress'
import { terrainHeight } from '../utils/terrain'
import { clampToWorld } from '../utils/worldBounds'

export type CameraBeat = {
  path: number
  back: number
  up: number
  side: number
  lookAhead: number
  lookUp: number
  fov: number
}

/**
 * Offsets are in world axes, not a tangent frame.
 * This road runs toward −Z; a side vector built from the tangent flipped at the bends.
 * Each beat is a company frame: Orbit wider, Klema closer, ATS wider, Blue Bird pulled back and raised.
 */
export const CAMERA_BEATS: readonly CameraBeat[] = [
  { path: 0, back: 11.4, up: 5.2, side: 3.6, lookAhead: 0.9, lookUp: 0.15, fov: 34.5 },
  { path: 0.08, back: 12.3, up: 5.45, side: 4.05, lookAhead: 1.2, lookUp: 0.5, fov: 36 },
  { path: 0.36, back: 8.7, up: 3.85, side: 2.45, lookAhead: 1.55, lookUp: 1.0, fov: 31.6 },
  { path: 0.64, back: 11.7, up: 5.05, side: 3.55, lookAhead: 1.85, lookUp: 1.4, fov: 35 },
  { path: 0.92, back: 13.5, up: 6.55, side: 3.15, lookAhead: 2.25, lookUp: 1.95, fov: 36.4 },
  { path: 1, back: 14.3, up: 7.15, side: 2.85, lookAhead: 2.45, lookUp: 2.2, fov: 36.8 },
]

export const sampleCameraBeat = (pathT: number): CameraBeat => {
  const t = Math.min(1, Math.max(0, pathT))
  let index = 0
  while (index < CAMERA_BEATS.length - 2 && t > CAMERA_BEATS[index + 1].path) index += 1
  const a = CAMERA_BEATS[index]
  const b = CAMERA_BEATS[index + 1]
  const span = b.path - a.path || 1
  const eased = smoothstep(0, 1, (t - a.path) / span)
  return {
    path: t,
    back: lerp(a.back, b.back, eased),
    up: lerp(a.up, b.up, eased),
    side: lerp(a.side, b.side, eased),
    lookAhead: lerp(a.lookAhead, b.lookAhead, eased),
    lookUp: lerp(a.lookUp, b.lookUp, eased),
    fov: lerp(a.fov, b.fov, eased),
  }
}

export const EXPERIENCE_FOV = 34

const framingScale = () => {
  if (typeof window === 'undefined') return 1
  if (window.innerWidth < 800) return 1.16
  if (window.innerWidth < 1100) return 1.06
  return 1
}

/**
 * Camera sits ahead of the figure and left of the road.
 * Path progress raises the look target, so the figure travels down the frame.
 * Beats only breathe distance, height, and side. The turn term leans into the road drift.
 */
export const placeExperienceCamera = (point: Vector3, tangent: Vector3, pathU: number, position: Vector3, look: Vector3) => {
  const u = clamp01(pathU)
  const beat = sampleCameraBeat(u)
  const turn = Math.max(-0.45, Math.min(0.45, tangent.x))
  const scale = framingScale()

  position.set(point.x - beat.side * scale + turn * 0.55, point.y + beat.up * scale, point.z - beat.back * scale)

  const bounded = clampToWorld(position.x, position.z)
  position.x = bounded.x
  position.z = bounded.z
  const floor = terrainHeight(position.x, position.z) + 1.7
  if (position.y < floor) position.y = floor

  look.copy(point)
  look.y += lerp(-1.4, 2.55, u) + (beat.lookUp - 1) * 0.06
  look.x -= 1.2 + beat.lookAhead * 0.1
  look.x += turn * 0.35
  look.z -= beat.lookAhead * 0.22
  if (typeof window !== 'undefined' && window.innerWidth < 800) {
    look.y -= 1.35
    look.x += 0.85
  }
}

/**
 * Closes a large gap or a fast-moving target quickly, and keeps a resting frame soft.
 * The result is a damping rate, never a snap.
 */
export const followLambda = (gap: number, targetSpeed = 0) => {
  const pace = targetSpeed > 10 ? 11 : targetSpeed > 3 ? 8 : 6
  if (gap > 4) return Math.max(pace, 14)
  if (gap > 1.2) return Math.max(pace, 9)
  return pace
}

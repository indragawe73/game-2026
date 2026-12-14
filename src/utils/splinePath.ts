import { CatmullRomCurve3, Vector3 } from 'three'

/**
 * One winding career road through a compact island.
 * The bends stay gentle so the follow camera does not swing, and the figure does not blink.
 * Progress 0 is the starting clearing. Progress 1 is the final overlook.
 */
export const WAYPOINTS: readonly (readonly [number, number, number])[] = [
  [0.35, 0.078, 44],
  [1.55, 0.072, 39.2],
  [2.15, 0.066, 33.6],
  [1.15, 0.06, 28.2],
  [-0.15, 0.055, 23.4],
  [-1.35, 0.05, 18.6],
  [-1.55, 0.046, 13.8],
  [-0.35, 0.043, 9.6],
  [0.95, 0.04, 5.2],
  [1.35, 0.037, 0.6],
  [0.25, 0.034, -3.8],
  [-1.05, 0.031, -8.2],
  [-0.35, 0.029, -12.4],
  [0.15, 0.028, -16.2],
]

let curve: CatmullRomCurve3 | null = null

export const getJourneyCurve = () => {
  if (!curve) {
    curve = new CatmullRomCurve3(
      WAYPOINTS.map(([x, y, z]) => new Vector3(x, y, z)),
      false,
      'centripetal',
      0.5,
    )
  }
  return curve
}

export const getPathDistance = (u: number) => {
  const lengths = getJourneyCurve().getLengths(200)
  const total = lengths[lengths.length - 1] ?? 0
  return total * clampUnit(u)
}

const clampUnit = (value: number) => Math.min(1, Math.max(0, value))

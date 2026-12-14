import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three'

type SlabOptions = {
  width: number
  lift: number
  thickness: number
  u0?: number
  u1?: number
  segments?: number
  sideOffset?: number
  dash?: boolean
}

export const createRoadSlab = (curve: CatmullRomCurve3, options: SlabOptions) => {
  const u0 = options.u0 ?? 0
  const u1 = options.u1 ?? 1
  const segments = options.segments ?? 200
  const half = options.width / 2
  const sideOffset = options.sideOffset ?? 0
  const positions: number[] = []
  const normals: number[] = []
  const indices: number[] = []
  const up = new Vector3(0, 1, 0)
  const tangent = new Vector3()
  const side = new Vector3()
  const point = new Vector3()

  for (let i = 0; i <= segments; i += 1) {
    const u = u0 + ((u1 - u0) * i) / segments
    const clamped = Math.min(0.999, Math.max(0.001, u))
    curve.getPointAt(clamped, point)
    curve.getTangentAt(clamped, tangent)
    side.crossVectors(up, tangent)
    if (side.lengthSq() < 1e-8) side.set(1, 0, 0)
    side.normalize()
    point.addScaledVector(side, sideOffset)
    const y = point.y
    const lx = point.x + side.x * half
    const lz = point.z + side.z * half
    const rx = point.x - side.x * half
    const rz = point.z - side.z * half
    positions.push(lx, y + options.lift, lz, rx, y + options.lift, rz, lx, y + options.lift - options.thickness, lz, rx, y + options.lift - options.thickness, rz)
    normals.push(0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0)
  }

  for (let i = 0; i < segments; i += 1) {
    if (options.dash && Math.floor(i / 5) % 2 === 1) continue
    const a = i * 4
    const b = (i + 1) * 4
    indices.push(a, b, a + 1, a + 1, b, b + 1)
    indices.push(a + 2, a + 3, b + 2, a + 3, b + 3, b + 2)
    indices.push(a, a + 2, b, a + 2, b + 2, b)
    indices.push(a + 1, b + 1, a + 3, a + 3, b + 1, b + 3)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setIndex(indices)
  geometry.computeBoundingSphere()
  return geometry
}

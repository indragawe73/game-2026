import { useLayoutEffect, useMemo, useRef } from 'react'
import { CylinderGeometry, InstancedMesh, Object3D, Vector3 } from 'three'
import type { QualityProfile } from '../../utils/performance'
import { careerRoute } from '../../utils/careerRoute'
import { placeOnPath } from '../../utils/placements'
import { terrainHeight } from '../../utils/terrain'
import { isInsideWorld } from '../../utils/worldBounds'
import type { Materials } from '../materials'

type Props = {
  materials: Materials
  quality: QualityProfile
}

type Marker = {
  x: number
  y: number
  z: number
  scale: number
}

const corridorMarkers = (count: number): Marker[] => {
  const markers: Marker[] = []
  const point = new Vector3()
  const tangent = new Vector3()
  const side = new Vector3()
  const total = Math.max(6, count)
  for (let index = 0; index < total; index += 1) {
    const u = 0.04 + (0.9 * index) / Math.max(total - 1, 1)
    careerRoute.getPositionAtProgress(u, point)
    careerRoute.getTangentAtProgress(u, tangent)
    side.crossVectors(new Vector3(0, 1, 0), tangent)
    if (side.lengthSq() < 1e-8) continue
    side.normalize()
    for (const sign of [-1, 1]) {
      const x = point.x + side.x * sign * 6.7
      const z = point.z + side.z * sign * 6.7
      if (!isInsideWorld(x, z)) continue
      const y = terrainHeight(x, z)
      if (y < -0.45) continue
      markers.push({ x, y, z, scale: 0.85 + (index % 3) * 0.08 })
    }
  }
  return markers
}

export const WorldBoundary = ({ materials, quality }: Props) => {
  const markers = useMemo(() => corridorMarkers(quality.tier === 'low' ? 8 : quality.tier === 'medium' ? 12 : 16), [quality.tier])
  const postGeo = useMemo(() => new CylinderGeometry(0.07, 0.1, 0.72, 6), [])
  const posts = useRef<InstancedMesh>(null)
  const start = useMemo(() => placeOnPath(0.012, 0, -1.4, 'path'), [])
  const finish = useMemo(() => placeOnPath(0.985, 0, 0.6, 'path'), [])

  useLayoutEffect(() => {
    const dummy = new Object3D()
    markers.forEach((marker, index) => {
      dummy.position.set(marker.x, marker.y + 0.34 * marker.scale, marker.z)
      dummy.scale.set(marker.scale, marker.scale, marker.scale)
      dummy.rotation.set(0, index * 0.4, 0)
      dummy.updateMatrix()
      posts.current?.setMatrixAt(index, dummy.matrix)
    })
    if (posts.current) posts.current.instanceMatrix.needsUpdate = true
  }, [markers])

  useLayoutEffect(() => () => postGeo.dispose(), [postGeo])

  return (
    <group>
      {markers.length > 0 ? <instancedMesh ref={posts} args={[postGeo, materials.stone, markers.length]} /> : null}
      <group position={[start.position.x, start.position.y, start.position.z]}>
        <mesh position={[-1.15, 0.55, 0]} material={materials.wood}>
          <boxGeometry args={[0.14, 1.1, 0.14]} />
        </mesh>
        <mesh position={[1.15, 0.55, 0]} material={materials.wood}>
          <boxGeometry args={[0.14, 1.1, 0.14]} />
        </mesh>
        <mesh position={[0, 1.12, 0]} material={materials.trim}>
          <boxGeometry args={[2.45, 0.1, 0.12]} />
        </mesh>
      </group>
      <group position={[finish.position.x, finish.position.y, finish.position.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={materials.earth} receiveShadow>
          <circleGeometry args={[1.7, 20]} />
        </mesh>
        <mesh position={[0, 0.55, 0]} material={materials.stone}>
          <cylinderGeometry args={[0.42, 0.52, 1.05, 8]} />
        </mesh>
        <mesh position={[0, 1.18, 0]} material={materials.lamp}>
          <sphereGeometry args={[0.16, 10, 8]} />
        </mesh>
      </group>
    </group>
  )
}

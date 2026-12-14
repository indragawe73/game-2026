import { Suspense, lazy, useEffect, useMemo } from 'react'
import { ConeGeometry, Vector3 } from 'three'
import { getJourneyCurve } from '../../utils/splinePath'
import { createTerrainGeometry, terrainHeight } from '../../utils/terrain'
import type { Materials } from '../materials'
import { modelUrl } from '../models/modelAssets'
import { ModelBoundary } from '../models/OptionalModel'
import type { Ridge } from './GltfMountains'

const GltfMountains = lazy(() => import('./GltfMountains'))

type Props = {
  materials: Materials
}

const irregularCone = (sides: number, seed: number) => {
  const geo = new ConeGeometry(1, 1, sides)
  const position = geo.attributes.position
  for (let index = 0; index < position.count; index += 1) {
    const y = position.getY(index)
    if (y > 0.42) continue
    const swell = 1 + Math.sin(index * 1.7 + seed) * 0.16
    position.setX(index, position.getX(index) * swell)
    position.setZ(index, position.getZ(index) * swell)
  }
  geo.computeVertexNormals()
  return geo
}

const ConeMountains = ({ ridges, materials }: { ridges: Ridge[]; materials: Materials }) => {
  const peak = useMemo(() => irregularCone(7, 1.2), [])
  const foothill = useMemo(() => irregularCone(6, 2.4), [])

  useEffect(
    () => () => {
      peak.dispose()
      foothill.dispose()
    },
    [peak, foothill],
  )

  return (
    <group>
      {ridges.map((ridge) => (
        <mesh
          key={ridge.key}
          geometry={ridge.far ? peak : foothill}
          material={ridge.far ? materials.mountainFar : materials.mountain}
          position={[ridge.x, ridge.y + ridge.height * 0.46, ridge.z]}
          scale={[ridge.radius, ridge.height, ridge.radius]}
        />
      ))}
    </group>
  )
}

export const Terrain = ({ materials }: Props) => {
  const geometry = useMemo(() => createTerrainGeometry(), [])
  const ridges = useMemo<Ridge[]>(() => {
    const curve = getJourneyCurve()
    const point = new Vector3()
    const tangent = new Vector3()
    const side = new Vector3()
    const stations = [0.08, 0.3, 0.52, 0.74, 0.92]
    return stations.flatMap((u, index) => {
      curve.getPointAt(u, point)
      curve.getTangentAt(u, tangent)
      side.crossVectors(new Vector3(0, 1, 0), tangent)
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0)
      side.normalize()
      const sign = index % 2 === 0 ? 1 : -1
      const farX = point.x + side.x * sign * 16
      const farZ = point.z + side.z * sign * 16
      const nearX = point.x - side.x * sign * 10.5
      const nearZ = point.z - side.z * sign * 10.5
      const farHeight = 6.2 + (index % 3) * 1.4
      const nearHeight = 3.4 + (index % 2) * 0.8
      return [
        {
          key: `far-${index}`,
          x: farX,
          z: farZ,
          y: terrainHeight(farX, farZ),
          radius: 5.2 + (index % 2) * 0.8,
          height: farHeight,
          far: true,
        },
        {
          key: `near-${index}`,
          x: nearX,
          z: nearZ,
          y: terrainHeight(nearX, nearZ),
          radius: 3.1,
          height: nearHeight,
          far: false,
        },
      ]
    })
  }, [])
  const mountainUrl = modelUrl('mountain')

  useEffect(() => () => geometry.dispose(), [geometry])

  const cones = <ConeMountains ridges={ridges} materials={materials} />

  return (
    <group>
      <mesh geometry={geometry} material={materials.terrain} receiveShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-2, -1.12, 18]} material={materials.water}>
        <circleGeometry args={[64, 40]} />
      </mesh>
      {mountainUrl ? (
        <ModelBoundary fallback={cones}>
          <Suspense fallback={cones}>
            <GltfMountains url={mountainUrl} ridges={ridges} />
          </Suspense>
        </ModelBoundary>
      ) : (
        cones
      )}
      <mesh position={[28, 18, -10]} material={materials.moon}>
        <sphereGeometry args={[1.15, 20, 16]} />
      </mesh>
    </group>
  )
}

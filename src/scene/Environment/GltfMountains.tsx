import { useLoader } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import type { Mesh } from 'three'
import { journeyRuntime } from '../../app/journeyRuntime'
import { extendLoader, GLTFLoader } from '../models/gltfLoader'

export type Ridge = {
  key: string
  x: number
  y: number
  z: number
  radius: number
  height: number
  far: boolean
}

type Props = {
  url: string
  ridges: Ridge[]
}

/** The unit meshes are 2 wide; this widens them past the old cones so the tapered rim blends into the ground. */
const SPREAD = 1.45

const GltfMountains = ({ url, ridges }: Props) => {
  const gltf = useLoader(GLTFLoader, url, extendLoader)
  const peak = gltf.scene.getObjectByName('peak') as Mesh
  const foothill = gltf.scene.getObjectByName('foothill') as Mesh

  useLayoutEffect(() => {
    journeyRuntime.invalidate?.()
  }, [gltf])

  return (
    <group>
      {ridges.map((ridge, index) => {
        const source = ridge.far ? peak : foothill
        return (
          <mesh
            key={ridge.key}
            geometry={source.geometry}
            material={source.material}
            position={[ridge.x, ridge.y - 0.25, ridge.z]}
            rotation={[0, index * 1.3, 0]}
            scale={[ridge.radius * SPREAD, ridge.height, ridge.radius * SPREAD]}
            receiveShadow
          />
        )
      })}
    </group>
  )
}

export default GltfMountains

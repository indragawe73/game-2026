import { useLoader } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { InstancedMesh, Mesh, Object3D } from 'three'
import { journeyRuntime } from '../../app/journeyRuntime'
import { extendLoader, GLTFLoader } from '../models/gltfLoader'

type Props = {
  url: string
  lamps: [number, number, number][]
}

const GltfLamps = ({ url, lamps }: Props) => {
  const gltf = useLoader(GLTFLoader, url, extendLoader)
  const parts = useMemo(() => {
    const meshes: Mesh[] = []
    gltf.scene.traverse((child) => {
      if ((child as Mesh).isMesh) meshes.push(child as Mesh)
    })
    return meshes
  }, [gltf.scene])
  const instanced = useRef<Array<InstancedMesh | null>>([])

  useLayoutEffect(() => {
    const dummy = new Object3D()
    for (const mesh of instanced.current) {
      if (!mesh) continue
      lamps.forEach((lamp, index) => {
        dummy.position.set(...lamp)
        dummy.rotation.set(0, index * 0.9, 0)
        dummy.updateMatrix()
        mesh.setMatrixAt(index, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
    journeyRuntime.invalidate?.()
  }, [lamps, parts])

  return (
    <group>
      {parts.map((part, index) => (
        <instancedMesh
          key={part.uuid}
          ref={(node) => {
            instanced.current[index] = node
          }}
          args={[part.geometry, part.material, lamps.length]}
          castShadow={index === 0}
        />
      ))}
    </group>
  )
}

export default GltfLamps

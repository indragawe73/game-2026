import { useLoader } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { InstancedMesh, Mesh, Object3D } from 'three'
import { journeyRuntime } from '../../app/journeyRuntime'
import type { ScatterItem } from '../../utils/scatter'
import { extendLoader, GLTFLoader } from '../models/gltfLoader'

type Props = {
  url: string
  trees: ScatterItem[]
}

/** Scatter variant to GLB mesh and the scale that brings the 7–8 m source trees to path scale. */
const kinds = [
  { mesh: 'broadleaf', size: 0.27 },
  { mesh: 'spruce', size: 0.33 },
  { mesh: 'broadleaf', size: 0.21 },
] as const

const NatureTrees = ({ url, trees }: Props) => {
  const gltf = useLoader(GLTFLoader, url, extendLoader)
  const meshes = useRef<Array<InstancedMesh | null>>([])
  const batches = useMemo(() => {
    const source = (name: string) => gltf.scene.getObjectByName(name) as Mesh
    return (['broadleaf', 'spruce'] as const).map((name) => ({
      mesh: source(name),
      trees: trees.filter((tree) => kinds[tree.variant].mesh === name),
    }))
  }, [gltf.scene, trees])

  useLayoutEffect(() => {
    const dummy = new Object3D()
    batches.forEach((batch, index) => {
      const instanced = meshes.current[index]
      if (!instanced) return
      batch.trees.forEach((tree, slot) => {
        const size = tree.scale * kinds[tree.variant].size
        dummy.position.set(...tree.position)
        dummy.rotation.set(0, tree.rotation, 0)
        dummy.scale.setScalar(size)
        dummy.updateMatrix()
        instanced.setMatrixAt(slot, dummy.matrix)
      })
      instanced.instanceMatrix.needsUpdate = true
      instanced.computeBoundingSphere()
    })
    journeyRuntime.invalidate?.()
  }, [batches])

  return (
    <group>
      {batches.map((batch, index) =>
        batch.trees.length === 0 ? null : (
          <instancedMesh
            key={batch.mesh.name}
            ref={(node) => {
              meshes.current[index] = node
            }}
            args={[batch.mesh.geometry, batch.mesh.material, batch.trees.length]}
            castShadow
            receiveShadow
          />
        ),
      )}
    </group>
  )
}

export default NatureTrees

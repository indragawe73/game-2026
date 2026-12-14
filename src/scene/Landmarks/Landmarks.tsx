import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Mesh, MeshBasicMaterial } from 'three'
import { journeyRuntime } from '../../app/journeyRuntime'
import { careerCheckpoints } from '../../data/checkpoints'
import { placeOnPath } from '../../utils/placements'
import type { Materials } from '../materials'
import { AtsStage, BluebirdStage, KlemaStage, OrbitStage } from './CompanyDioramas'

type Props = {
  materials: Materials
  reducedMotion: boolean
  shadows: boolean
}

const Tree = ({
  materials,
  position,
  scale,
  variant,
}: {
  materials: Materials
  position: [number, number, number]
  scale: number
  variant: number
}) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.42, 0]} material={materials.trunk}>
      <cylinderGeometry args={[0.07, 0.11, 0.84, 6]} />
    </mesh>
    {variant === 1 ? (
      <>
        <mesh position={[0, 1.25, 0]} material={materials.leafMid}>
          <coneGeometry args={[0.28, 1.15, 7]} />
        </mesh>
        <mesh position={[0, 1.85, 0]} material={materials.leaf}>
          <coneGeometry args={[0.16, 0.55, 6]} />
        </mesh>
      </>
    ) : (
      <>
        <mesh position={[0, 1.05, 0]} scale={[1.15, 0.42, 1.15]} material={materials.leafDark}>
          <coneGeometry args={[0.5, 0.7, 7]} />
        </mesh>
        <mesh position={[0.05, 1.28, 0]} scale={[0.7, 0.32, 0.7]} material={materials.leaf}>
          <coneGeometry args={[0.42, 0.55, 6]} />
        </mesh>
      </>
    )}
  </group>
)

const stages = [OrbitStage, KlemaStage, AtsStage, BluebirdStage] as const

const ActivationMark = ({ index }: { index: number }) => {
  const mesh = useRef<Mesh>(null)
  useFrame(() => {
    const node = mesh.current
    if (!node) return
    const active = journeyRuntime.experienceIndex === index
    const material = node.material as MeshBasicMaterial
    material.opacity = active ? 0.62 : 0.18
    const scale = active ? 1.08 : 1
    node.scale.setScalar(scale)
  })
  return (
    <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
      <ringGeometry args={[1.62, 1.86, 28]} />
      <meshBasicMaterial color="#f8a41e" transparent opacity={0.18} depthWrite={false} />
    </mesh>
  )
}

export const Landmarks = ({ materials, reducedMotion }: Props) => {
  const spots = useMemo(() => {
    const checkpoints = careerCheckpoints()
    const offices = checkpoints.map((checkpoint) => placeOnPath(checkpoint.routeProgress, 2.35, 0.4))
    const trees = [0.22, 0.46, 0.64, 0.84].map((u, index) => placeOnPath(u, index % 2 === 0 ? 5.4 : 6.6))
    return { offices, trees, checkpoints }
  }, [])

  return (
    <group>
      {spots.trees.map((tree, index) => (
        <Tree
          key={index}
          materials={materials}
          position={[tree.position.x, tree.position.y, tree.position.z]}
          scale={0.72 + (index % 3) * 0.1}
          variant={index % 2}
        />
      ))}
      {spots.offices.map((spot, index) => {
        const Stage = stages[index] ?? stages[0]
        const checkpoint = spots.checkpoints[index]
        // Shared landmark facing for the west-side follow camera on a −Z road.
        return (
          <group key={checkpoint?.id ?? index} position={spot.position} rotation={[0, Math.PI + 0.55, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} material={materials.earth} receiveShadow>
              <circleGeometry args={[1.9, 20]} />
            </mesh>
            <ActivationMark index={index} />
            <Stage materials={materials} reducedMotion={reducedMotion} />
          </group>
        )
      })}
    </group>
  )
}

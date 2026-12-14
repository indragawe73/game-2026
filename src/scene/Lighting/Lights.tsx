import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { Group, DirectionalLight, PointLight, Vector3 } from 'three'
import { horizonGlow } from '../../animations/sceneTransitions'
import { journeyRuntime } from '../../app/journeyRuntime'
import { careerRoute } from '../../utils/careerRoute'
import { scrollToPath } from '../../utils/progress'
import type { QualityProfile } from '../../utils/performance'

type Props = {
  quality: QualityProfile
}

export const Lights = ({ quality }: Props) => {
  const light = useRef<DirectionalLight>(null)
  const rim = useRef<DirectionalLight>(null)
  const fill = useRef<PointLight>(null)
  const target = useRef<Group>(null)
  const point = useRef(new Vector3())

  useLayoutEffect(() => {
    if (!light.current || !target.current) return
    light.current.target = target.current
    light.current.shadow.radius = 2.5
    light.current.shadow.normalBias = 0.04
  }, [])

  useFrame(() => {
    const u = Math.min(0.999, Math.max(0.001, scrollToPath(journeyRuntime.progress)))
    careerRoute.getPositionAtProgress(u, point.current)
    const glow = horizonGlow(journeyRuntime.progress)
    if (target.current) target.current.position.copy(point.current)
    if (light.current) {
      light.current.position.set(point.current.x + 16, point.current.y + 24, point.current.z + 8)
      light.current.intensity = 1.45 + glow * 0.2
    }
    if (rim.current) rim.current.position.set(point.current.x - 10, point.current.y + 9, point.current.z - 4)
    if (fill.current) fill.current.position.set(point.current.x - 3.5, point.current.y + 3.2, point.current.z - 2)
  })

  return (
    <>
      <hemisphereLight args={['#d5e0c8', '#1a4030', 0.85]} />
      <directionalLight ref={rim} position={[-12, 10, 18]} intensity={0.32} color="#f8a41e" />
      <directionalLight
        ref={light}
        position={[18, 26, 8]}
        intensity={1.45}
        color="#fff6e4"
        castShadow={quality.shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0004}
      />
      <group ref={target} />
      {quality.accentLights ? <pointLight ref={fill} intensity={5.5} distance={16} color="#ffefcd" /> : null}
    </>
  )
}

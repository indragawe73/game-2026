import { useLayoutEffect, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ACESFilmicToneMapping, PCFShadowMap, SRGBColorSpace } from 'three'
import { journeyRuntime } from '../app/journeyRuntime'
import type { QualityProfile } from '../utils/performance'
import { Lights } from './Lighting/Lights'
import { JourneyCamera } from './JourneyCamera'
import { JourneyWorld } from './JourneyWorld'

type Props = {
  quality: QualityProfile
  reducedMotion: boolean
  onReady: () => void
}

const FrameBridge = ({ onReady }: { onReady: () => void }) => {
  const invalidate = useThree((state) => state.invalidate)
  const ready = useRef(onReady)
  ready.current = onReady
  useLayoutEffect(() => {
    journeyRuntime.invalidate = invalidate
    invalidate()
    ready.current()
    return () => {
      if (journeyRuntime.invalidate === invalidate) journeyRuntime.invalidate = null
    }
  }, [invalidate])
  return null
}

const JourneyCanvas = ({ quality, reducedMotion, onReady }: Props) => (
  <Canvas
    dpr={quality.dpr}
    shadows={quality.shadows}
    frameloop="demand"
    camera={{ position: [-3.2, 4.8, 30], fov: 34, near: 0.1, far: 180 }}
    gl={{
      antialias: quality.antialias,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    }}
    onCreated={({ gl }) => {
      gl.setClearColor('#01321c')
      gl.shadowMap.type = PCFShadowMap
      gl.toneMapping = ACESFilmicToneMapping
      gl.toneMappingExposure = 1
      gl.outputColorSpace = SRGBColorSpace
    }}
  >
    <FrameBridge onReady={onReady} />
    <color attach="background" args={['#01321c']} />
    <Lights quality={quality} />
    <JourneyCamera />
    <JourneyWorld quality={quality} reducedMotion={reducedMotion} />
  </Canvas>
)

export default JourneyCanvas

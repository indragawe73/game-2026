import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, SRGBColorSpace, Vector3 } from 'three'
import { assetLoad } from './assetLoad'
import { isCareerCheckpoint, playCareerEnter, playChime, playHonk, playImpact, syncCareerAudio, unlockAudio, updateEngine } from './audio'
import { CollisionDebug } from './CollisionDebug'
import { GameWorld } from './GameWorld'
import { input, keys, tickGame, ui, vehicle } from './runtime'
import { impactPulse } from './vehicle'

const desired = new Vector3()
const look = new Vector3()
const lookTarget = new Vector3()

const dampAngle = (current: number, target: number, lambda: number, dt: number) => {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current))
  return current + delta * (1 - Math.exp(-lambda * dt))
}

const CameraRig = () => {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const lookReady = useRef(false)
  const camYaw = useRef<number | null>(null)
  const shake = useRef(0)
  const prev = useRef({ x: vehicle.x, z: vehicle.z })
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const narrow = size.width < 768
    if (camera instanceof PerspectiveCamera) {
      const nextFov = narrow ? 56 : 42
      if (camera.fov !== nextFov) {
        camera.fov = nextFov
        camera.updateProjectionMatrix()
      }
    }
    const jumped = Math.hypot(vehicle.x - prev.current.x, vehicle.z - prev.current.z) > 8
    prev.current.x = vehicle.x
    prev.current.z = vehicle.z
    const followYaw = vehicle.yaw + input.orbitYaw
    if (camYaw.current === null || jumped) camYaw.current = followYaw
    else camYaw.current = dampAngle(camYaw.current, followYaw, 5.2, dt)

    if (impactPulse.strength > 2.2) {
      shake.current = Math.min(0.55, shake.current + impactPulse.strength * 0.035)
    }
    shake.current = Math.max(0, shake.current - dt * 2.8)

    const yaw = camYaw.current
    const distance = (ui.started ? (narrow ? 21.5 : 15.5) : narrow ? 16.5 : 11.5) * input.zoom
    const height = (ui.started ? (narrow ? 12.4 : 10.2) : narrow ? 9.2 : 7.6) + input.orbitPitch * 6
    const quake = shake.current
    desired.set(
      vehicle.x - Math.sin(yaw) * distance + Math.sin(performance.now() * 0.05) * quake * 0.35,
      vehicle.y + height + Math.cos(performance.now() * 0.07) * quake * 0.22,
      vehicle.z - Math.cos(yaw) * distance + Math.cos(performance.now() * 0.06) * quake * 0.35,
    )
    if (jumped) camera.position.copy(desired)
    else camera.position.lerp(desired, 1 - Math.exp(-dt * 5.4))

    const ahead = Math.max(-0.45, Math.min(1.35, vehicle.speed * 0.15))
    const targetX = vehicle.x + Math.sin(vehicle.yaw) * ahead
    const targetY = vehicle.y + 0.85
    const targetZ = vehicle.z + Math.cos(vehicle.yaw) * ahead
    if (!lookReady.current || jumped || Math.hypot(targetX - look.x, targetZ - look.z) > 12) {
      look.set(targetX, targetY, targetZ)
      lookReady.current = true
    } else {
      lookTarget.set(targetX, targetY, targetZ)
      look.lerp(lookTarget, 1 - Math.exp(-dt * 6.4))
    }
    camera.lookAt(look)
  })
  return null
}

const SceneReady = ({ onReady }: { onReady: () => void }) => {
  const { gl, scene, camera } = useThree()
  const frames = useRef(0)
  const compiled = useRef(false)
  const done = useRef(false)

  useFrame(() => {
    if (done.current || assetLoad.error) return
    if (!assetLoad.finished) return
    frames.current += 1
    if (!compiled.current && frames.current >= 2) {
      gl.compile(scene, camera)
      compiled.current = true
      return
    }
    if (compiled.current && frames.current >= 4) {
      done.current = true
      onReady()
    }
  })
  return null
}

const Loop = () => {
  const lastVisit = useRef<string | null>(null)
  useFrame((state, delta) => {
    tickGame(Math.min(delta, 0.05), state.clock.elapsedTime * 1000)
    updateEngine(vehicle.speed, ui.muted, ui.started && Math.abs(vehicle.speed) > 0.2)
    if (impactPulse.strength > 2.2) {
      if (!ui.muted) playImpact(impactPulse.strength)
      impactPulse.strength = 0
    } else {
      impactPulse.strength *= 0.5
    }
    if (ui.activeId && ui.activeId !== lastVisit.current) {
      lastVisit.current = ui.activeId
      if (!ui.muted) {
        if (isCareerCheckpoint(ui.activeId)) playCareerEnter(ui.activeId)
        else playChime()
      }
    }
    if (!ui.activeId) lastVisit.current = null
    syncCareerAudio(ui.activeId, ui.muted)
  })
  return null
}

const Lights = ({ shadows }: { shadows: boolean }) => (
  <>
    <hemisphereLight args={['#f4fbff', '#6d8f4e', 0.7]} />
    <directionalLight
      castShadow={shadows}
      position={[36, 48, 18]}
      intensity={2.45}
      shadow-mapSize-width={shadows ? 768 : 512}
      shadow-mapSize-height={shadows ? 768 : 512}
      shadow-camera-left={-90}
      shadow-camera-right={90}
      shadow-camera-top={90}
      shadow-camera-bottom={-90}
      shadow-camera-near={1}
      shadow-camera-far={140}
    />
    <ambientLight intensity={0.18} />
  </>
)

type Props = {
  low: boolean
  shadows: boolean
  onReady: () => void
}

export const GameCanvas = ({ low, shadows, onReady }: Props) => {
  const ready = useRef(false)
  const [hidden, setHidden] = useState(() => document.hidden)

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    const honk = () => {
      if (!ui.started) return
      unlockAudio()
      if (!ui.muted) playHonk()
    }
    const down = (event: KeyboardEvent) => {
      if (!ui.started) return
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault()
      keys.add(event.code)
      if ((event.code === 'KeyH' || event.code === 'Space') && !event.repeat) honk()
    }
    const up = (event: KeyboardEvent) => {
      keys.delete(event.code)
    }
    const onContext = (event: MouseEvent) => {
      if (!ui.started) return
      event.preventDefault()
      honk()
    }
    const onPointer = (event: PointerEvent) => {
      if (!ui.started) return
      if (event.button === 2) honk()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('contextmenu', onContext)
    window.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('contextmenu', onContext)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [])

  return (
    <Canvas
      frameloop={hidden ? 'never' : 'always'}
      dpr={low ? [1, 1] : [1, 1.35]}
      shadows={shadows}
      camera={{ position: [8, 7, 28], fov: low ? 56 : 42, near: 0.1, far: 220 }}
      gl={{ antialias: !low, powerPreference: 'high-performance', alpha: false }}
      onCreated={({ gl }) => {
        gl.setClearColor('#8ec8ea')
        gl.shadowMap.type = PCFShadowMap
        gl.toneMapping = ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
        gl.outputColorSpace = SRGBColorSpace
      }}
    >
      <color attach="background" args={['#8ec8ea']} />
      <fog attach="fog" args={['#c5e4f4', 80, 190]} />
      <Lights shadows={shadows} />
      <CameraRig />
      <Loop />
      <Suspense fallback={null}>
        <GameWorld low={low} />
        <CollisionDebug />
        <SceneReady
          onReady={() => {
            if (ready.current) return
            ready.current = true
            onReady()
          }}
        />
      </Suspense>
    </Canvas>
  )
}

import { useFrame } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, Group, MeshStandardMaterial, Object3D, SRGBColorSpace } from 'three'
import { journeyRuntime } from '../../app/journeyRuntime'
import { smoothstep } from '../../utils/progress'
import type { Materials } from '../materials'
import { modelUrl } from '../models/modelAssets'
import { OptionalModel } from '../models/OptionalModel'
import { experienceStageVisible } from '../stageVisibility'
import { OrbitCheckout } from './OrbitCheckout'

type Props = {
  materials: Materials
  reducedMotion: boolean
}

const wrap = (value: number) => value - Math.floor(value)

const tick = (reducedMotion: boolean, time: { current: number }, delta: number) => {
  if (!reducedMotion) {
    time.current += Math.min(delta, 0.05)
    journeyRuntime.invalidate?.()
  }
}

/**
 * A Japanese shop counter holds a retail checkout loop: products leave the rack,
 * pass the POS, and drop into a basket. That is the reusable retail work for Orbit-3.
 */
export const OrbitStage = ({ materials, reducedMotion }: Props) => (
  <group>
    {[-0.9, 0.9].map((x) =>
      [-0.4, 0.4].map((z) => (
        <mesh key={`${x}-${z}`} position={[x, 0.08, z]} material={materials.trim}>
          <boxGeometry args={[0.12, 0.16, 0.12]} />
        </mesh>
      )),
    )}
    <mesh position={[0, 0.22, 0]} material={materials.wood} receiveShadow>
      <boxGeometry args={[2.35, 0.16, 1.15]} />
    </mesh>
    <mesh position={[0, 0.92, -0.5]} material={materials.facade}>
      <boxGeometry args={[1.85, 0.95, 0.05]} />
    </mesh>
    {[-0.78, -0.26, 0.26, 0.78].map((x) => (
      <mesh key={x} position={[x, 0.92, -0.46]} material={materials.wood}>
        <boxGeometry args={[0.035, 0.95, 0.035]} />
      </mesh>
    ))}
    {[-0.55, 0, 0.55].map((x) => (
      <mesh key={`noren-${x}`} position={[x, 1.18, 0.48]} material={materials.indigo}>
        <boxGeometry args={[0.26, 0.38, 0.025]} />
      </mesh>
    ))}
    <mesh position={[1.02, 1.05, 0.15]} material={materials.wood}>
      <cylinderGeometry args={[0.025, 0.025, 0.62, 6]} />
    </mesh>
    <mesh position={[1.02, 1.4, 0.15]} material={materials.lamp}>
      <sphereGeometry args={[0.09, 10, 8]} />
    </mesh>
    {/* Simple shelf the checkout products leave from. */}
    <mesh position={[-0.7, 0.55, -0.05]} material={materials.wood}>
      <boxGeometry args={[0.55, 0.06, 0.35]} />
    </mesh>
    <mesh position={[-0.7, 0.85, -0.05]} material={materials.wood}>
      <boxGeometry args={[0.55, 0.06, 0.35]} />
    </mesh>
    {[-0.92, -0.48].map((x) => (
      <mesh key={`shelf-${x}`} position={[x, 0.7, -0.05]} material={materials.trim}>
        <boxGeometry args={[0.05, 0.55, 0.05]} />
      </mesh>
    ))}
    <OrbitCheckout reducedMotion={reducedMotion} fallback={<OrbitRailFallback materials={materials} reducedMotion={reducedMotion} />} />
  </group>
)

/** Built-in rail animation kept as the fallback when orbit.glb is missing. */
const OrbitRailFallback = ({ materials, reducedMotion }: Props) => {
  const blocks = useRef<Group>(null)
  const phone = useRef<Group>(null)
  const board = useRef<Group>(null)
  const time = useRef(1.6)

  useFrame((_, delta) => {
    if (!experienceStageVisible() || !blocks.current || !phone.current || !board.current) return
    tick(reducedMotion, time, delta)
    let nearPhone = 0
    let nearBoard = 0
    blocks.current.children.forEach((block, child) => {
      const local = wrap(time.current * 0.11 + child * 0.25)
      const travel = smoothstep(0.1, 0.86, local)
      const tucked = Math.max(smoothstep(0.9, 1, local), 1 - smoothstep(0, 0.1, local))
      const x = -0.92 + travel * 1.84
      block.position.set(x, 0.64 - tucked * 0.42, 0.08 - tucked * 0.55)
      if (tucked < 0.2 && x < -0.35) nearPhone = Math.max(nearPhone, 1 - Math.abs(x + 0.62) * 3)
      if (tucked < 0.2 && x > 0.25) nearBoard = Math.max(nearBoard, 1 - Math.abs(x - 0.62) * 3)
    })
    phone.current.scale.setScalar(1 + nearPhone * 0.08)
    board.current.scale.setScalar(1 + nearBoard * 0.08)
  })

  return (
    <group>
      <mesh position={[0, 0.46, 0.12]} material={materials.metal}>
        <boxGeometry args={[1.95, 0.035, 0.07]} />
      </mesh>
      {[-0.95, 0.95].map((x) => (
        <mesh key={`stop-${x}`} position={[x, 0.52, 0.12]} material={materials.trim}>
          <boxGeometry args={[0.06, 0.14, 0.1]} />
        </mesh>
      ))}
      <group ref={phone} position={[-0.68, 0.5, 0.4]}>
        <mesh material={materials.stone}>
          <boxGeometry args={[0.28, 0.42, 0.06]} />
        </mesh>
        <mesh position={[0, 0.02, 0.04]} material={materials.screen}>
          <boxGeometry args={[0.18, 0.26, 0.02]} />
        </mesh>
      </group>
      <group ref={board} position={[0.68, 0.56, 0.4]}>
        <mesh material={materials.trim}>
          <boxGeometry args={[0.52, 0.32, 0.05]} />
        </mesh>
        <mesh position={[0, 0, 0.035]} material={materials.screen}>
          <boxGeometry args={[0.4, 0.2, 0.02]} />
        </mesh>
      </group>
      <group ref={blocks}>
        {[0, 1, 2, 3].map((child) => (
          <mesh key={child} material={child % 2 === 0 ? materials.accent : materials.metal}>
            <boxGeometry args={[0.14, 0.14, 0.14]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** klema.glb crate nodes that ride the conveyor. Their origin is the crate base. */
const BELT_CRATES = ['BeltCrate0', 'BeltCrate1', 'BeltCrate2']
/** Belt top height; procedural boxes are centred, GLB crates sit on their base. */
const BELT_TOP = 0.43

/**
 * Crates pass under a camera. The head dips when a mark lines up, and the side
 * panel brightens. That is the factory vision check feeding a live dashboard.
 * Pallet and hand trucks from klema.glb dress the warehouse floor around it.
 */
export const KlemaStage = ({ materials, reducedMotion }: Props) => {
  const belt = useRef<Group>(null)
  const head = useRef<Group>(null)
  const panel = useRef<Group>(null)
  const crates = useRef<Object3D[]>([])
  const time = useRef(1.2)

  const onScene = useCallback((scene: Object3D | null) => {
    crates.current = scene
      ? BELT_CRATES.map((name) => scene.getObjectByName(name)).filter((node): node is Object3D => !!node)
      : []
    if (belt.current) belt.current.visible = crates.current.length === 0
  }, [])

  useFrame((_, delta) => {
    if (!experienceStageVisible() || !belt.current || !head.current || !panel.current) return
    tick(reducedMotion, time, delta)
    const travel = wrap(time.current * 0.12)
    const glb = crates.current.length > 0
    const items = glb ? crates.current : belt.current.children
    const baseY = glb ? BELT_TOP : BELT_TOP + 0.07
    let aligned = 0
    let headZ = 0
    items.forEach((box, child) => {
      const local = wrap(travel + child * 0.34)
      const along = smoothstep(0.08, 0.88, local)
      const tucked = Math.max(smoothstep(0.9, 1, local), 1 - smoothstep(0, 0.08, local))
      const z = -0.72 + along * 1.44
      box.position.set(0, baseY - tucked * 0.28, z)
      box.visible = tucked < 0.4
      const score = tucked < 0.15 ? 1 - Math.abs(z) * 4 : 0
      if (score > aligned) {
        aligned = score
        headZ = z
      }
    })
    head.current.position.z = headZ
    head.current.position.y = 1.22 - aligned * 0.08
    panel.current.scale.setScalar(0.72 + aligned * 0.38)
  })

  return (
    <group>
      <mesh position={[0, 0.12, 0]} material={materials.sand} receiveShadow>
        <boxGeometry args={[2.2, 0.18, 1.55]} />
      </mesh>
      {[-0.82, 0.82].map((x) => (
        <mesh key={x} position={[x, 0.92, 0]} material={materials.sand}>
          <boxGeometry args={[0.14, 1.35, 0.14]} />
        </mesh>
      ))}
      <mesh position={[0, 1.58, 0]} material={materials.sand}>
        <boxGeometry args={[1.8, 0.1, 0.14]} />
      </mesh>
      <mesh position={[0, 0.36, 0]} material={materials.metal}>
        <boxGeometry args={[0.62, 0.06, 1.65]} />
      </mesh>
      {[-0.62, 0.62].map((z) => (
        <mesh key={`roll-${z}`} position={[0, 0.34, z]} rotation={[0, 0, Math.PI / 2]} material={materials.trim}>
          <cylinderGeometry args={[0.07, 0.07, 0.7, 8]} />
        </mesh>
      ))}
      {[-0.48, 0.48].map((x) => (
        <mesh key={`post-${x}`} position={[x, 1.02, 0]} material={materials.metal}>
          <boxGeometry args={[0.06, 1.05, 0.06]} />
        </mesh>
      ))}
      <mesh position={[0, 1.52, 0]} material={materials.metal}>
        <boxGeometry args={[1.05, 0.05, 0.05]} />
      </mesh>
      <group ref={head} position={[0, 1.22, 0]}>
        <mesh material={materials.trim}>
          <boxGeometry args={[0.26, 0.14, 0.2]} />
        </mesh>
        <mesh position={[0, -0.12, 0]} material={materials.screen}>
          <cylinderGeometry args={[0.07, 0.09, 0.07, 8]} />
        </mesh>
      </group>
      <group ref={panel} position={[0.95, 0.72, 0.15]}>
        <mesh material={materials.trim}>
          <boxGeometry args={[0.08, 0.42, 0.32]} />
        </mesh>
        <mesh position={[-0.05, 0, 0]} material={materials.screen}>
          <boxGeometry args={[0.02, 0.26, 0.2]} />
        </mesh>
      </group>
      <group ref={belt}>
        {[0, 1, 2].map((child) => (
          <group key={child}>
            <mesh material={materials.stone}>
              <boxGeometry args={[0.26, 0.14, 0.26]} />
            </mesh>
            <mesh position={[0, 0.08, 0]} material={materials.accent}>
              <boxGeometry args={[0.1, 0.02, 0.1]} />
            </mesh>
          </group>
        ))}
      </group>
      <OptionalModel slot="klema" shadows animate={false} onScene={onScene} fallback={null} />
    </group>
  )
}

const rupiahMaterial = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (context) {
    context.fillStyle = '#01321c'
    context.fillRect(0, 0, 256, 128)
    context.fillStyle = '#ffefcd'
    context.font = '700 96px sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText('Rp', 128, 70)
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.needsUpdate = true
  const material = new MeshStandardMaterial({
    color: '#ffffff',
    map,
    emissive: '#ffefcd',
    emissiveMap: map,
    emissiveIntensity: 0.35,
    roughness: 0.45,
  })
  return material
}

/**
 * A note leaves the ATM while the phone confirms the same transfer.
 * Both screens read Rp. That is the banking work: mobile and the machine.
 */
export const AtsStage = ({ materials, reducedMotion }: Props) => {
  const bill = useRef<Group>(null)
  const phone = useRef<Group>(null)
  const time = useRef(0.6)
  const rupiah = useMemo(rupiahMaterial, [])
  const glbAtm = modelUrl('atm') !== null
  const slot = glbAtm ? GLB_SLOT : BOX_SLOT

  useEffect(
    () => () => {
      rupiah.map?.dispose()
      rupiah.dispose()
    },
    [rupiah],
  )

  useFrame((_, delta) => {
    if (!experienceStageVisible() || !bill.current || !phone.current) return
    tick(reducedMotion, time, delta)
    const cycle = wrap(time.current * 0.16)
    const out = smoothstep(0.22, 0.46, cycle) * (1 - smoothstep(0.72, 0.9, cycle))
    bill.current.position.z = slot[2] + out * 0.34
    phone.current.scale.setScalar(1 + out * 0.06)
  })

  return (
    <group>
      <group position={ATM_GLB_POSITION}>
        <OptionalModel
          slot="atm"
          shadows
          animate={false}
          fallback={
            <group position={ATM_GLB_POSITION.map((v) => -v) as [number, number, number]}>
              <BoxAtm materials={materials} rupiah={rupiah} />
            </group>
          }
        />
        {glbAtm ? (
          <mesh position={[0.017, 1.163, 0.05]} rotation={[-0.47, 0, 0]} material={rupiah}>
            <planeGeometry args={[0.4, 0.26]} />
          </mesh>
        ) : null}
      </group>
      <group ref={bill} position={slot}>
        <mesh material={materials.facade}>
          <boxGeometry args={[0.32, 0.016, 0.18]} />
        </mesh>
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={rupiah}>
          <planeGeometry args={[0.2, 0.1]} />
        </mesh>
      </group>
      <group ref={phone} position={[0.62, 0.78, 0.08]} rotation={[-0.18, 0, 0]}>
        <mesh material={materials.trim} castShadow>
          <boxGeometry args={[0.5, 0.92, 0.07]} />
        </mesh>
        <mesh position={[0, 0.04, 0.04]} material={materials.screen}>
          <boxGeometry args={[0.38, 0.7, 0.015]} />
        </mesh>
        <mesh position={[0, 0.22, 0.055]} material={rupiah}>
          <planeGeometry args={[0.24, 0.14]} />
        </mesh>
        {[0, 1, 2].map((row) => (
          <mesh key={row} position={[-0.02, 0.02 - row * 0.14, 0.055]} material={materials.accent}>
            <boxGeometry args={[0.22, 0.035, 0.012]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** Base of the GLB ATM in stage space. Its front panel then lines up with the old box ATM. */
const ATM_GLB_POSITION: [number, number, number] = [-0.48, 0.04, -0.15]
/** Where the note rests before it slides out: the GLB cash slot, or the box ATM's slot. */
const GLB_SLOT: [number, number, number] = [-0.48 - 0.1, 0.04 + 0.36, -0.15 + 0.34]
const BOX_SLOT: [number, number, number] = [-0.48, 0.3, 0.2]

const BoxAtm = ({ materials, rupiah }: { materials: Materials; rupiah: MeshStandardMaterial }) => (
  <group>
    <mesh position={[-0.48, 0.86, 0]} material={materials.stone} castShadow>
      <boxGeometry args={[0.82, 1.64, 0.5]} />
    </mesh>
    <mesh position={[-0.48, 1.58, 0.02]} material={materials.accent}>
      <boxGeometry args={[0.82, 0.08, 0.5]} />
    </mesh>
    <mesh position={[-0.48, 1.18, 0.26]} material={materials.trim}>
      <boxGeometry args={[0.58, 0.42, 0.03]} />
    </mesh>
    <mesh position={[-0.48, 1.18, 0.28]} material={rupiah}>
      <planeGeometry args={[0.48, 0.28]} />
    </mesh>
    {[0, 1, 2].map((row) =>
      [0, 1, 2].map((column) => (
        <mesh key={`${row}-${column}`} position={[-0.66 + column * 0.16, 0.78 - row * 0.14, 0.27]} material={materials.metal}>
          <boxGeometry args={[0.09, 0.08, 0.03]} />
        </mesh>
      )),
    )}
    <mesh position={[-0.48, 0.38, 0.26]} material={materials.trim}>
      <boxGeometry args={[0.4, 0.05, 0.03]} />
    </mesh>
  </group>
)

/**
 * A taxi drives the lane on a loop.
 * It returns out of sight under the curb so the loop does not jump.
 * The bird on the nose is an original mark, not a traced logo.
 */
export const BluebirdStage = ({ materials, reducedMotion }: Props) => {
  const car = useRef<Group>(null)
  const time = useRef(2.2)

  useFrame((_, delta) => {
    if (!experienceStageVisible() || !car.current) return
    tick(reducedMotion, time, delta)
    const phase = wrap(time.current / 6)
    const along = Math.min(1, Math.max(0, (phase - 0.06) / 0.84))
    const tucked = Math.max(smoothstep(0.9, 1, phase), 1 - smoothstep(0, 0.06, phase))
    car.current.position.set(-0.75 + along * 1.5, TAXI_FLOOR - tucked * 0.5, -0.12 - tucked * 0.7)
  })

  return (
    <group position={[0.15, 0.95, -0.25]}>
      <mesh position={[0, 0.08, 0.48]} material={materials.stone} receiveShadow>
        <boxGeometry args={[2.5, 0.14, 0.48]} />
      </mesh>
      <mesh position={[0, 0.04, -0.18]} material={materials.road} receiveShadow>
        <boxGeometry args={[2.7, 0.06, 0.85]} />
      </mesh>
      <mesh position={[1.05, 0.42, 0.62]} material={materials.metal}>
        <cylinderGeometry args={[0.03, 0.03, 0.55, 6]} />
      </mesh>
      <mesh position={[1.05, 0.72, 0.62]} material={materials.lamp}>
        <sphereGeometry args={[0.05, 8, 6]} />
      </mesh>
      <group ref={car} position={[-1.5, TAXI_FLOOR, -0.12]} scale={TAXI_SCALE}>
        <OptionalModel
          slot="taxi"
          shadows
          animate={false}
          fallback={
            <group position={[0, TAXI_WHEEL_DROP, 0]}>
              <ProceduralTaxi materials={materials} />
            </group>
          }
        />
      </group>
    </group>
  )
}

/** Lane surface the wheels rest on, in stage space. */
const TAXI_FLOOR = 0.07
const TAXI_SCALE = 1.2
/** Distance from the built-in taxi's body centre down to its wheel bottoms. */
const TAXI_WHEEL_DROP = 0.18

const ProceduralTaxi = ({ materials }: { materials: Materials }) => (
  <>
    <mesh material={materials.taxi} castShadow>
      <boxGeometry args={[0.98, 0.26, 0.44]} />
    </mesh>
    <mesh position={[0.04, 0.24, 0]} material={materials.eye}>
      <boxGeometry args={[0.46, 0.18, 0.38]} />
    </mesh>
    {[0.32, -0.32].map((x) => (
      <mesh key={x} position={[x, -0.1, 0.18]} rotation={[Math.PI / 2, 0, 0]} material={materials.trim}>
        <cylinderGeometry args={[0.08, 0.08, 0.05, 8]} />
      </mesh>
    ))}
    <mesh position={[0.02, 0.4, 0]} material={materials.lamp}>
      <boxGeometry args={[0.18, 0.05, 0.1]} />
    </mesh>
    <mesh position={[0.42, 0.04, 0.2]} material={materials.lamp}>
      <sphereGeometry args={[0.032, 8, 6]} />
    </mesh>
    <mesh position={[0.34, 0.06, 0.23]} rotation={[0, 0, 0.55]} material={materials.eye}>
      <coneGeometry args={[0.035, 0.07, 4]} />
    </mesh>
    <mesh position={[0.22, 0.04, 0.22]} material={materials.taxi}>
      <boxGeometry args={[0.24, 0.2, 0.028]} />
    </mesh>
  </>
)

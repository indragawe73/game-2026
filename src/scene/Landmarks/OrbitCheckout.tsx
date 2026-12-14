import { useFrame } from '@react-three/fiber'
import { useCallback, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Group, Object3D } from 'three'
import { journeyRuntime } from '../../app/journeyRuntime'
import { smoothstep } from '../../utils/progress'
import { OptionalModel } from '../models/OptionalModel'
import { experienceStageVisible } from '../stageVisibility'

type Props = {
  reducedMotion: boolean
  /** Built-in Orbit stage shown while the GLB loads or if it is missing. */
  fallback: ReactNode
}

const wrap = (value: number) => value - Math.floor(value)

const PRODUCTS = ['Chips', 'Cereal', 'Milk Bottle', 'Chocolate Bar (1)', 'Can 1', 'Sauce'] as const

/** Start near the rack, scan over the POS, then drop into the basket. */
const path = (phase: number): [number, number, number, number] => {
  const shelf: [number, number, number] = [-0.55, 0.55, 0.05]
  const scan: [number, number, number] = [0.35, 0.42, 0.25]
  const basket: [number, number, number] = [0.15, 0.38, 0.35]
  const leave = Math.max(smoothstep(0.88, 1, phase), 1 - smoothstep(0, 0.08, phase))
  const toScan = smoothstep(0.1, 0.45, phase)
  const toBasket = smoothstep(0.5, 0.78, phase)
  const x = shelf[0] + (scan[0] - shelf[0]) * toScan + (basket[0] - scan[0]) * toBasket
  const y = shelf[1] + (scan[1] - shelf[1]) * toScan + (basket[1] - scan[1]) * toBasket - leave * 0.5
  const z = shelf[2] + (scan[2] - shelf[2]) * toScan + (basket[2] - scan[2]) * toBasket - leave * 0.4
  const glow = smoothstep(0.4, 0.48, phase) * (1 - smoothstep(0.55, 0.65, phase)) * (1 - leave)
  return [x, y, z, glow]
}

/**
 * Products leave the rack, pass the POS scanner, and drop into the basket.
 * The monitor pulses when a product is scanned. That is the retail checkout loop.
 */
export const OrbitCheckout = ({ reducedMotion, fallback }: Props) => {
  const root = useRef<Group>(null)
  const products = useRef<Object3D[]>([])
  const monitor = useRef<Object3D | null>(null)
  const monitorScale = useRef(1)
  const time = useRef(0.4)

  const onScene = useCallback((scene: Object3D | null) => {
    if (monitor.current) monitor.current.scale.setScalar(monitorScale.current)
    products.current = []
    monitor.current = null
    if (!scene) return
    for (const name of PRODUCTS) {
      const node = scene.getObjectByName(name)
      if (node) products.current.push(node)
    }
    const screen = scene.getObjectByName('Moniter') ?? null
    if (screen) {
      // The loader caches the scene across remounts, so the authored scale is
      // read once; reading it later would capture a mid-pulse scale and compound.
      screen.userData.baseScale ??= screen.scale.x
      monitorScale.current = screen.userData.baseScale as number
    }
    monitor.current = screen
    journeyRuntime.invalidate?.()
  }, [])

  useLayoutEffect(() => () => onScene(null), [onScene])

  useFrame((_, delta) => {
    if (!experienceStageVisible() || products.current.length === 0) return
    if (!reducedMotion) {
      time.current += Math.min(delta, 0.05)
      journeyRuntime.invalidate?.()
    }
    let glow = 0
    products.current.forEach((product, index) => {
      const phase = wrap(time.current * 0.12 + index / products.current.length)
      const [x, y, z, pulse] = path(phase)
      product.position.set(x, y, z)
      product.rotation.y = phase * Math.PI * 2
      product.visible = z > -0.2
      glow = Math.max(glow, pulse)
    })
    if (monitor.current) monitor.current.scale.setScalar(monitorScale.current * (1 + glow * 0.14))
  })

  return (
    <group ref={root}>
      <OptionalModel slot="orbit" shadows animate={false} onScene={onScene} fallback={<>{fallback}</>} />
    </group>
  )
}

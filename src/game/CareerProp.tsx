import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group, MathUtils } from 'three'
import { ui } from './runtime'

type Motif = 'store' | 'lab' | 'booth' | 'taxi' | 'shop' | 'market' | 'carnival' | 'cottage' | 'mystery'

const MOTIF: Record<string, Motif> = {
  'orbit-3': 'store',
  klema: 'lab',
  ats: 'booth',
  bluebird: 'taxi',
  blanja: 'shop',
  docart: 'market',
  homecredit: 'carnival',
  klikeat: 'cottage',
  contact: 'mystery',
}

type Props = {
  id: string
  children: ReactNode
}

/** Idle/active motion for career landmarks, themed to each building. */
export const CareerProp = ({ id, children }: Props) => {
  const group = useRef<Group>(null)
  const spark = useRef<Group>(null)
  const motif = MOTIF[id] ?? 'store'
  const seeds = useMemo(
    () =>
      Array.from({ length: 6 }, (_, index) => ({
        angle: (index / 6) * Math.PI * 2,
        radius: 2.4 + (index % 3) * 0.35,
        speed: 0.7 + index * 0.11,
        size: 0.08 + (index % 2) * 0.04,
      })),
    [],
  )

  useFrame(({ clock }, delta) => {
    const root = group.current
    if (!root) return
    const active = ui.activeId === id
    const t = clock.elapsedTime
    const blend = 1 - Math.exp(-delta * (active ? 5.5 : 3.2))

    let targetY = 0
    let targetYaw = 0
    let targetPitch = 0
    let targetScale = 1

    if (active) {
      switch (motif) {
        case 'store':
          targetY = Math.sin(t * 2.4) * 0.05
          targetScale = 1 + Math.sin(t * 3.1) * 0.018
          break
        case 'lab':
          targetY = Math.sin(t * 1.6) * 0.04
          targetYaw = Math.sin(t * 0.9) * 0.035
          targetScale = 1 + Math.sin(t * 4.2) * 0.012
          break
        case 'booth':
          targetY = Math.sin(t * 1.8) * 0.06
          targetPitch = Math.sin(t * 1.2) * 0.02
          break
        case 'taxi':
          targetY = Math.abs(Math.sin(t * 5.5)) * 0.08
          targetYaw = Math.sin(t * 2.2) * 0.05
          targetPitch = Math.sin(t * 3.4) * 0.025
          break
        case 'shop':
          targetY = Math.sin(t * 2.8) * 0.045
          targetScale = 1 + Math.sin(t * 5) * 0.02
          break
        case 'market':
          targetY = Math.sin(t * 2.1) * 0.055
          targetYaw = Math.sin(t * 1.4) * 0.04
          break
        case 'carnival':
          targetY = Math.sin(t * 2.6) * 0.07
          targetYaw = Math.sin(t * 1.15) * 0.35
          targetScale = 1 + Math.sin(t * 2) * 0.015
          break
        case 'cottage':
          targetY = Math.sin(t * 1.35) * 0.04
          targetYaw = Math.sin(t * 0.75) * 0.03
          targetScale = 1 + Math.sin(t * 1.6) * 0.01
          break
        case 'mystery':
          // Mario-style hop + wobble when approached.
          targetY = Math.abs(Math.sin(t * 6.2)) * 0.42 + 0.08
          targetYaw = Math.sin(t * 3.2) * 0.55
          targetScale = 1 + Math.sin(t * 8) * 0.06
          break
        default:
          break
      }
    }

    root.position.y = MathUtils.damp(root.position.y, targetY, active ? (motif === 'mystery' ? 10 : 6) : 4, delta)
    root.rotation.y = MathUtils.damp(root.rotation.y, targetYaw, active ? (motif === 'mystery' ? 8 : 4) : 3, delta)
    root.rotation.x = MathUtils.damp(root.rotation.x, targetPitch, 5, delta)
    const scale = MathUtils.damp(root.scale.x, targetScale, 6, delta)
    root.scale.setScalar(scale)

    if (spark.current) {
      spark.current.visible = active
      if (active) {
        spark.current.children.forEach((child, index) => {
          const seed = seeds[index]
          if (!seed) return
          const spin = t * seed.speed * (motif === 'mystery' ? 2.2 : 1) + seed.angle
          const lift =
            1.2 +
            Math.sin(t * 2.4 + index) * 0.55 +
            (motif === 'carnival' ? 1.4 : 0) +
            (motif === 'mystery' ? 0.8 : 0)
          const radius = seed.radius * (motif === 'mystery' ? 0.55 : 1)
          child.position.set(Math.cos(spin) * radius, lift, Math.sin(spin) * radius)
          child.rotation.y += delta * 2.5
          const pulse = 0.7 + Math.sin(t * 4 + index) * 0.3
          child.scale.setScalar(seed.size * 10 * pulse * (0.65 + blend * 0.35))
        })
      }
    }
  })

  const sparkColor =
    motif === 'taxi'
      ? '#3d78c4'
      : motif === 'carnival'
        ? '#f0a23a'
        : motif === 'market'
          ? '#7a62c4'
          : motif === 'lab'
            ? '#e07a4a'
            : motif === 'cottage'
              ? '#5aa36a'
              : motif === 'shop'
                ? '#c45c8a'
                : motif === 'booth'
                  ? '#3f8f78'
                  : motif === 'mystery'
                    ? '#f6d23a'
                    : '#f0a23a'

  return (
    <group ref={group}>
      {children}
      <group ref={spark} visible={false}>
        {seeds.map((seed, index) => (
          <mesh key={`${id}-spark-${index}`} castShadow={false}>
            <octahedronGeometry args={[seed.size, 0]} />
            <meshStandardMaterial color="#fff6e4" emissive={sparkColor} emissiveIntensity={0.85} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

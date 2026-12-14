import { Suspense, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { vehicle } from './runtime'

type Props = {
  x: number
  z: number
  /** Keep loaded once visited so props do not pop out behind the camera. */
  keep?: boolean
  /** World-unit radius before the landmark GLB begins loading. */
  radius?: number
  children: ReactNode
}

/** Defers heavy landmark GLBs until the van is nearby — keeps the drive loop smooth. */
export const LandmarkGate = ({ x, z, keep = true, radius = 48, children }: Props) => {
  const [load, setLoad] = useState(false)
  const loaded = useRef(false)

  useFrame(() => {
    if (loaded.current && keep) return
    const near = Math.hypot(vehicle.x - x, vehicle.z - z) < radius
    if (near) {
      loaded.current = true
      if (!load) setLoad(true)
    } else if (!keep && load) {
      setLoad(false)
    }
  })

  if (!load) return null
  return <Suspense fallback={null}>{children}</Suspense>
}

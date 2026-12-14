import { useEffect, useMemo } from 'react'
import { createRoadSlab } from '../utils/roadGeometry'
import { getJourneyCurve } from '../utils/splinePath'
import { getRavineSpan } from '../utils/terrain'
import type { Materials } from './materials'

type Props = {
  materials: Materials
}

export const JourneyRoad = ({ materials }: Props) => {
  const geometry = useMemo(() => {
    const curve = getJourneyCurve()
    const span = getRavineSpan()
    const shoulder = createRoadSlab(curve, { width: 2.85, lift: 0.028, thickness: 0.08, segments: 160, u1: 1 })
    const road = createRoadSlab(curve, { width: 1.42, lift: 0.058, thickness: 0.1, segments: 180, u1: 1 })
    const line = createRoadSlab(curve, { width: 0.05, lift: 0.072, thickness: 0.012, segments: 150, dash: true, u1: 0.99 })
    const left = span
      ? createRoadSlab(curve, { width: 0.05, lift: 0.42, thickness: 0.04, sideOffset: 0.78, u0: span.u0, u1: span.u1, segments: 40 })
      : null
    const right = span
      ? createRoadSlab(curve, { width: 0.05, lift: 0.42, thickness: 0.04, sideOffset: -0.78, u0: span.u0, u1: span.u1, segments: 40 })
      : null
    return { shoulder, road, line, left, right }
  }, [])

  useEffect(
    () => () => {
      geometry.shoulder.dispose()
      geometry.road.dispose()
      geometry.line.dispose()
      geometry.left?.dispose()
      geometry.right?.dispose()
    },
    [geometry],
  )

  return (
    <group>
      <mesh geometry={geometry.shoulder} material={materials.earth} receiveShadow />
      <mesh geometry={geometry.road} material={materials.road} receiveShadow />
      <mesh geometry={geometry.line} material={materials.line} />
      {geometry.left ? <mesh geometry={geometry.left} material={materials.metal} /> : null}
      {geometry.right ? <mesh geometry={geometry.right} material={materials.metal} /> : null}
    </group>
  )
}

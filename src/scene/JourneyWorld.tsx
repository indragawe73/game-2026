import { useEffect, useMemo } from 'react'
import type { QualityProfile } from '../utils/performance'
import { Stars } from './Environment/Stars'
import { Terrain } from './Environment/Terrain'
import { Vegetation } from './Environment/Vegetation'
import { WorldBoundary } from './Environment/WorldBoundary'
import { JourneyCharacter } from './JourneyCharacter'
import { JourneyRoad } from './JourneyRoad'
import { Landmarks } from './Landmarks/Landmarks'
import { createMaterials, disposeMaterials } from './materials'

type Props = {
  quality: QualityProfile
  reducedMotion: boolean
}

export const JourneyWorld = ({ quality, reducedMotion }: Props) => {
  const materials = useMemo(() => createMaterials(), [])
  useEffect(() => () => disposeMaterials(materials), [materials])

  return (
    <group>
      <Terrain materials={materials} />
      <JourneyRoad materials={materials} />
      <Vegetation quality={quality} materials={materials} />
      <WorldBoundary materials={materials} quality={quality} />
      <Landmarks materials={materials} reducedMotion={reducedMotion} shadows={quality.shadows} />
      <Stars count={quality.stars} />
      <JourneyCharacter materials={materials} shadows={quality.shadows} />
    </group>
  )
}

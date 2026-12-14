import { Suspense, lazy, useLayoutEffect, useMemo, useRef } from 'react'
import { ConeGeometry, CylinderGeometry, DodecahedronGeometry, InstancedMesh, Object3D, SphereGeometry, Vector3 } from 'three'
import type { QualityProfile } from '../../utils/performance'
import { scatterRocks, scatterTrees, type ScatterItem } from '../../utils/scatter'
import { getJourneyCurve } from '../../utils/splinePath'
import { terrainHeight } from '../../utils/terrain'
import type { Materials } from '../materials'
import { modelUrl } from '../models/modelAssets'
import { ModelBoundary } from '../models/OptionalModel'

const NatureTrees = lazy(() => import('./NatureTrees'))
const GltfLamps = lazy(() => import('./GltfLamps'))

type Props = {
  quality: QualityProfile
  materials: Materials
}

const placeLamps = (count: number) => {
  const curve = getJourneyCurve()
  const point = new Vector3()
  const tangent = new Vector3()
  const side = new Vector3()
  const lamps: [number, number, number][] = []
  for (let index = 0; index < count; index += 1) {
    const u = 0.06 + (0.86 * index) / Math.max(count - 1, 1)
    const clamped = Math.min(0.999, Math.max(0.001, u))
    curve.getPointAt(clamped, point)
    curve.getTangentAt(clamped, tangent)
    side.crossVectors(new Vector3(0, 1, 0), tangent)
    if (side.lengthSq() < 1e-8) continue
    side.normalize()
    const sign = index % 2 === 0 ? -1 : 1
    const x = point.x + side.x * sign * 1.55
    const z = point.z + side.z * sign * 1.55
    lamps.push([x, terrainHeight(x, z), z])
  }
  return lamps
}

const crownLift = [1.15, 1.45, 1.02]
const crownScale: readonly (readonly [number, number, number])[] = [
  [1, 0.82, 1],
  [0.55, 1.45, 0.55],
  [1.35, 0.42, 1.35],
]
const accentLift = [1.35, 2.05, 1.28]
const accentScale: readonly (readonly [number, number, number])[] = [
  [0.62, 0.55, 0.62],
  [0.32, 0.7, 0.32],
  [0.72, 0.32, 0.72],
]

const ProceduralTrees = ({ trees, materials }: { trees: ScatterItem[]; materials: Materials }) => {
  const groups = useMemo(() => [0, 1, 2].map((variant) => trees.filter((tree) => tree.variant === variant)), [trees])
  const trunkGeo = useMemo(() => new CylinderGeometry(0.06, 0.1, 0.85, 6), [])
  const roundGeo = useMemo(() => new SphereGeometry(0.42, 10, 8), [])
  const coneGeo = useMemo(() => new ConeGeometry(0.48, 0.9, 7), [])
  const trunks = useRef<Array<InstancedMesh | null>>([])
  const crowns = useRef<Array<InstancedMesh | null>>([])
  const accents = useRef<Array<InstancedMesh | null>>([])

  useLayoutEffect(() => {
    const dummy = new Object3D()
    groups.forEach((group, variant) => {
      const trunk = trunks.current[variant]
      const crown = crowns.current[variant]
      const accent = accents.current[variant]
      group.forEach((tree, index) => {
        dummy.position.set(tree.position[0], tree.position[1] + 0.42 * tree.scale, tree.position[2])
        dummy.rotation.set(0, tree.rotation, 0)
        dummy.scale.set(tree.scale, tree.scale * (variant === 1 ? 1.25 : 1), tree.scale)
        dummy.updateMatrix()
        trunk?.setMatrixAt(index, dummy.matrix)

        const [cx, cy, cz] = crownScale[variant]
        dummy.position.set(tree.position[0], tree.position[1] + crownLift[variant] * tree.scale, tree.position[2])
        dummy.scale.set(tree.scale * cx, tree.scale * cy, tree.scale * cz)
        dummy.updateMatrix()
        crown?.setMatrixAt(index, dummy.matrix)

        const [ax, ay, az] = accentScale[variant]
        const shift = variant === 0 ? 0.16 * tree.scale : 0
        dummy.position.set(tree.position[0] + shift, tree.position[1] + accentLift[variant] * tree.scale, tree.position[2])
        dummy.scale.set(tree.scale * ax, tree.scale * ay, tree.scale * az)
        dummy.updateMatrix()
        accent?.setMatrixAt(index, dummy.matrix)
      })
      if (trunk) trunk.instanceMatrix.needsUpdate = true
      if (crown) crown.instanceMatrix.needsUpdate = true
      if (accent) accent.instanceMatrix.needsUpdate = true
    })
  }, [groups])

  useLayoutEffect(
    () => () => {
      trunkGeo.dispose()
      roundGeo.dispose()
      coneGeo.dispose()
    },
    [trunkGeo, roundGeo, coneGeo],
  )

  const crownMaterial = [materials.leaf, materials.leafMid, materials.leafDark]
  const accentMaterial = [materials.leafMid, materials.leaf, materials.leafMid]

  return (
    <group>
      {groups.map((group, variant) =>
        group.length === 0 ? null : (
          <group key={variant}>
            <instancedMesh
              ref={(node) => {
                trunks.current[variant] = node
              }}
              args={[trunkGeo, materials.trunk, group.length]}
              castShadow
            />
            <instancedMesh
              ref={(node) => {
                crowns.current[variant] = node
              }}
              args={[variant === 0 ? roundGeo : coneGeo, crownMaterial[variant], group.length]}
              castShadow
            />
            <instancedMesh
              ref={(node) => {
                accents.current[variant] = node
              }}
              args={[variant === 0 ? roundGeo : coneGeo, accentMaterial[variant], group.length]}
            />
          </group>
        ),
      )}
    </group>
  )
}

const ProceduralLamps = ({ lamps, materials }: { lamps: [number, number, number][]; materials: Materials }) => {
  const poleGeo = useMemo(() => new CylinderGeometry(0.025, 0.035, 1.15, 6), [])
  const headGeo = useMemo(() => new SphereGeometry(0.075, 10, 8), [])
  const poleMesh = useRef<InstancedMesh>(null)
  const headMesh = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    if (!poleMesh.current || !headMesh.current) return
    const dummy = new Object3D()
    lamps.forEach((lamp, index) => {
      dummy.position.set(lamp[0], lamp[1] + 0.58, lamp[2])
      dummy.updateMatrix()
      poleMesh.current?.setMatrixAt(index, dummy.matrix)
      dummy.position.set(lamp[0], lamp[1] + 1.2, lamp[2])
      dummy.updateMatrix()
      headMesh.current?.setMatrixAt(index, dummy.matrix)
    })
    poleMesh.current.instanceMatrix.needsUpdate = true
    headMesh.current.instanceMatrix.needsUpdate = true
  }, [lamps])

  useLayoutEffect(
    () => () => {
      poleGeo.dispose()
      headGeo.dispose()
    },
    [poleGeo, headGeo],
  )

  return (
    <group>
      <instancedMesh ref={poleMesh} args={[poleGeo, materials.metal, lamps.length]} />
      <instancedMesh ref={headMesh} args={[headGeo, materials.lamp, lamps.length]} />
    </group>
  )
}

export const Vegetation = ({ quality, materials }: Props) => {
  const trees = useMemo(() => scatterTrees(quality.trees), [quality.trees])
  const rocks = useMemo(() => scatterRocks(quality.rocks), [quality.rocks])
  const lamps = useMemo(() => placeLamps(quality.lamps), [quality.lamps])
  const rockGeo = useMemo(() => new DodecahedronGeometry(0.42, 0), [])
  const rockMesh = useRef<InstancedMesh>(null)
  const natureUrl = modelUrl('nature')
  const lampUrl = modelUrl('lamp')

  useLayoutEffect(() => {
    const dummy = new Object3D()
    if (rockMesh.current) {
      rocks.forEach((rock, index) => {
        dummy.position.set(rock.position[0], rock.position[1], rock.position[2])
        dummy.rotation.set(0.15, rock.rotation, 0.2)
        dummy.scale.set(rock.scale, rock.scale * 0.55, rock.scale * 0.8)
        dummy.updateMatrix()
        rockMesh.current?.setMatrixAt(index, dummy.matrix)
      })
      rockMesh.current.instanceMatrix.needsUpdate = true
    }
  }, [rocks])

  useLayoutEffect(() => () => rockGeo.dispose(), [rockGeo])

  const fallbackTrees = <ProceduralTrees trees={trees} materials={materials} />
  const fallbackLamps = <ProceduralLamps lamps={lamps} materials={materials} />

  return (
    <group>
      {natureUrl ? (
        <ModelBoundary fallback={fallbackTrees}>
          <Suspense fallback={fallbackTrees}>
            <NatureTrees url={natureUrl} trees={trees} />
          </Suspense>
        </ModelBoundary>
      ) : (
        fallbackTrees
      )}
      {rocks.length > 0 ? <instancedMesh ref={rockMesh} args={[rockGeo, materials.earth, rocks.length]} /> : null}
      {lamps.length === 0 ? null : lampUrl ? (
        <ModelBoundary fallback={fallbackLamps}>
          <Suspense fallback={fallbackLamps}>
            <GltfLamps url={lampUrl} lamps={lamps} />
          </Suspense>
        </ModelBoundary>
      ) : (
        fallbackLamps
      )}
    </group>
  )
}

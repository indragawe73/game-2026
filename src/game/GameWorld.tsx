import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { DoubleSide, Group, InstancedMesh, Mesh, Object3D } from 'three'
import { checkpoints } from './checkpoints'
import { makeGlyph, makeSignPlate } from './labels'
import { ui } from './runtime'
import { CareerProp } from './CareerProp'
import { LandmarkGate } from './LandmarkGate'
import { BlueBirdTaxi, CarnivalBooth, ContactMysteryBox, ConvenienceStore, ExhibitionStall, FruitStore, KlemaBuilding, OrbitSevenEleven, RetailBuilding, RetailCircuit, RetailCrates, SummerCottage, retailBuildingSeed } from './RetailCrates'
import { CoastBoats, CoastOcean, CoastPlants, CoastRocks, CoastTerrain } from './Seacoast'
import { VanModel } from './VanModel'
import { extendLoader, GLTFLoader } from '../scene/models/gltfLoader'
import { checkpointSignZ, groundHeight, terrainSurfaceHeight, trees, viewQuality } from './world'

const dummy = new Object3D()

const Trees = ({ low }: { low: boolean }) => {
  const gltf = useLoader(GLTFLoader, '/models/tree-10.gltf', extendLoader)
  const mesh = useRef<InstancedMesh>(null)
  const list = low ? trees.slice(0, 42) : trees
  const source = useMemo(() => {
    const found: Mesh[] = []
    gltf.scene.updateMatrixWorld(true)
    gltf.scene.traverse((node) => {
      if (node instanceof Mesh) found.push(node)
    })
    return found[0] ?? null
  }, [gltf.scene])

  useLayoutEffect(() => {
    if (!mesh.current || !source) return
    list.forEach((tree, index) => {
      dummy.position.set(tree.x, terrainSurfaceHeight(tree.x, tree.z) - 0.02, tree.z)
      dummy.rotation.set(0, tree.tone * Math.PI * 2, 0)
      dummy.scale.setScalar(0.56 * tree.s)
      dummy.updateMatrix()
      mesh.current?.setMatrixAt(index, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [list, source])

  if (!source) return null
  return <instancedMesh ref={mesh} args={[source.geometry, source.material, list.length]} castShadow receiveShadow />
}

const Signs = () => {
  const plates = useMemo(
    () =>
      checkpoints.map((item) => ({
        id: item.id,
        map: makeSignPlate(item.title, item.kicker, item.color),
      })),
    [],
  )
  const pads = useRef<Array<Mesh | null>>([])

  useFrame((_, delta) => {
    const blend = 1 - Math.exp(-delta * 6.5)
    checkpoints.forEach((item, index) => {
      const pad = pads.current[index]
      if (!pad) return
      const active = ui.activeId === item.id
      const padScale = active ? 1.06 : 1
      pad.scale.x += (padScale - pad.scale.x) * blend
      pad.scale.y = pad.scale.x
      pad.scale.z = pad.scale.x
    })
  })

  return (
    <group>
      {checkpoints.map((item, index) => {
        const y = groundHeight(item.x, item.z)
        const plate = plates[index]
        const signZ = checkpointSignZ(item.id, item.kind)
        return (
          <group key={item.id} position={[item.x, y, item.z]}>
            <mesh
              ref={(node) => {
                pads.current[index] = node
              }}
              position={[0, 0.08, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              receiveShadow
              visible={item.id !== 'ats'}
            >
              <circleGeometry args={[3.3, 24]} />
              <meshStandardMaterial color={item.color} roughness={0.8} />
            </mesh>
            <mesh position={[-0.95, 1.05, signZ]} castShadow>
              <boxGeometry args={[0.14, 2.1, 0.14]} />
              <meshStandardMaterial color="#e8e4dc" roughness={0.78} />
            </mesh>
            <mesh position={[0.95, 1.05, signZ]} castShadow>
              <boxGeometry args={[0.14, 2.1, 0.14]} />
              <meshStandardMaterial color="#e8e4dc" roughness={0.78} />
            </mesh>
            <mesh position={[0, 2.05, signZ]} castShadow>
              <boxGeometry args={[2.72, 1.18, 0.12]} />
              <meshStandardMaterial color="#f0ece4" roughness={0.62} />
            </mesh>
            <mesh position={[0, 2.05, signZ + 0.07]} castShadow>
              <boxGeometry args={[2.48, 0.96, 0.06]} />
              <meshStandardMaterial color="#2f7eaa" roughness={0.55} />
            </mesh>
            {plate ? (
              <mesh position={[0, 2.05, signZ + 0.12]}>
                <planeGeometry args={[2.32, 0.84]} />
                <meshBasicMaterial map={plate.map} toneMapped={false} />
              </mesh>
            ) : null}
            {item.id === 'klikeat' ? (
              <group position={[0, terrainSurfaceHeight(item.x, item.z) - y, 0]}>
                <LandmarkGate x={item.x} z={item.z} radius={56}>
                  <CareerProp id="klikeat">
                    <SummerCottage />
                  </CareerProp>
                </LandmarkGate>
              </group>
            ) : item.id === 'homecredit' ? (
              <group position={[0, terrainSurfaceHeight(item.x, item.z) - y - 0.12, 0]}>
                <LandmarkGate x={item.x} z={item.z} radius={56}>
                  <CareerProp id="homecredit">
                    <CarnivalBooth />
                  </CareerProp>
                </LandmarkGate>
              </group>
            ) : item.id === 'docart' ? (
              <group position={[0, terrainSurfaceHeight(item.x, item.z) - y - 0.04, 0]}>
                <LandmarkGate x={item.x} z={item.z}>
                  <CareerProp id="docart">
                    <FruitStore />
                  </CareerProp>
                </LandmarkGate>
              </group>
            ) : item.id === 'blanja' ? (
              <group position={[0, terrainSurfaceHeight(item.x, item.z) - y - 0.04, 0]}>
                <LandmarkGate x={item.x} z={item.z}>
                  <CareerProp id="blanja">
                    <ConvenienceStore />
                  </CareerProp>
                </LandmarkGate>
              </group>
            ) : item.id === 'bluebird' ? (
              <group position={[0, terrainSurfaceHeight(item.x, item.z) - y - 0.03, 0]}>
                <LandmarkGate x={item.x} z={item.z}>
                  <CareerProp id="bluebird">
                    <BlueBirdTaxi />
                  </CareerProp>
                </LandmarkGate>
              </group>
            ) : item.id === 'ats' ? (
              <group position={[0, terrainSurfaceHeight(item.x, item.z) - y, 0]}>
                <LandmarkGate x={item.x} z={item.z}>
                  <CareerProp id="ats">
                    <ExhibitionStall />
                  </CareerProp>
                </LandmarkGate>
              </group>
            ) : item.id === 'klema' ? (
              <group position={[0, terrainSurfaceHeight(item.x, item.z) - y - 0.04, 0]}>
                <LandmarkGate x={item.x} z={item.z} radius={52}>
                  <CareerProp id="klema">
                    <KlemaBuilding />
                  </CareerProp>
                </LandmarkGate>
              </group>
            ) : item.id === 'orbit-3' ? (
              <group position={[0, terrainSurfaceHeight(item.x, item.z) - y - 0.04, 0]}>
                <LandmarkGate x={item.x} z={item.z}>
                  <CareerProp id="orbit-3">
                    <OrbitSevenEleven />
                  </CareerProp>
                </LandmarkGate>
              </group>
            ) : item.id === 'contact' ? (
              <group position={[0, terrainSurfaceHeight(item.x, item.z) - y - 0.02, 0]}>
                <LandmarkGate x={item.x} z={item.z}>
                  <CareerProp id="contact">
                    <ContactMysteryBox />
                  </CareerProp>
                </LandmarkGate>
              </group>
            ) : item.kind === 'career' || item.kind === 'project' ? (
              <group position={[0, 0, 0]}>
                <RetailBuilding seed={retailBuildingSeed(item.id)} />
              </group>
            ) : null}
          </group>
        )
      })}
    </group>
  )
}

const Markers = () => {
  const group = useRef<Group>(null)
  useFrame(({ clock }, delta) => {
    const blend = 1 - Math.exp(-delta * 6)
    group.current?.children.forEach((child, index) => {
      const item = checkpoints[index]
      if (!item) return
      const active = ui.activeId === item.id
      const visited = ui.visited.includes(item.id)
      const markerBase =
        item.id === 'bluebird'
          ? 5.8
          : item.id === 'contact'
            ? 4.4
            : item.id === 'homecredit' ||
                item.id === 'klikeat' ||
                item.id === 'docart' ||
                item.id === 'blanja' ||
                item.id === 'ats' ||
                item.id === 'klema' ||
                item.id === 'orbit-3'
              ? 6.8
              : item.kind === 'career' || item.kind === 'project'
                ? 5.2
                : 4.15
      child.position.y = groundHeight(item.x, item.z) + markerBase + Math.sin(clock.elapsedTime * 1.35 + index) * 0.08
      child.rotation.y = clock.elapsedTime * 0.55 + index
      const target = active ? 1.22 : visited ? 0.94 : 1
      child.scale.x += (target - child.scale.x) * blend
      child.scale.y = child.scale.x
      child.scale.z = child.scale.x
    })
  })
  return (
    <group ref={group}>
      {checkpoints.map((item) => (
        <mesh key={item.id} position={[item.x, 4, item.z]} castShadow>
          <octahedronGeometry args={[0.42, 0]} />
          <meshStandardMaterial color="#f4e6c8" emissive={item.color} emissiveIntensity={0.42} />
        </mesh>
      ))}
    </group>
  )
}

const BEACH_BOARD = ['#f2d7a4', '#5ec4c8', '#f28b6a', '#f6e27a', '#7eb8e8'] as const

const BeachLetter = ({ index, glyph }: { index: number; glyph: ReturnType<typeof makeGlyph> }) => (
  <group position={[(index - 2) * 1.5, 0, 0]} rotation={[0, index % 2 === 0 ? 0.06 : -0.06, 0]}>
    <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.15, 1.1, 0.42]} />
      <meshStandardMaterial color={BEACH_BOARD[index] ?? '#f2d7a4'} roughness={0.82} />
    </mesh>
    <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.28, 0.16, 0.55]} />
      <meshStandardMaterial color="#c9a56d" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.55, 0.22]}>
      <planeGeometry args={[0.88, 0.95]} />
      <meshBasicMaterial map={glyph} transparent depthWrite={false} />
    </mesh>
    <mesh position={[0, 0.55, -0.22]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[0.88, 0.95]} />
      <meshBasicMaterial map={glyph} transparent depthWrite={false} />
    </mesh>
  </group>
)

const BeachUmbrella = ({ x, z, yaw }: { x: number; z: number; yaw: number }) => (
  <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
    <mesh position={[0, 1.15, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.06, 2.3, 8]} />
      <meshStandardMaterial color="#d9c3a0" roughness={0.75} />
    </mesh>
    <mesh position={[0, 2.2, 0]} rotation={[0.12, 0, 0]} castShadow>
      <coneGeometry args={[1.55, 0.55, 10, 1, true]} />
      <meshStandardMaterial color="#ef6b5b" roughness={0.55} side={DoubleSide} />
    </mesh>
    <mesh position={[0, 2.18, 0]} rotation={[0.12, Math.PI / 5, 0]}>
      <coneGeometry args={[1.52, 0.52, 10, 1, true]} />
      <meshStandardMaterial color="#f7f1df" roughness={0.6} side={DoubleSide} />
    </mesh>
  </group>
)

const Surfboard = ({ x, z, yaw, color }: { x: number; z: number; yaw: number; color: string }) => (
  <group position={[x, 0.08, z]} rotation={[0, yaw, 0.55]}>
    <mesh castShadow>
      <capsuleGeometry args={[0.18, 1.55, 4, 8]} />
      <meshStandardMaterial color={color} roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.02, 0]}>
      <boxGeometry args={[0.04, 0.02, 1.2]} />
      <meshStandardMaterial color="#ffffff" roughness={0.5} />
    </mesh>
  </group>
)

const BeachChair = ({ x, z, yaw }: { x: number; z: number; yaw: number }) => (
  <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
    <mesh position={[0, 0.28, 0.05]} rotation={[-0.55, 0, 0]} castShadow>
      <boxGeometry args={[0.85, 0.06, 0.7]} />
      <meshStandardMaterial color="#3aa7b5" roughness={0.65} />
    </mesh>
    <mesh position={[0, 0.55, -0.28]} rotation={[0.35, 0, 0]} castShadow>
      <boxGeometry args={[0.85, 0.06, 0.55]} />
      <meshStandardMaterial color="#3aa7b5" roughness={0.65} />
    </mesh>
    <mesh position={[-0.38, 0.28, 0]} castShadow>
      <cylinderGeometry args={[0.035, 0.035, 0.7, 6]} />
      <meshStandardMaterial color="#d7c09a" />
    </mesh>
    <mesh position={[0.38, 0.28, 0]} castShadow>
      <cylinderGeometry args={[0.035, 0.035, 0.7, 6]} />
      <meshStandardMaterial color="#d7c09a" />
    </mesh>
  </group>
)

const Landing = () => {
  const letters = ['I', 'N', 'D', 'R', 'A']
  const glyphs = useMemo(() => letters.map((letter) => makeGlyph(letter)), [])
  return (
    <group position={[0, groundHeight(0, 6), 6]}>
      <mesh position={[0, 0.04, 0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[7.4, 40]} />
        <meshStandardMaterial color="#e8d2a0" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.06, 0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[5.2, 7.2, 40]} />
        <meshStandardMaterial color="#f0e0b8" roughness={0.98} />
      </mesh>

      {letters.map((letter, index) => (
        <BeachLetter key={letter} index={index} glyph={glyphs[index]!} />
      ))}

      {/* Boardwalk deck behind the letters */}
      {[-2.4, -0.8, 0.8, 2.4].map((x) => (
        <mesh key={`plank-${x}`} position={[x, 0.1, 2.35]} castShadow receiveShadow>
          <boxGeometry args={[1.45, 0.14, 2.4]} />
          <meshStandardMaterial color="#c7a572" roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[0, 0.18, 3.45]} castShadow receiveShadow>
        <boxGeometry args={[7.4, 0.12, 0.35]} />
        <meshStandardMaterial color="#a88655" roughness={0.85} />
      </mesh>

      <BeachUmbrella x={-4.8} z={1.5} yaw={0.4} />
      <BeachUmbrella x={4.6} z={2.1} yaw={-0.55} />
      <BeachChair x={-4.3} z={2.5} yaw={0.55} />
      <BeachChair x={4.1} z={3.0} yaw={-0.35} />
      <Surfboard x={-5.6} z={0.2} yaw={0.2} color="#2f8fbf" />
      <Surfboard x={5.5} z={0.6} yaw={-0.45} color="#ef7a4a" />

      <mesh position={[3.2, 0.28, 1.1]} castShadow>
        <sphereGeometry args={[0.28, 12, 10]} />
        <meshStandardMaterial color="#f2c94c" roughness={0.45} />
      </mesh>
      <mesh position={[-2.8, 0.12, 3.8]} castShadow>
        <sphereGeometry args={[0.16, 8, 6]} />
        <meshStandardMaterial color="#f4eee2" roughness={0.7} />
      </mesh>
      <mesh position={[2.1, 0.1, 3.6]} castShadow>
        <sphereGeometry args={[0.12, 8, 6]} />
        <meshStandardMaterial color="#e8dcc8" roughness={0.75} />
      </mesh>

      {/* Palm-like accents */}
      {[
        [-6.2, -0.8],
        [6.3, -0.4],
        [-5.4, 3.6],
      ].map(([x, z]) => (
        <group key={`palm-${x}-${z}`} position={[x!, 0, z!]}>
          <mesh position={[0, 1.1, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.12, 2.2, 7]} />
            <meshStandardMaterial color="#8a6a3d" roughness={0.9} />
          </mesh>
          {[0, 1.2, 2.4, 3.6].map((angle) => (
            <mesh key={angle} position={[Math.sin(angle) * 0.35, 2.15, Math.cos(angle) * 0.35]} rotation={[0.85, angle, 0]} castShadow>
              <boxGeometry args={[0.18, 0.05, 1.1]} />
              <meshStandardMaterial color="#3f9a5f" roughness={0.8} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

const Clouds = () => (
  <group>
    {[
      [-28, 16, -18],
      [22, 18, 12],
      [-10, 17, 34],
      [34, 19, -28],
    ].map((spot) => (
      <group key={spot.join('-')} position={spot as [number, number, number]}>
        <mesh>
          <sphereGeometry args={[2.4, 10, 8]} />
          <meshStandardMaterial color="#ffffff" roughness={1} />
        </mesh>
        <mesh position={[2.1, -0.2, 0.3]}>
          <sphereGeometry args={[1.7, 10, 8]} />
          <meshStandardMaterial color="#f7fbff" roughness={1} />
        </mesh>
      </group>
    ))}
  </group>
)

export const GameWorld = ({ low }: { low: boolean }) => {
  viewQuality.low = low
  return (
    <group>
      <CoastOcean />
      <CoastTerrain />
      <Trees low={low} />
      <CoastPlants low={low} />
      <CoastRocks low={low} />
      <CoastBoats />
      <Signs />
      <Markers />
      <Landing />
      <RetailCrates />
      <RetailCircuit />
      <Clouds />
      <VanModel />
    </group>
  )
}

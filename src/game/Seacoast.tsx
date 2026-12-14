import { useLayoutEffect, useMemo, useRef } from 'react'
import { useLoader } from '@react-three/fiber'
import {
  Box3,
  BufferAttribute,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  Vector3,
} from 'three'
import { extendLoader, GLTFLoader } from '../scene/models/gltfLoader'
import { groundHeight, groundTint, islandMetric, rocks, terrainSurfaceHeight, TERRAIN_DEPTH, TERRAIN_SEG_X, TERRAIN_SEG_Z, TERRAIN_WIDTH, trees } from './world'

const dummy = new Object3D()

const useCoast = () => useLoader(GLTFLoader, '/models/seacoast.glb', extendLoader)

const meshByName = (scene: Object3D, name: string) => {
  const found = scene.getObjectByName(name)
  if (found instanceof Mesh) return found
  let match: Mesh | null = null
  scene.traverse((node) => {
    if (match || !(node instanceof Mesh)) return
    const original = typeof node.userData.name === 'string' ? node.userData.name.replace(/[\s[\].:/]/g, '') : ''
    if (node.name === name || node.parent?.name === name || original === name || node.userData.name === name) match = node
  })
  return match
}

const meshesByMaterial = (scene: Object3D, names: string[]) => {
  const found: Mesh[] = []
  scene.traverse((node) => {
    if (!(node instanceof Mesh)) return
    const materials = Array.isArray(node.material) ? node.material : [node.material]
    if (materials.some((material) => names.includes(material.name))) found.push(node)
  })
  return found
}

const bakedGeometry = (source: Mesh) => {
  source.updateMatrixWorld(true)
  const geometry = source.geometry.clone()
  geometry.applyMatrix4(source.matrixWorld)
  geometry.computeBoundingBox()
  const box = geometry.boundingBox
  if (!box) return geometry
  const center = box.getCenter(new Vector3())
  geometry.translate(-center.x, -box.min.y, -center.z)
  geometry.computeBoundingBox()
  return geometry
}

export const CoastTerrain = () => {
  const gltf = useCoast()
  const material = useMemo(() => {
    const sand = meshByName(gltf.scene, 'Plane006') ?? meshByName(gltf.scene, 'Plane.006')
    const source = sand?.material
    const next = source instanceof MeshStandardMaterial ? source.clone() : new MeshStandardMaterial({ color: '#e2c39a' })
    const tile = (texture: MeshStandardMaterial['map']) => {
      if (!texture) return null
      const copy = texture.clone()
      copy.wrapS = RepeatWrapping
      copy.wrapT = RepeatWrapping
      copy.repeat.set(16, 14)
      copy.anisotropy = 4
      copy.needsUpdate = true
      return copy
    }
    next.map = tile(next.map)
    next.normalMap = tile(next.normalMap)
    next.roughnessMap = tile(next.roughnessMap)
    next.vertexColors = true
    next.transparent = false
    next.depthWrite = true
    next.roughness = 0.94
    next.metalness = 0.02
    next.needsUpdate = true
    return next
  }, [gltf.scene])

  const geometry = useMemo(() => {
    const next = new PlaneGeometry(TERRAIN_WIDTH, TERRAIN_DEPTH, TERRAIN_SEG_X, TERRAIN_SEG_Z)
    next.rotateX(-Math.PI / 2)
    const position = next.attributes.position
    const colors = new Float32Array(position.count * 3)
    const color = new Color()
    for (let i = 0; i < position.count; i += 1) {
      const x = position.getX(i)
      const z = position.getZ(i)
      position.setY(i, groundHeight(x, z))
      const tint = groundTint(x, z)
      const shore = islandMetric(x, z)
      if (shore > 0.78) {
        color.setRGB(1.05, 0.98, 0.86)
      } else {
        color.setRGB(tint[0] * 1.35, tint[1] * 1.2, tint[2] * 1.15)
      }
      colors[i * 3] = color.r
      colors[i * 3 + 1] = color.g
      colors[i * 3 + 2] = color.b
    }
    next.setAttribute('color', new BufferAttribute(colors, 3))
    next.computeVertexNormals()
    return next
  }, [])

  return <mesh geometry={geometry} material={material} receiveShadow />
}

export const CoastOcean = () => {
  const gltf = useCoast()
  const water = useMemo(() => {
    const source = meshByName(gltf.scene, 'water_shader')
    if (!source) return null
    const mesh = new Mesh(
      source.geometry.clone(),
      new MeshStandardMaterial({
        color: '#3f97c4',
        roughness: 0.22,
        metalness: 0.08,
        transparent: true,
        opacity: 0.9,
        side: DoubleSide,
      }),
    )
    mesh.geometry.computeBoundingBox()
    const box = mesh.geometry.boundingBox
    if (!box) return mesh
    const size = box.getSize(new Vector3())
    const center = box.getCenter(new Vector3())
    mesh.scale.set(340 / Math.max(size.x, 0.001), 0.8 / Math.max(size.y, 0.001), 340 / Math.max(size.z, 0.001))
    mesh.position.set(-center.x * mesh.scale.x, -0.52 - box.max.y * mesh.scale.y, -center.z * mesh.scale.z)
    mesh.receiveShadow = true
    return mesh
  }, [gltf.scene])

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.78, 0]} receiveShadow>
        <circleGeometry args={[190, 48]} />
        <meshStandardMaterial color="#2f86b3" roughness={0.4} />
      </mesh>
      {water ? <primitive object={water} /> : null}
    </group>
  )
}

export const CoastRocks = ({ low }: { low: boolean }) => {
  const gltf = useCoast()
  const mesh = useRef<InstancedMesh>(null)
  const source = useMemo(() => {
    const rock = meshByName(gltf.scene, 'nature_rock_S1003') ?? meshByName(gltf.scene, 'nature_rock_S1.003')
    if (!rock) return null
    const geometry = bakedGeometry(rock)
    const size = geometry.boundingBox?.getSize(new Vector3()) ?? new Vector3(4, 1, 3)
    return { geometry, material: rock.material, span: Math.max(size.x, size.z, 0.001) }
  }, [gltf.scene])

  const items = useMemo(() => {
    const count = low ? 12 : 26
    const shore = Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2 + 0.2
      return {
        x: Math.sin(angle) * 73.5,
        z: Math.cos(angle) * 67.5,
        s: 1.15 + (index % 4) * 0.28,
        tone: (index % 7) / 7,
      }
    })
    return low ? [...rocks.slice(0, 12), ...shore] : [...rocks, ...shore]
  }, [low])

  useLayoutEffect(() => {
    if (!mesh.current || !source) return
    items.forEach((rock, index) => {
      const scale = (1.55 * rock.s) / source.span
      dummy.position.set(rock.x, terrainSurfaceHeight(rock.x, rock.z) - 0.04, rock.z)
      dummy.rotation.set(0, rock.tone * Math.PI * 2, 0)
      dummy.scale.set(scale, scale * 0.92, scale)
      dummy.updateMatrix()
      mesh.current?.setMatrixAt(index, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [items, source])

  if (!source) return null
  return <instancedMesh ref={mesh} args={[source.geometry, source.material, items.length]} receiveShadow />
}

export const CoastPlants = ({ low }: { low: boolean }) => {
  const gltf = useCoast()
  const mesh = useRef<InstancedMesh>(null)
  const source = useMemo(() => {
    const plant = meshByName(gltf.scene, 'plant')
    if (!plant) return null
    const geometry = bakedGeometry(plant)
    const size = geometry.boundingBox?.getSize(new Vector3()) ?? new Vector3(0.24, 0.13, 0.25)
    return { geometry, material: plant.material, height: Math.max(size.x, size.y, size.z, 0.001) }
  }, [gltf.scene])

  const items = useMemo(() => {
    const inland = (low ? trees.slice(0, 28) : trees.slice(0, 64)).map((tree) => ({
      x: tree.x + 1.4,
      z: tree.z + 0.8,
      s: 0.85 + tree.tone * 0.45,
      tone: tree.tone,
    }))
    const shore = Array.from({ length: low ? 16 : 28 }, (_, index) => {
      const angle = (index / (low ? 16 : 28)) * Math.PI * 2
      return {
        x: Math.sin(angle) * 68,
        z: Math.cos(angle) * 62,
        s: 0.9 + (index % 3) * 0.18,
        tone: (index % 5) / 5,
      }
    })
    return [...inland, ...shore]
  }, [low])

  useLayoutEffect(() => {
    if (!mesh.current || !source) return
    items.forEach((plant, index) => {
      const scale = (1.35 * plant.s) / source.height
      dummy.position.set(plant.x, terrainSurfaceHeight(plant.x, plant.z) - 0.02, plant.z)
      dummy.rotation.set(0, plant.tone * Math.PI * 2, 0)
      dummy.scale.setScalar(scale)
      dummy.updateMatrix()
      mesh.current?.setMatrixAt(index, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [items, source])

  if (!source) return null
  return <instancedMesh ref={mesh} args={[source.geometry, source.material, items.length]} receiveShadow />
}

export const CoastBoats = () => {
  const gltf = useCoast()
  const boats = useMemo(() => {
    const parts = meshesByMaterial(gltf.scene, ['boat', 'Material.003'])
    if (parts.length === 0) return []
    const template = new Group()
    for (const part of parts) {
      part.updateMatrixWorld(true)
      const mesh = new Mesh(part.geometry.clone(), part.material)
      mesh.geometry.applyMatrix4(part.matrixWorld)
      mesh.castShadow = true
      template.add(mesh)
    }
    template.updateMatrixWorld(true)
    const box = new Box3().setFromObject(template)
    const size = box.getSize(new Vector3())
    const center = box.getCenter(new Vector3())
    template.children.forEach((child) => {
      child.position.x -= center.x
      child.position.z -= center.z
      child.position.y -= box.min.y
    })
    const scale = 6.4 / Math.max(size.x, size.z, 0.001)
    const spots = [
      { x: 88, z: 20, yaw: 0.85 },
      { x: -88, z: -18, yaw: 2.2 },
      { x: 20, z: -84, yaw: 1.15 },
      { x: -30, z: 84, yaw: 2.7 },
    ]
    return spots.map((spot) => {
      const group = template.clone(true)
      group.scale.setScalar(scale)
      group.position.set(spot.x, -0.62, spot.z)
      group.rotation.y = spot.yaw
      return group
    })
  }, [gltf.scene])

  return (
    <group>
      {boats.map((boat, index) => (
        <primitive key={index} object={boat} />
      ))}
    </group>
  )
}

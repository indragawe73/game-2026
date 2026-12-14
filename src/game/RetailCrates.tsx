import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import {
  Box3,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
  type Material,
  type Object3D,
} from 'three'
import { extendLoader, GLTFLoader } from '../scene/models/gltfLoader'
import { prepareModel } from '../scene/models/prepareModel'
import { checkpoints } from './checkpoints'
import { crates } from './runtime'
import { groundHeight } from './world'

const TEXTURES = [
  '/models/retail-tex/food.webp',
  '/models/retail-tex/cereal.webp',
  '/models/retail-tex/soap.webp',
  '/models/retail-tex/juice.webp',
  '/models/retail-tex/pasta.webp',
  '/models/retail-tex/chocolate.webp',
  '/models/retail-tex/chocolates.webp',
  '/models/retail-tex/icecream.webp',
  '/models/retail-tex/boxes.webp',
  '/models/retail-tex/detergent.webp',
] as const

const TEXTURE_BY_MODEL: Record<string, (typeof TEXTURES)[number]> = {
  Food_box: '/models/retail-tex/food.webp',
  Food_box001: '/models/retail-tex/food.webp',
  Food_box002: '/models/retail-tex/food.webp',
  Cereal007: '/models/retail-tex/cereal.webp',
  Cereal001: '/models/retail-tex/cereal.webp',
  Soap: '/models/retail-tex/soap.webp',
  Juice_pack017: '/models/retail-tex/juice.webp',
  Pasta: '/models/retail-tex/pasta.webp',
  Chocolate_Bar_1: '/models/retail-tex/chocolate.webp',
  Chocolate_bar_2: '/models/retail-tex/chocolates.webp',
  Ice_Cream_Pack004: '/models/retail-tex/icecream.webp',
  Cube: '/models/retail-tex/boxes.webp',
  Cube029: '/models/retail-tex/detergent.webp',
}

const CRATE_MODELS = [
  'Food_box',
  'Cereal007',
  'Soap',
  'Juice_pack017',
  'Pasta',
  'Cube',
  'Cube029',
  'Ice_Cream_Pack004',
  'Chocolate_Bar_1',
  'Food_box002',
] as const

const STACK_MODELS = ['Cube', 'Cube029', 'Food_box', 'Pasta', 'Cereal007', 'Ice_Cream_Pack004'] as const

const useRetailAssets = () => {
  const gltf = useLoader(GLTFLoader, '/models/retail-boxes.glb', extendLoader)
  const loaded = useLoader(TextureLoader, [...TEXTURES])
  const textures = useMemo(() => {
    const map = new Map<string, Texture>()
    TEXTURES.forEach((url, index) => {
      const texture = loaded[index]
      if (!texture) return
      texture.colorSpace = SRGBColorSpace
      texture.flipY = false
      texture.anisotropy = 4
      texture.needsUpdate = true
      map.set(url, texture)
    })
    return map
  }, [loaded])
  return { scene: gltf.scene, textures }
}

const paint = (root: Object3D, texture: Texture | undefined) => {
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return
    node.castShadow = true
    node.receiveShadow = true
    const apply = (material: MeshStandardMaterial) => {
      const next = material.clone()
      if (next.name === 'Material.067' || next.name === 'Material.044') return next
      next.map = texture ?? null
      next.color.set('#ffffff')
      next.roughness = 0.68
      next.metalness = 0.02
      return next
    }
    node.material = Array.isArray(node.material)
      ? node.material.map((material) => apply(material as MeshStandardMaterial))
      : apply(node.material as MeshStandardMaterial)
  })
}

const cloneModel = (scene: Object3D, textures: Map<string, Texture>, name: string) => {
  const source = scene.getObjectByName(name)
  const clone = (source ?? scene).clone(true)
  const url = TEXTURE_BY_MODEL[name]
  paint(clone, url ? textures.get(url) : undefined)
  return clone
}

const fitModel = (object: Object3D, target: number) => {
  object.scale.setScalar(1)
  object.updateMatrixWorld(true)
  const size = new Box3().setFromObject(object).getSize(new Vector3())
  const scale = target / Math.max(size.x, size.y, size.z, 0.001)
  object.scale.setScalar(scale)
  object.updateMatrixWorld(true)
  return new Box3().setFromObject(object).getSize(new Vector3())
}

export const RetailCrates = () => {
  const { scene, textures } = useRetailAssets()
  const group = useRef<Group>(null)
  const models = useMemo(
    () =>
      crates.map((_, index) => {
        const name = CRATE_MODELS[index % CRATE_MODELS.length] ?? 'Food_box'
        const clone = cloneModel(scene, textures, name)
        fitModel(clone, index % 2 === 0 ? 1.05 : 0.92)
        clone.rotation.y = index * 0.55
        return clone
      }),
    [scene, textures],
  )

  useFrame(() => {
    group.current?.children.forEach((child, index) => {
      const crate = crates[index]
      if (!crate) return
      child.position.set(crate.x, groundHeight(crate.x, crate.z), crate.z)
      child.rotation.y = index * 0.55 + crate.vx * 0.2
    })
  })

  return (
    <group ref={group}>
      {models.map((model, index) => (
        <primitive key={`${crates[index]?.homeX}-${crates[index]?.homeZ}`} object={model} />
      ))}
    </group>
  )
}

export const RetailBuilding = ({ seed }: { seed: number }) => {
  const { scene, textures } = useRetailAssets()
  const stack = useMemo(() => {
    const items: { model: Object3D; y: number }[] = []
    let y = 0
    for (let level = 0; level < 3; level += 1) {
      const name = STACK_MODELS[(seed + level) % STACK_MODELS.length] ?? 'Cube'
      const model = cloneModel(scene, textures, name)
      const size = fitModel(model, level === 0 ? 2.15 : 1.85 - level * 0.12)
      model.position.set((level - 1) * 0.08, y, (level % 2) * 0.06)
      model.rotation.y = seed * 0.4 + level * 0.35
      items.push({ model, y })
      y += size.y * 0.96
    }
    return items
  }, [scene, textures, seed])

  return (
    <group>
      {stack.map((item, index) => (
        <primitive key={`${seed}-${index}`} object={item.model} />
      ))}
    </group>
  )
}

export const RetailCircuit = () => {
  const { scene, textures } = useRetailAssets()
  const marks = useMemo(() => {
    const items: { x: number; z: number; yaw: number; model: Object3D }[] = []
    for (let i = 0; i < 36; i += 1) {
      const angle = (i / 36) * Math.PI * 2
      const name = CRATE_MODELS[i % CRATE_MODELS.length] ?? 'Cube'
      const model = cloneModel(scene, textures, name)
      fitModel(model, 0.62)
      const x = Math.sin(angle) * 58 * 1.08
      const z = Math.cos(angle) * 58 * 1.08
      model.position.set(x, groundHeight(x, z), z)
      model.rotation.y = angle
      items.push({ x, z, yaw: angle, model })
    }
    return items
  }, [scene, textures])

  return (
    <group>
      {marks.map((mark) => (
        <primitive key={`${mark.x}-${mark.z}`} object={mark.model} />
      ))}
    </group>
  )
}

export const retailBuildingSeed = (id: string) => {
  const index = checkpoints.findIndex((item) => item.id === id)
  return index < 0 ? 0 : index
}

/** Shared footprint for career props (Klik Eat → Orbit-3), Blue Bird excluded. */
export const CAREER_PROP_SPAN = 8.2
export const CAREER_PROP_RADIUS = 3.9

/** Footprint used by the Klik Eat cottage, kept in sync with its collider. */
export const COTTAGE_SPAN = CAREER_PROP_SPAN
export const COTTAGE_RADIUS = CAREER_PROP_RADIUS

export const SummerCottage = () => {
  const gltf = useLoader(GLTFLoader, '/models/summer-cottage.glb', extendLoader)
  const model = useMemo(() => {
    const root = gltf.scene.clone(true)
    // High-poly original — skip shadow maps to keep the drive loop smooth.
    prepareModel(root, false)
    root.updateMatrixWorld(true)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    root.scale.setScalar(COTTAGE_SPAN / Math.max(size.x, size.z, 0.001))
    root.updateMatrixWorld(true)
    const fitted = new Box3().setFromObject(root)
    const center = fitted.getCenter(new Vector3())
    root.position.x -= center.x
    root.position.z -= center.z
    root.position.y -= fitted.min.y
    // Entrance sits on local -X; face the opposite way from the previous turn.
    root.rotation.y = -Math.PI / 2
    return root
  }, [gltf.scene])
  return <primitive object={model} />
}

/** Footprint used by the Home Credit carnival, kept in sync with its collider. */
export const CARNIVAL_SPAN = CAREER_PROP_SPAN
export const CARNIVAL_RADIUS = CAREER_PROP_RADIUS

/** Support feet sit above the lowest decorative vertices, in unscaled model units. */
const CARNIVAL_FOOT_Y = 0.24

/** Footprint used by the Orbit-3 7-Eleven, kept in sync with its collider. */
export const ORBIT_SPAN = CAREER_PROP_SPAN
export const ORBIT_RADIUS = CAREER_PROP_RADIUS

/** Footprint used by the Kelma Tech building, kept in sync with its collider. */
export const KLEMA_SPAN = CAREER_PROP_SPAN
export const KLEMA_RADIUS = CAREER_PROP_RADIUS

/** Footprint used by the Docart fruit store, kept in sync with its collider. */
export const FRUIT_STORE_SPAN = CAREER_PROP_SPAN
export const FRUIT_STORE_RADIUS = CAREER_PROP_RADIUS

/** Footprint used by the Blanja convenience store, kept in sync with its collider. */
export const CONVENIENCE_SPAN = CAREER_PROP_SPAN
export const CONVENIENCE_RADIUS = CAREER_PROP_RADIUS

export const ConvenienceStore = () => {
  const gltf = useLoader(GLTFLoader, '/models/convenience-store.glb', extendLoader)
  const model = useMemo(() => {
    const root = gltf.scene.clone(true)
    prepareModel(root, true)
    root.traverse((node) => {
      if (!(node instanceof Mesh)) return
      const material = Array.isArray(node.material) ? node.material[0] : node.material
      if (material && 'transparent' in material && material.transparent) {
        node.castShadow = false
        if ('depthWrite' in material) material.depthWrite = false
      }
    })
    root.updateMatrixWorld(true)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    root.scale.setScalar(CONVENIENCE_SPAN / Math.max(size.x, size.z, 0.001))
    root.updateMatrixWorld(true)
    const fitted = new Box3().setFromObject(root)
    const center = fitted.getCenter(new Vector3())
    root.position.x -= center.x
    root.position.z -= center.z
    root.position.y -= fitted.min.y
    return root
  }, [gltf.scene])
  return <primitive object={model} />
}

export const TAXI_LENGTH = 8.55
export const TAXI_RADIUS = 4.2

export const BlueBirdTaxi = () => {
  const gltf = useLoader(GLTFLoader, '/models/taxi.glb', extendLoader)
  const model = useMemo(() => {
    const root = gltf.scene.clone(true)
    prepareModel(root, true)
    root.updateMatrixWorld(true)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    root.scale.setScalar(TAXI_LENGTH / Math.max(size.x, size.z, 0.001))
    root.updateMatrixWorld(true)
    const fitted = new Box3().setFromObject(root)
    const center = fitted.getCenter(new Vector3())
    root.position.x -= center.x
    root.position.z -= center.z
    root.position.y -= fitted.min.y
    root.rotation.y = Math.PI / 2
    return root
  }, [gltf.scene])
  return <primitive object={model} />
}

/** Footprint used by the ATS exhibition stall, kept in sync with its colliders. */
export const EXHIBITION_SPAN = CAREER_PROP_SPAN

const stallTint = (name: string, mapped: boolean) => {
  if (mapped) return '#ffffff'
  if (name === 'White') return '#f7f7f4'
  if (name === 'White.001' || name === 'Material.009') return '#e6e8e6'
  if (name === 'Material.001') return '#1f7a32'
  if (name === 'Material.002') return '#2f3438'
  if (name.startsWith('Light')) return '#fff6e4'
  if (name === 'display') return '#b7bec4'
  if (name.startsWith('Steel')) return '#d5dbe0'
  if (name.startsWith('Chair')) return '#ececec'
  if (name.startsWith('Glass')) return '#9fd0e0'
  if (name === 'Material.005') return '#1c1c1c'
  if (name === 'Material.007') return '#a7a7a7'
  if (name === 'Material') return '#2f3336'
  return '#f4f4f4'
}

const tuneStallMaterial = (material: Material) => {
  const next = material.clone()
  if (!(next instanceof MeshStandardMaterial)) return next
  next.side = DoubleSide
  if (next.map) {
    next.map.colorSpace = SRGBColorSpace
    next.map.anisotropy = 4
    next.map.needsUpdate = true
  }
  next.color.set(stallTint(next.name, Boolean(next.map)))
  next.metalness = next.name.startsWith('Steel') ? 0.28 : next.name === 'display' ? 0.22 : 0.04
  next.roughness = next.name.startsWith('Glass') ? 0.14 : next.name.startsWith('Steel') ? 0.36 : 0.58
  if (/^light/i.test(next.name)) {
    next.emissive.set('#fff4dc')
    next.emissiveIntensity = 0.9
    next.roughness = 0.4
    next.metalness = 0
  }
  if (/glass/i.test(next.name)) {
    next.transparent = true
    next.opacity = 0.4
    next.depthWrite = false
    next.metalness = 0.05
    next.roughness = 0.14
  }
  return next
}

export const ExhibitionStall = () => {
  const gltf = useLoader(GLTFLoader, '/models/exhibition-stall.glb', extendLoader)
  const model = useMemo(() => {
    const root = gltf.scene.clone(true)
    prepareModel(root, true)
    const backdrop: Object3D[] = []
    root.traverse((node) => {
      if (node.name === 'Cube019' || node.name === 'Cube.019') backdrop.push(node)
    })
    for (const node of backdrop) node.parent?.remove(node)
    root.traverse((node) => {
      if (!(node instanceof Mesh)) return
      const source = Array.isArray(node.material) ? node.material : [node.material]
      const tuned = source.map((material) => tuneStallMaterial(material))
      node.material = Array.isArray(node.material) ? tuned : tuned[0]!
      const glass = tuned.some((material) => /glass/i.test(material.name))
      node.castShadow = !glass
      node.receiveShadow = !glass
    })
    root.updateMatrixWorld(true)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    root.scale.setScalar(EXHIBITION_SPAN / Math.max(size.x, size.z, 0.001))
    root.updateMatrixWorld(true)
    const fitted = new Box3().setFromObject(root)
    const center = fitted.getCenter(new Vector3())
    root.position.x -= center.x
    root.position.z -= center.z
    const floor = root.getObjectByName('Plane')
    const floorBox = floor ? new Box3().setFromObject(floor) : fitted
    root.position.y -= floorBox.min.y
    root.position.y -= 0.02
    // Open front and branded counter face the checkpoint approach.
    root.rotation.y = 0
    return root
  }, [gltf.scene])
  return <primitive object={model} />
}

export const OrbitSevenEleven = () => {
  const gltf = useLoader(GLTFLoader, '/models/orbit-seven-eleven.glb', extendLoader)
  const model = useMemo(() => {
    const root = gltf.scene.clone(true)
    prepareModel(root, true)
    root.traverse((node) => {
      if (!(node instanceof Mesh)) return
      const material = Array.isArray(node.material) ? node.material[0] : node.material
      if (material && 'transparent' in material && material.transparent) {
        node.castShadow = false
        if ('depthWrite' in material) material.depthWrite = false
      }
    })
    root.updateMatrixWorld(true)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    root.scale.setScalar(ORBIT_SPAN / Math.max(size.x, size.z, 0.001))
    // Storefront turned toward the checkpoint approach.
    root.rotation.y = -Math.PI / 2
    root.updateMatrixWorld(true)
    const fitted = new Box3().setFromObject(root)
    const center = fitted.getCenter(new Vector3())
    root.position.x -= center.x
    root.position.z -= center.z
    root.position.y -= fitted.min.y
    return root
  }, [gltf.scene])
  return <primitive object={model} />
}

export const KlemaBuilding = () => {
  const gltf = useLoader(GLTFLoader, '/models/klema-building.glb', extendLoader)
  const model = useMemo(() => {
    const root = gltf.scene.clone(true)
    prepareModel(root, false)
    root.traverse((node) => {
      if (!(node instanceof Mesh)) return
      const material = Array.isArray(node.material) ? node.material[0] : node.material
      if (material && 'transparent' in material && material.transparent) {
        node.castShadow = false
        if ('depthWrite' in material) material.depthWrite = false
      }
    })
    root.updateMatrixWorld(true)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    root.scale.setScalar(KLEMA_SPAN / Math.max(size.x, size.z, 0.001))
    root.updateMatrixWorld(true)
    const fitted = new Box3().setFromObject(root)
    const center = fitted.getCenter(new Vector3())
    root.position.x -= center.x
    root.position.z -= center.z
    root.position.y -= fitted.min.y
    // Long facade faces the checkpoint approach.
    root.rotation.y = 0
    return root
  }, [gltf.scene])
  return <primitive object={model} />
}

export const FruitStore = () => {
  const gltf = useLoader(GLTFLoader, '/models/fruit-store.glb', extendLoader)
  const model = useMemo(() => {
    const root = gltf.scene.clone(true)
    prepareModel(root, false)
    root.updateMatrixWorld(true)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    root.scale.setScalar(FRUIT_STORE_SPAN / Math.max(size.x, size.z, 0.001))
    root.updateMatrixWorld(true)
    const fitted = new Box3().setFromObject(root)
    const center = fitted.getCenter(new Vector3())
    root.position.x -= center.x
    root.position.z -= center.z
    root.position.y -= fitted.min.y
    return root
  }, [gltf.scene])
  return <primitive object={model} />
}

export const CarnivalBooth = () => {
  const gltf = useLoader(GLTFLoader, '/models/carnival.glb', extendLoader)
  const model = useMemo(() => {
    const root = gltf.scene.clone(true)
    // ~1M+ verts — casting shadows tanks frame time.
    prepareModel(root, false)
    root.updateMatrixWorld(true)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    root.scale.setScalar(CARNIVAL_SPAN / Math.max(size.x, size.z, 0.001))
    root.updateMatrixWorld(true)
    const fitted = new Box3().setFromObject(root)
    const center = fitted.getCenter(new Vector3())
    root.position.x -= center.x
    root.position.z -= center.z
    root.position.y -= fitted.min.y
    root.position.y -= CARNIVAL_FOOT_Y * root.scale.y
    return root
  }, [gltf.scene])
  return <primitive object={model} />
}

/** Footprint for the Contact mystery box, kept in sync with its collider. */
export const MYSTERY_BOX_SPAN = 2.6
export const MYSTERY_BOX_RADIUS = 1.35

export const ContactMysteryBox = () => {
  const gltf = useLoader(GLTFLoader, '/models/contact-mystery-box.glb', extendLoader)
  const model = useMemo(() => {
    const root = gltf.scene.clone(true)
    prepareModel(root, true)
    root.updateMatrixWorld(true)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    root.scale.setScalar(MYSTERY_BOX_SPAN / Math.max(size.x, size.y, size.z, 0.001))
    root.updateMatrixWorld(true)
    const fitted = new Box3().setFromObject(root)
    const center = fitted.getCenter(new Vector3())
    root.position.x -= center.x
    root.position.z -= center.z
    root.position.y -= fitted.min.y
    return root
  }, [gltf.scene])
  return <primitive object={model} />
}

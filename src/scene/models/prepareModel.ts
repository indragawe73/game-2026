import { Mesh, MeshBasicMaterial, MeshStandardMaterial, type Material, type Object3D } from 'three'

/** Blender materials named `..._baked` already hold their light in the texture. */
export const BAKED_MATERIAL = /_baked$/i

const unlit = (material: Material): Material => {
  if (material instanceof MeshBasicMaterial || !BAKED_MATERIAL.test(material.name)) return material
  const source = material instanceof MeshStandardMaterial ? material : null
  const basic = new MeshBasicMaterial({
    name: material.name,
    map: source?.map ?? null,
    color: source?.color ?? 0xffffff,
    transparent: material.transparent,
    alphaTest: material.alphaTest,
    side: material.side,
    toneMapped: false,
  })
  material.dispose()
  return basic
}

const isBaked = (material: Material) => BAKED_MATERIAL.test(material.name)

/** Safe to call more than once on the same scene. */
export const prepareModel = (root: Object3D, shadows: boolean) => {
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return
    node.material = Array.isArray(node.material) ? node.material.map(unlit) : unlit(node.material)
    const materials: Material[] = Array.isArray(node.material) ? node.material : [node.material]
    const baked = materials.every(isBaked)
    node.castShadow = shadows
    node.receiveShadow = shadows && !baked
  })
  return root
}

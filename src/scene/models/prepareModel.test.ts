import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Texture } from 'three'
import { describe, expect, it } from 'vitest'
import { prepareModel } from './prepareModel'

const scene = () => {
  const map = new Texture()
  const baked: Mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ name: 'Workshop_baked', map }))
  const live: Mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ name: 'Screen' }))
  const root = new Group()
  root.add(baked, live)
  return { root, baked, live, map }
}

describe('prepareModel', () => {
  it('turns _baked materials into unlit materials that keep the texture', () => {
    const { root, baked, map } = scene()
    prepareModel(root, true)
    const material = baked.material as MeshBasicMaterial
    expect(material).toBeInstanceOf(MeshBasicMaterial)
    expect(material.map).toBe(map)
    expect(material.toneMapped).toBe(false)
    expect(baked.castShadow).toBe(true)
    expect(baked.receiveShadow).toBe(false)
  })

  it('leaves other materials lit and follows the shadow setting', () => {
    const { root, live } = scene()
    prepareModel(root, true)
    expect(live.material).toBeInstanceOf(MeshStandardMaterial)
    expect(live.receiveShadow).toBe(true)
    prepareModel(root, false)
    expect(live.castShadow).toBe(false)
    expect(live.receiveShadow).toBe(false)
  })

  it('can run twice without replacing the unlit material again', () => {
    const { root, baked } = scene()
    prepareModel(root, true)
    const first = baked.material
    prepareModel(root, true)
    expect(baked.material).toBe(first)
  })
})

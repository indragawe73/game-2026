import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import {
  Box3,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  Vector3,
  type Material,
} from 'three'
import { extendLoader, GLTFLoader } from '../scene/models/gltfLoader'
import { prepareModel } from '../scene/models/prepareModel'
import { vehicle } from './runtime'
import { groundHeight, terrainSurfaceHeight } from './world'

const VAN_URL = '/models/van.glb'
const VAN_SCALE = 2.55
const CLEARANCE = 0.035

const tuneMaterial = (material: Material) => {
  const next = material.clone()
  if (next instanceof MeshStandardMaterial && /glass/i.test(next.name)) {
    next.transparent = true
    next.opacity = /back/i.test(next.name) ? 0.55 : 0.34
    next.roughness = 0.12
    next.metalness = 0.05
    next.depthWrite = false
    if (next instanceof MeshPhysicalMaterial) next.transmission = 0
  }
  if (next instanceof MeshStandardMaterial && /light/i.test(next.name)) {
    next.emissiveIntensity = Math.max(next.emissiveIntensity, 1.4)
  }
  return next
}

type WheelRig = {
  steer: Object3D
  spin: Object3D
  front: boolean
  x: number
  z: number
  restY: number
}

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value))

const rigWheels = (root: Object3D) => {
  const wheels: WheelRig[] = []
  const nodes: Object3D[] = []
  root.traverse((node) => {
    if (/^Van_Wheel_/i.test(node.name)) nodes.push(node)
  })

  root.updateMatrixWorld(true)
  const placed = nodes.flatMap((node) => {
    const parent = node.parent
    if (!parent) return []
    node.updateWorldMatrix(true, true)
    const centerWorld = new Box3().setFromObject(node).getCenter(new Vector3())
    const centerLocal = parent.worldToLocal(centerWorld.clone())
    const modelLocal = root.worldToLocal(centerWorld.clone())
    return [{
      node,
      parent,
      centerLocal,
      x: root.position.x + root.scale.x * modelLocal.x,
      z: root.position.z + root.scale.z * modelLocal.z,
    }]
  })

  const midZ = placed.reduce((sum, item) => sum + item.z, 0) / Math.max(1, placed.length)

  for (const item of placed) {
    const steer = new Object3D()
    const spin = new Object3D()
    steer.name = `${item.node.name}_steer`
    spin.name = `${item.node.name}_spin`
    steer.position.copy(item.centerLocal)
    item.parent.add(steer)
    steer.add(spin)
    spin.add(item.node)
    item.node.position.sub(item.centerLocal)

    wheels.push({
      steer,
      spin,
      // This van faces +Z. The wheel names do not match that axis, so the front pair is the +Z pair.
      front: item.z >= midZ,
      x: item.x,
      z: item.z,
      restY: steer.position.y,
    })
  }
  return wheels
}

export const VanModel = () => {
  const gltf = useLoader(GLTFLoader, VAN_URL, extendLoader)
  const group = useRef<Group>(null)
  const wheels = useRef<WheelRig[]>([])
  const tilt = useRef({ pitch: 0, roll: 0 })
  const ride = useRef<number | null>(null)

  const model = useMemo(() => {
    const root = gltf.scene.clone(true)
    root.traverse((node) => {
      if (!(node instanceof Mesh)) return
      node.material = Array.isArray(node.material) ? node.material.map(tuneMaterial) : tuneMaterial(node.material)
    })
    prepareModel(root, true)
    root.scale.setScalar(VAN_SCALE)
    root.updateMatrixWorld(true)
    const box = new Box3().setFromObject(root)
    const center = box.getCenter(new Vector3())
    root.position.x -= center.x
    root.position.z -= center.z
    root.position.y -= box.min.y
    root.updateMatrixWorld(true)
    root.userData.wheels = rigWheels(root)
    return root
  }, [gltf.scene])

  useLayoutEffect(() => {
    wheels.current = (model.userData.wheels as WheelRig[] | undefined) ?? []
  }, [model])

  useFrame((_, delta) => {
    if (!group.current) return
    const yaw = vehicle.yaw
    const cos = Math.cos(yaw)
    const sin = Math.sin(yaw)
    const toWorld = (lx: number, lz: number) => {
      const sx = lx
      const sz = lz
      return {
        x: vehicle.x + sx * cos + sz * sin,
        z: vehicle.z - sx * sin + sz * cos,
        sx,
        sz,
      }
    }
    const heightAt = (lx: number, lz: number) => {
      const point = toWorld(lx, lz)
      return terrainSurfaceHeight(point.x, point.z)
    }

    const rig = wheels.current
    const front = rig.filter((wheel) => wheel.front)
    const back = rig.filter((wheel) => !wheel.front)
    const left = rig.filter((wheel) => wheel.x > 0)
    const right = rig.filter((wheel) => wheel.x <= 0)
    const average = (list: WheelRig[]) =>
      list.reduce((sum, wheel) => sum + heightAt(wheel.x, wheel.z), 0) / Math.max(1, list.length)

    const grounded = vehicle.grounded
    const wheelbase = Math.max(0.4, Math.abs((front[0]?.z ?? 0.7) - (back[0]?.z ?? -0.7)))
    const track = Math.max(0.4, Math.abs((left[0]?.x ?? 0.7) - (right[0]?.x ?? -0.7)))
    const targetPitch = grounded && front.length && back.length ? clamp(Math.atan2(average(back) - average(front), wheelbase), 0.42) : 0
    // Facing +Z, the van's right side is local -X. Positive roll raises local +X.
    const targetRoll = grounded && left.length && right.length ? clamp(Math.atan2(average(left) - average(right), track), 0.38) : 0
    const blend = 1 - Math.exp(-delta * 18)
    tilt.current.pitch += (targetPitch - tilt.current.pitch) * blend
    tilt.current.roll += (targetRoll - tilt.current.roll) * blend

    const pitch = tilt.current.pitch
    const roll = tilt.current.roll
    const contacts = rig.map((wheel) => {
      const point = toWorld(wheel.x, wheel.z)
      const tilted = point.sx * Math.sin(roll) * Math.cos(pitch) - point.sz * Math.sin(pitch)
      return {
        wheel,
        tilted,
        ground: terrainSurfaceHeight(point.x, point.z),
      }
    })
    const fitted = contacts.length
      ? contacts.reduce((sum, item) => sum + item.ground - item.tilted, 0) / contacts.length
      : terrainSurfaceHeight(vehicle.x, vehicle.z)
    const travel = 0.11
    let targetY = fitted
    for (const item of contacts) {
      const gap = item.ground - (fitted + item.tilted)
      if (gap > travel) targetY = Math.max(targetY, fitted + gap - travel)
    }

    if (ride.current === null) ride.current = targetY
    const follow = targetY > ride.current ? 16 : 9
    ride.current += (targetY - ride.current) * (1 - Math.exp(-delta * follow))

    const floor = groundHeight(vehicle.x, vehicle.z) + 0.42
    const air = grounded ? 0 : Math.max(0, vehicle.y - floor)
    const bodyY = ride.current + CLEARANCE
    group.current.position.set(vehicle.x, bodyY + air, vehicle.z)
    group.current.rotation.order = 'YXZ'
    group.current.rotation.y = yaw
    group.current.rotation.x = pitch
    group.current.rotation.z = roll

    for (const item of contacts) {
      const wheel = item.wheel
      const gap = grounded ? item.ground - (bodyY + item.tilted) : 0
      const offset = Math.max(-travel, Math.min(travel, gap)) / VAN_SCALE
      wheel.steer.position.y = wheel.restY + offset
      // Reverse steering is inverted for yaw, but the front wheels should still turn with the same left/right input.
      wheel.steer.rotation.y = wheel.front ? vehicle.steer * 0.42 : 0
      wheel.steer.rotation.x = 0
      wheel.steer.rotation.z = 0
      wheel.spin.rotation.x = vehicle.wheel
      wheel.spin.rotation.y = 0
      wheel.spin.rotation.z = 0
    }
  })

  return (
    <group ref={group}>
      <primitive object={model} />
    </group>
  )
}

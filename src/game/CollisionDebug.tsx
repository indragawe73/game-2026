import { useEffect, useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  LineLoop,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
} from 'three'
import { vehicle } from './runtime'
import { VAN_HALF_LENGTH, VAN_HALF_WIDTH } from './vehicle'
import { activeColliders, groundHeight } from './world'

const circleGeometry = () => {
  const points: number[] = []
  for (let i = 0; i <= 24; i += 1) {
    const angle = (i / 24) * Math.PI * 2
    points.push(Math.cos(angle), 0, Math.sin(angle))
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  return geometry
}

const boxGeometry = () => {
  const w = VAN_HALF_WIDTH
  const l = VAN_HALF_LENGTH
  const geometry = new BufferGeometry()
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute([-w, 0, -l, w, 0, -l, w, 0, l, -w, 0, l], 3),
  )
  return geometry
}

const DebugScene = () => {
  const group = useMemo(() => new Group(), [])
  const box = useMemo(() => new LineLoop(boxGeometry(), new LineBasicMaterial({ color: '#ff4d6d', depthTest: false })), [])
  const bounds = useMemo(() => new LineLoop(boxGeometry(), new LineBasicMaterial({ color: '#ffe066', depthTest: false })), [])
  const pivot = useMemo(
    () => new Mesh(new SphereGeometry(0.12, 10, 8), new MeshBasicMaterial({ color: '#ffffff', depthTest: false })),
    [],
  )
  const forward = useMemo(() => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 0, 0, 2.4], 3))
    return new Line(geometry, new LineBasicMaterial({ color: '#3dff9a', depthTest: false }))
  }, [])
  const circles = useMemo(() => {
    const geometry = circleGeometry()
    const material = new LineBasicMaterial({ color: '#5ad1ff', depthTest: false })
    return activeColliders().map((collider) => {
      const line = new LineLoop(geometry, material)
      line.position.set(collider.x, groundHeight(collider.x, collider.z) + 0.16, collider.z)
      line.scale.setScalar(collider.r)
      return line
    })
  }, [])

  useEffect(() => {
    group.add(box, bounds, pivot, forward, ...circles)
    return () => {
      group.remove(box, bounds, pivot, forward, ...circles)
      box.geometry.dispose()
      bounds.geometry.dispose()
      ;(box.material as LineBasicMaterial).dispose()
      ;(bounds.material as LineBasicMaterial).dispose()
      pivot.geometry.dispose()
      ;(pivot.material as MeshBasicMaterial).dispose()
      forward.geometry.dispose()
      ;(forward.material as LineBasicMaterial).dispose()
      circles[0]?.geometry.dispose()
      ;(circles[0]?.material as LineBasicMaterial | undefined)?.dispose()
    }
  }, [box, bounds, circles, forward, group, pivot])

  useFrame(() => {
    const y = groundHeight(vehicle.x, vehicle.z) + 0.2
    box.position.set(vehicle.x, y, vehicle.z)
    box.rotation.y = vehicle.yaw
    bounds.position.set(vehicle.x, y + 0.04, vehicle.z)
    bounds.rotation.y = vehicle.yaw
    bounds.scale.set(1.04, 1, 1.02)
    pivot.position.set(vehicle.x, y + 0.18, vehicle.z)
    forward.position.set(vehicle.x, y + 0.12, vehicle.z)
    forward.rotation.y = vehicle.yaw
  })

  return <primitive object={group} />
}

export const CollisionDebug = () => {
  const enabled = import.meta.env.DEV
  const [on, setOn] = useState(() => enabled && new URLSearchParams(window.location.search).get('debugCollision') === '1')

  useEffect(() => {
    if (!enabled) return
    const onKey = (event: KeyboardEvent) => {
      if (event.code === 'KeyC' && event.shiftKey) setOn((value) => !value)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled])

  if (!enabled || !on) return null
  return <DebugScene />
}

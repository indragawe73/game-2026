import { describe, expect, it } from 'vitest'
import { nearestCheckpoint } from './checkpoints'
import { createCrates, createVehicle, stepVehicle, VAN_HALF_WIDTH } from './vehicle'
import { activeColliders, groundHeight, islandMetric, SPAWN, terrainSurfaceHeight, TERRAIN_SEG_X, TERRAIN_WIDTH, trees, viewQuality } from './world'

const idle = { throttle: 0, steer: 0, brake: false, boost: false, jump: false }

describe('driving', () => {
  it('accelerates forward and stays on the island', () => {
    const car = createVehicle(SPAWN.x, SPAWN.z, SPAWN.yaw)
    const crates = createCrates()
    const latch = { current: false }
    const startZ = car.z
    for (let i = 0; i < 40; i += 1) {
      stepVehicle(car, { ...idle, throttle: 1 }, 0.016, crates, latch)
    }
    expect(car.speed).toBeGreaterThan(1)
    expect(car.z).toBeLessThan(startZ)
    expect(islandMetric(car.x, car.z)).toBeLessThanOrEqual(0.931)
  })

  it('brakes and can jump', () => {
    const car = createVehicle(SPAWN.x, SPAWN.z, SPAWN.yaw)
    const crates = createCrates()
    const latch = { current: false }
    for (let i = 0; i < 20; i += 1) stepVehicle(car, { ...idle, throttle: 1 }, 0.016, crates, latch)
    const moving = car.speed
    for (let i = 0; i < 12; i += 1) stepVehicle(car, { ...idle, brake: true }, 0.016, crates, latch)
    expect(Math.abs(car.speed)).toBeLessThan(Math.abs(moving))
    stepVehicle(car, { ...idle, jump: true }, 0.016, crates, latch)
    expect(car.grounded).toBe(false)
    for (let i = 0; i < 50; i += 1) stepVehicle(car, idle, 0.016, crates, latch)
    expect(car.grounded).toBe(true)
  })

  it('matches the rendered terrain at mesh vertices', () => {
    const x = -TERRAIN_WIDTH / 2 + 12 * (TERRAIN_WIDTH / TERRAIN_SEG_X)
    const z = -78 + 20 * (156 / 88)
    expect(terrainSurfaceHeight(x, z)).toBeCloseTo(groundHeight(x, z), 5)
    expect(Number.isFinite(terrainSurfaceHeight(SPAWN.x, SPAWN.z))).toBe(true)
  })

  it('finds the landing checkpoint near the start sign', () => {
    expect(nearestCheckpoint(0, 8)?.id).toBe('about')
    expect(nearestCheckpoint(18, -22)?.title).toContain('Orbit-3')
  })

  it('does not yaw while stopped', () => {
    const car = createVehicle(SPAWN.x, SPAWN.z, SPAWN.yaw)
    const crates = createCrates()
    const latch = { current: false }
    const yaw = car.yaw
    for (let i = 0; i < 20; i += 1) stepVehicle(car, { ...idle, steer: 1 }, 0.016, crates, latch)
    expect(car.yaw).toBeCloseTo(yaw, 5)
  })

  it('turns left and right in opposite directions while moving', () => {
    const left = createVehicle(SPAWN.x, SPAWN.z, 0)
    const right = createVehicle(SPAWN.x, SPAWN.z, 0)
    const crates = createCrates()
    const latch = { current: false }
    for (let i = 0; i < 24; i += 1) {
      stepVehicle(left, { ...idle, throttle: 1, steer: 1 }, 0.016, crates, latch)
      stepVehicle(right, { ...idle, throttle: 1, steer: -1 }, 0.016, crates, latch)
    }
    expect(left.yaw).toBeGreaterThan(0.05)
    expect(right.yaw).toBeLessThan(-0.05)
  })

  it('keeps a side gap that is still outside the van body', () => {
    viewQuality.low = false
    const tree = trees[0]
    expect(tree).toBeTruthy()
    if (!tree) return
    const trunk = activeColliders().find((item) => item.x === tree.x && item.z === tree.z)
    expect(trunk).toBeTruthy()
    if (!trunk) return
    const gap = 0.28
    const car = createVehicle(tree.x + trunk.r + VAN_HALF_WIDTH + gap, tree.z, 0)
    const startX = car.x
    const crates = createCrates()
    const latch = { current: false }
    for (let i = 0; i < 8; i += 1) stepVehicle(car, idle, 0.016, crates, latch)
    expect(car.x).toBeCloseTo(startX, 3)
  })

  it('stops the van before it passes through a tree', () => {
    viewQuality.low = false
    const tree = trees[0]
    expect(tree).toBeTruthy()
    if (!tree) return
    const trunk = activeColliders().find((item) => item.x === tree.x && item.z === tree.z)
    expect(trunk).toBeTruthy()
    if (!trunk) return
    const car = createVehicle(tree.x, tree.z - 4.2, 0)
    const crates = createCrates()
    const latch = { current: false }
    let closest = Number.POSITIVE_INFINITY
    for (let i = 0; i < 90; i += 1) {
      stepVehicle(car, { ...idle, throttle: 1 }, 0.016, crates, latch)
      closest = Math.min(closest, Math.hypot(car.x - tree.x, car.z - tree.z))
      expect(car.z).toBeLessThan(tree.z + 0.4)
    }
    expect(closest).toBeGreaterThan(trunk.r * 0.45)
  })
})

import { describe, expect, it } from 'vitest'
import { WAYPOINTS } from './splinePath'
import { getRavineSpan, terrainHeight } from './terrain'

describe('terrain', () => {
  it('stays near the road bed along the path', () => {
    const [x, y, z] = WAYPOINTS[0]
    const height = terrainHeight(x, z)
    expect(height).toBeGreaterThan(y - 0.35)
    expect(height).toBeLessThan(y + 0.15)
  })

  it('drops far from the island', () => {
    expect(terrainHeight(80, 80)).toBeLessThan(-0.8)
  })

  it('cuts a ravine under the climb', () => {
    expect(getRavineSpan()).not.toBeNull()
  })
})

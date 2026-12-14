import { describe, expect, it } from 'vitest'
import { getQualityProfile } from './performance'

describe('quality profiles', () => {
  it('reduces cost on phones and for reduced motion', () => {
    const desktop = getQualityProfile(1440, false)
    const phone = getQualityProfile(390, false)
    const reduced = getQualityProfile(1440, true)
    expect(desktop.shadows).toBe(true)
    expect(desktop.trees).toBeGreaterThan(phone.trees)
    expect(phone.shadows).toBe(false)
    expect(phone.particles).toBe(0)
    expect(reduced.shadows).toBe(false)
    expect(reduced.particles).toBe(0)
    expect(getQualityProfile(800, false).tier).toBe('medium')
  })
})

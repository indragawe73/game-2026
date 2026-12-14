export type QualityProfile = {
  tier: 'high' | 'medium' | 'low'
  dpr: [number, number]
  shadows: boolean
  antialias: boolean
  trees: number
  rocks: number
  lamps: number
  stars: number
  particles: number
  accentLights: boolean
}

export const getQualityProfile = (width: number, reducedMotion: boolean): QualityProfile => {
  if (reducedMotion || width < 768) {
    return {
      tier: 'low',
      dpr: [1, 1.15],
      shadows: false,
      antialias: false,
      trees: width < 768 ? 16 : 22,
      rocks: 4,
      lamps: 8,
      stars: 36,
      particles: 0,
      accentLights: false,
    }
  }
  if (width < 1024) {
    return {
      tier: 'medium',
      dpr: [1, 1.35],
      shadows: false,
      antialias: true,
      trees: 34,
      rocks: 8,
      lamps: 12,
      stars: 70,
      particles: 0,
      accentLights: true,
    }
  }
  return {
    tier: 'high',
    dpr: [1, 1.6],
    shadows: true,
    antialias: true,
    trees: 58,
    rocks: 12,
    lamps: 16,
    stars: 100,
    particles: 28,
    accentLights: true,
  }
}

export const detectWebGL = () => {
  if (import.meta.env.VITEST) return false
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2') || canvas.getContext('webgl')
    return Boolean(context)
  } catch {
    return false
  }
}

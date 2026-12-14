import { smoothstep } from '../utils/progress'

/** 0 through the night journey, rising only in the final chapter. */
export const horizonGlow = (progress: number) => smoothstep(0.86, 1, progress)

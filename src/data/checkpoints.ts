import { featuredExperience } from './experience'
import { companyTimeline, experienceScrollFocus } from '../utils/progress'

export type CareerCheckpoint = {
  id: string
  index: number
  routeProgress: number
  scrollProgress: number
  radius: number
  title: string
  company: string
  client?: string
  role: string
  period: string
  industry: string
  summary: string
  highlights: readonly string[]
  technologies: readonly string[]
  landmark: string
}

const landmarks: Record<string, string> = {
  'orbit-3': 'retail-counter',
  klema: 'vision-line',
  ats: 'banking-kiosk',
  bluebird: 'transit-lane',
}

let cached: readonly CareerCheckpoint[] | null = null

/** Central career stops. Copy comes from the CV-backed experience records. */
export const careerCheckpoints = (): readonly CareerCheckpoint[] => {
  if (cached) return cached
  const beats = companyTimeline(featuredExperience.length)
  cached = featuredExperience.map((role, index) => ({
    id: role.id,
    index,
    routeProgress: beats[index]?.path ?? 0,
    scrollProgress: experienceScrollFocus(index, featuredExperience.length),
    radius: 3.6,
    title: role.company,
    company: role.company,
    client: role.client,
    role: role.role,
    period: `${role.start} – ${role.end}`,
    industry: role.industry,
    summary: role.summary,
    highlights: role.highlights,
    technologies: role.technologies,
    landmark: landmarks[role.id] ?? role.id,
  }))
  return cached
}

export const checkpointById = (id: string) => careerCheckpoints().find((item) => item.id === id) ?? null

export const checkpointLabel = (index: number, count = careerCheckpoints().length) =>
  `${String(index + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`

import { allExperience } from '../data/experience'
import { profile } from '../data/profile'
import { projects } from '../data/projects'
import { skillGroups } from '../data/skills'

export type CheckpointKind = 'about' | 'career' | 'skill' | 'project' | 'contact' | 'play'

export type CheckpointLink = {
  label: string
  href: string
}

export type GameCheckpoint = {
  id: string
  kind: CheckpointKind
  title: string
  kicker: string
  x: number
  z: number
  radius: number
  color: string
  lines: string[]
  tags: string[]
  links: CheckpointLink[]
}

const careerSpots: Record<string, { x: number; z: number; color: string }> = {
  'orbit-3': { x: 18, z: -22, color: '#f0a23a' },
  klema: { x: 8, z: -32, color: '#e07a4a' },
  ats: { x: -4, z: -38, color: '#3f8f78' },
  bluebird: { x: -16, z: -32, color: '#3d78c4' },
  blanja: { x: -24, z: -22, color: '#c45c8a' },
  docart: { x: -22, z: -10, color: '#7a62c4' },
  homecredit: { x: -12, z: -4, color: '#c4a24a' },
  klikeat: { x: 2, z: -8, color: '#5aa36a' },
}

const careerCheckpoints: GameCheckpoint[] = allExperience.map((role) => {
  const spot = careerSpots[role.id] ?? { x: 0, z: -20, color: '#f0a23a' }
  const period = `${role.start} – ${role.end}`
  return {
    id: role.id,
    kind: 'career',
    title: role.company,
    kicker: role.client ? `${role.role} · ${role.client}` : role.role,
    x: spot.x,
    z: spot.z,
    radius: 6.2,
    color: spot.color,
    lines: [
      period,
      role.industry ? role.industry : '',
      role.summary,
      ...role.highlights,
    ].filter(Boolean),
    tags: [...role.technologies],
    links: [],
  }
})

const skillSpots = [
  { x: -46, z: 4 },
  { x: -50, z: 16 },
  { x: -42, z: 26 },
]

const skillCheckpoints: GameCheckpoint[] = skillGroups.map((group, index) => ({
  id: `skill-${group.id}`,
  kind: 'skill',
  title: group.title,
  kicker: 'Skills',
  x: skillSpots[index]?.x ?? -46,
  z: skillSpots[index]?.z ?? 10,
  radius: 6,
  color: '#f4d27a',
  lines: [group.description, group.items.join(' · ')],
  tags: [...group.items],
  links: [],
}))

const projectSpots = [
  { x: 44, z: -8 },
  { x: 52, z: 4 },
  { x: 46, z: 16 },
  { x: 36, z: 24 },
]

const projectCheckpoints: GameCheckpoint[] = projects.map((project, index) => ({
  id: `project-${project.id}`,
  kind: 'project',
  title: project.name,
  kicker: project.role,
  x: projectSpots[index]?.x ?? 44,
  z: projectSpots[index]?.z ?? 8,
  radius: 6,
  color: '#f28b6a',
  lines: [project.description, project.contribution],
  tags: [...project.technologies],
  links: project.live ? [{ label: 'Open site', href: project.live }] : [],
}))

export const checkpoints: readonly GameCheckpoint[] = [
  {
    id: 'about',
    kind: 'about',
    title: profile.name,
    kicker: profile.title,
    x: 0,
    z: 8,
    radius: 6.2,
    color: '#5ec4c8',
    lines: [
      'Experienced Front-End Developer with 7+ years in building scalable web and mobile applications using React and React Native.',
      'Proficient in Agile methodologies, delivering reusable components that support team productivity and user experience.',
      'Nationality: Indonesia.',
      'Drive the island to visit career stops, skills, projects, and contact.',
    ],
    tags: ['React', 'React Native', 'Frontend Developer'],
    links: [
      { label: 'Download CV', href: profile.cv.href },
      { label: 'LinkedIn', href: profile.linkedin },
    ],
  },
  ...careerCheckpoints,
  ...skillCheckpoints,
  ...projectCheckpoints,
  {
    id: 'contact',
    kind: 'contact',
    title: 'Contact',
    kicker: 'Get in touch',
    x: 0,
    z: 42,
    radius: 6,
    color: '#9ad7c2',
    lines: [
      profile.email,
      profile.phoneDisplay,
      'LinkedIn is available from the link below.',
      'The 2026 CV can be downloaded as a PDF.',
    ],
    tags: [],
    links: [
      { label: 'Email', href: `mailto:${profile.email}` },
      { label: 'Phone', href: `tel:${profile.phone}` },
      { label: 'LinkedIn', href: profile.linkedin },
      { label: 'Download CV', href: profile.cv.href },
      ...projects.filter((project) => project.live).map((project) => ({ label: project.name, href: project.live as string })),
    ],
  },
  {
    id: 'playground',
    kind: 'play',
    title: 'Playground',
    kicker: 'Knock things around',
    x: 28,
    z: 40,
    radius: 7,
    color: '#d7c4ff',
    lines: [
      'Crates and cones here can be pushed.',
      'Use boost, brake, and jump. Press R to respawn if the car gets stuck.',
    ],
    tags: ['Boost', 'Jump', 'Honk'],
    links: [],
  },
]

export const checkpointById = (id: string) => checkpoints.find((item) => item.id === id) ?? null

export const nearestCheckpoint = (x: number, z: number) => {
  let best: GameCheckpoint | null = null
  let bestDist = Number.POSITIVE_INFINITY
  for (const item of checkpoints) {
    const dist = Math.hypot(x - item.x, z - item.z)
    if (dist < item.radius && dist < bestDist) {
      best = item
      bestDist = dist
    }
  }
  return best
}

export const closestCheckpoint = (x: number, z: number) => {
  let best = checkpoints[0]
  let bestDist = Number.POSITIVE_INFINITY
  for (const item of checkpoints) {
    const dist = Math.hypot(x - item.x, z - item.z)
    if (dist < bestDist) {
      best = item
      bestDist = dist
    }
  }
  return best
}

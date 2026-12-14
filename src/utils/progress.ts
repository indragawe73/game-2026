import { CHAPTERS } from '../data/chapters'
import { featuredExperience } from '../data/experience'

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

export const smoothstep = (edge0: number, edge1: number, value: number) => {
  const span = edge1 - edge0
  if (span === 0) return value >= edge1 ? 1 : 0
  const t = clamp01((value - edge0) / span)
  return t * t * (3 - 2 * t)
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export type CompanyBeat = {
  index: number
  arrive: number
  dwellStart: number
  dwellEnd: number
  path: number
}

const timelines = new Map<number, readonly CompanyBeat[]>()

/** Scroll beats inside the experience chapter. The figure stands while a company is on screen and walks only between companies. */
export const companyTimeline = (count: number) => {
  const cached = timelines.get(count)
  if (cached) return cached
  const total = Math.max(count, 1)
  const walks = Math.max(total - 1, 0)
  const walkShare = walks === 0 ? 0 : 0.46
  const walk = walks === 0 ? 0 : walkShare / walks
  const dwell = (1 - walkShare) / total
  const pathStart = 0.08
  const pathEnd = 0.92
  const beats: CompanyBeat[] = []
  let scroll = 0
  for (let index = 0; index < total; index += 1) {
    const path = total === 1 ? 0.5 : pathStart + ((pathEnd - pathStart) * index) / (total - 1)
    const dwellStart = scroll
    const dwellEnd = index === total - 1 ? 1 : scroll + dwell
    beats.push({
      index,
      arrive: index === 0 ? 0 : dwellStart - walk,
      dwellStart,
      dwellEnd,
      path,
    })
    scroll = dwellEnd + walk
  }
  timelines.set(count, beats)
  return beats
}

const experienceBeats = () => companyTimeline(featuredExperience.length)

/** Maps experience-chapter scroll to distance along the path. Holds still on each company, then eases to the next. */
export const scrollToPath = (scroll: number) => {
  const beats = experienceBeats()
  const t = clamp01(scroll)
  for (let index = 0; index < beats.length - 1; index += 1) {
    const current = beats[index]
    const next = beats[index + 1]
    if (t < next.dwellStart) {
      if (t <= current.dwellEnd) return current.path
      return lerp(current.path, next.path, smoothstep(current.dwellEnd, next.dwellStart, t))
    }
  }
  return beats[beats.length - 1]?.path ?? 0
}

export const getChapterIndex = (progress: number) => {
  const t = clamp01(progress)
  let index = 0
  for (let i = 0; i < CHAPTERS.length; i += 1) {
    if (t >= CHAPTERS[i].start) index = i
  }
  return index
}

/**
 * Share of the walk that must pass before the next company label appears.
 * The text stays with the stop being left until the next landmark is close.
 */
export const EXPERIENCE_APPROACH = 0.68

/**
 * The company in view. It changes near the end of the walk, once the next
 * stop is close, and it stays through that stop. The same progress selects
 * the same company in either direction.
 */
export const getExperienceIndex = (progress: number, count: number) => {
  const beats = companyTimeline(count)
  const t = clamp01(progress)
  let index = 0
  for (let i = 0; i < beats.length; i += 1) {
    const beat = beats[i]
    const previous = beats[i - 1]
    const gate = previous
      ? previous.dwellEnd + (beat.dwellStart - previous.dwellEnd) * EXPERIENCE_APPROACH
      : beat.arrive
    if (t + 1e-6 >= gate) index = beat.index
  }
  return index
}

export const experienceScrollFocus = (index: number, count: number) => {
  const beats = companyTimeline(count)
  const beat = beats[Math.min(beats.length - 1, Math.max(0, index))] ?? beats[0]
  return (beat.dwellStart + beat.dwellEnd) / 2
}

export const experienceStandPaths = () => experienceBeats().map((beat) => beat.path)

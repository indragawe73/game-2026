import type Lenis from 'lenis'
import { featuredExperience } from '../data/experience'
import { getExperienceIndex } from '../utils/progress'

export type JourneyRuntime = {
  progress: number
  lenis: Lenis | null
  progressBar: HTMLElement | null
  invalidate: (() => void) | null
  stride: number
  experienceIndex: number
  inspect: number
  inspectOpen: boolean
  inspectIndex: number
}

export const journeyRuntime: JourneyRuntime = {
  progress: 0,
  lenis: null,
  progressBar: null,
  invalidate: null,
  stride: 0,
  experienceIndex: 0,
  inspect: 0,
  inspectOpen: false,
  inspectIndex: 0,
}

type Listener = () => void

const listeners = new Set<Listener>()
const inspectListeners = new Set<Listener>()

let experienceIndex = 0

export const getJourneySnapshot = () => experienceIndex

export const subscribeJourney = (listener: Listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getInspectSnapshot = () => journeyRuntime.inspectOpen

export const subscribeInspect = (listener: Listener) => {
  inspectListeners.add(listener)
  return () => inspectListeners.delete(listener)
}

const notifyInspect = () => {
  inspectListeners.forEach((listener) => listener())
}

export const toggleInspect = () => {
  journeyRuntime.inspectOpen = !journeyRuntime.inspectOpen
  journeyRuntime.inspectIndex = journeyRuntime.experienceIndex
  notifyInspect()
  journeyRuntime.invalidate?.()
}

export const closeInspect = () => {
  if (!journeyRuntime.inspectOpen && journeyRuntime.inspect < 0.001) return
  journeyRuntime.inspectOpen = false
  notifyInspect()
  journeyRuntime.invalidate?.()
}

export const publishExperienceProgress = (progress: number) => {
  journeyRuntime.progress = Math.min(1, Math.max(0, progress))
  const next = getExperienceIndex(journeyRuntime.progress, featuredExperience.length)
  journeyRuntime.experienceIndex = next
  if (journeyRuntime.inspectOpen && next !== journeyRuntime.inspectIndex) closeInspect()
  if (experienceIndex === next) return
  experienceIndex = next
  listeners.forEach((listener) => listener())
}

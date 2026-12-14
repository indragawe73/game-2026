import { describe, expect, it } from 'vitest'
import { CHAPTERS } from '../data/chapters'
import { featuredExperience } from '../data/experience'
import { companyTimeline, EXPERIENCE_APPROACH, experienceScrollFocus, getChapterIndex, getExperienceIndex, scrollToPath } from './progress'

describe('scroll progress', () => {
  it('covers the journey from start to finish without gaps', () => {
    expect(CHAPTERS[0].start).toBe(0)
    expect(CHAPTERS[CHAPTERS.length - 1].end).toBe(1)
    for (let index = 1; index < CHAPTERS.length; index += 1) {
      expect(CHAPTERS[index].start).toBe(CHAPTERS[index - 1].end)
    }
  })

  it('maps experience scroll to a monotonic path and stands still on each company', () => {
    const start = scrollToPath(0)
    const end = scrollToPath(1)
    expect(end).toBeGreaterThan(start)
    expect(scrollToPath(experienceScrollFocus(0, featuredExperience.length))).toBeCloseTo(start)
    const pause = companyTimeline(featuredExperience.length)[0]
    expect(scrollToPath(pause.dwellEnd)).toBeCloseTo(scrollToPath(pause.dwellStart))
    let previous = start
    for (let step = 0; step <= 400; step += 1) {
      const value = scrollToPath(step / 400)
      expect(value).toBeGreaterThanOrEqual(previous - 1e-6)
      expect(Number.isFinite(value)).toBe(true)
      previous = value
    }
  })

  it('selects the chapter that contains the scroll position', () => {
    expect(getChapterIndex(0)).toBe(0)
    expect(getChapterIndex(0.12)).toBe(0)
    expect(getChapterIndex(0.28)).toBe(1)
    expect(getChapterIndex(0.5)).toBe(2)
    expect(getChapterIndex(1)).toBe(4)
  })

  it('steps through featured roles and lands back on the same role', () => {
    const count = featuredExperience.length
    expect(getExperienceIndex(0, count)).toBe(0)
    expect(getExperienceIndex(0.08, count)).toBe(0)
    expect(getExperienceIndex(0.99, count)).toBe(count - 1)
    for (let index = 0; index < count; index += 1) {
      expect(getExperienceIndex(experienceScrollFocus(index, count), count)).toBe(index)
    }
  })

  it('keeps the company until the walk is close to the next stop', () => {
    const count = featuredExperience.length
    const beats = companyTimeline(count)
    const span = beats[1].dwellStart - beats[0].dwellEnd
    const early = beats[0].dwellEnd + span * (EXPERIENCE_APPROACH - 0.2)
    const near = beats[0].dwellEnd + span * (EXPERIENCE_APPROACH + 0.12)
    expect(getExperienceIndex(early, count)).toBe(0)
    expect(scrollToPath(early)).toBeGreaterThan(beats[0].path)
    expect(scrollToPath(early)).toBeLessThan(beats[1].path)
    expect(getExperienceIndex(near, count)).toBe(1)
    expect(getExperienceIndex(beats[1].dwellStart, count)).toBe(1)
    expect(getExperienceIndex(beats[1].dwellEnd - 0.001, count)).toBe(1)
  })

  it('moves the path continuously for small scroll steps', () => {
    let previous = scrollToPath(0)
    for (let step = 1; step <= 500; step += 1) {
      const value = scrollToPath(step / 500)
      expect(Math.abs(value - previous)).toBeLessThan(0.02)
      previous = value
    }
    expect(scrollToPath(1)).toBeGreaterThan(scrollToPath(0))
  })
})

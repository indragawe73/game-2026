import { describe, expect, it } from 'vitest'
import { earlierExperience, featuredExperience } from './experience'
import { profile } from './profile'
import { projects } from './projects'
import { skillGroups } from './skills'

const bundle = JSON.stringify({ profile, featuredExperience, earlierExperience, projects, skillGroups })

describe('career content', () => {
  it('uses the CV and leaves invented claims out', () => {
    expect(bundle).toContain('Orbit-3 Japan')
    expect(bundle).toContain('PT Blue Bird Group Indonesia')
    expect(bundle).toContain('Warung Tepat')
    expect(bundle).not.toContain('HAND Global')
    expect(bundle).not.toContain('HZERO')
    expect(bundle).not.toContain('Ciangsana')
    expect(bundle).not.toMatch(/\d+%/)
    expect(profile.github).toBe('')
  })

  it('publishes only real links and the CV file', () => {
    expect(profile.linkedin).toMatch(/^https:\/\/.+\.linkedin\.com\//)
    expect(profile.email).toMatch(/@/)
    expect(profile.cv.href).toBe('/documents/Indra_Putra_CV_2026.pdf')
    for (const project of projects) {
      if (project.live) expect(project.live).toMatch(/^https:\/\//)
      if (project.github) expect(project.github).toMatch(/^https:\/\//)
    }
    expect(projects.some((project) => project.live === 'https://indra-putra-dev.web.app/')).toBe(true)
  })
})

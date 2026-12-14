export type Project = {
  id: string
  name: string
  description: string
  role: string
  technologies: readonly string[]
  contribution: string
  image?: string
  github?: string
  live?: string
}

/**
 * Live URLs are the three sites listed on the CV.
 * Descriptions stay short where the sites do not state product detail.
 * Warung Tepat is named in the CV; no store URL is published here.
 */
export const projects: readonly Project[] = [
  {
    id: 'studio',
    name: 'Indra Putra Studio',
    description: 'Personal site published by Indra Putra.',
    role: 'Frontend Developer',
    technologies: [],
    contribution: 'Personal project.',
    live: 'https://indra-putra-studio.web.app/',
  },
  {
    id: 'animation',
    name: 'Indra Putra Animation',
    description: 'Personal site published by Indra Putra.',
    role: 'Frontend Developer',
    technologies: [],
    contribution: 'Personal project.',
    live: 'https://indra-putra-animation.web.app/',
  },
  {
    id: 'dev',
    name: 'Indra Putra Dev',
    description: 'Personal frontend page.',
    role: 'Frontend Developer',
    technologies: [],
    contribution: 'Personal project.',
    live: 'https://indra-putra-dev.web.app/',
  },
  {
    id: 'warung-tepat',
    name: 'Warung Tepat',
    description: 'React Native application built at PT ATS for Bank BTPN Syariah. The CV notes a Play Store release.',
    role: 'Frontend Developer',
    technologies: ['React Native'],
    contribution: 'Mobile app implementation during the PT ATS engagement.',
  },
]

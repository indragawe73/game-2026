export type SkillGroup = {
  id: string
  title: string
  description: string
  items: readonly string[]
}

/**
 * Every item below is supported by employment described in the 2026 CV.
 * REST, micro-frontends, and CSS Less are omitted because the CV does not list them.
 */
export const skillGroups: readonly SkillGroup[] = [
  {
    id: 'core',
    title: 'Core practice',
    description: 'Used across recent and long-running production work.',
    items: [
      'React.js',
      'React Native',
      'JavaScript',
      'TypeScript',
      'Next.js',
      'HTML5',
      'CSS / Sass',
      'Responsive UI',
      'Component architecture',
    ],
  },
  {
    id: 'also',
    title: 'Also shipped',
    description: 'Production work from earlier roles.',
    items: ['Vue.js', 'Vuex', 'Angular', 'Bootstrap', 'jQuery', 'Laravel Blade'],
  },
  {
    id: 'workflow',
    title: 'Workflow',
    description: 'How the work was designed, shared, and delivered.',
    items: ['Git', 'Agile / Scrum', 'Figma', 'Zeplin', 'Photoshop', 'Illustrator'],
  },
]

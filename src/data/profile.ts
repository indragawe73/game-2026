/**
 * Public profile.
 * Facts are taken from Indra Putra's 2026 CV.
 * The home address is intentionally omitted.
 * Add a GitHub URL here when one should be published. Leave it empty to hide the link.
 */
export const profile = {
  name: 'Indra Putra',
  title: 'Frontend Developer',
  tagline: 'From Curiosity to Creation.',
  statement: 'A journey through code, creativity, technology, and engineering.',
  summary:
    'Frontend developer with 7+ years building web and mobile applications using React and React Native.',
  email: 'indragawe73@gmail.com',
  phone: '+6281294855399',
  phoneDisplay: '+62 812 9485 5399',
  linkedin: 'https://id.linkedin.com/in/indra-putra-561a0356',
  github: '',
  cv: {
    href: '/documents/Indra_Putra_CV_2026.pdf',
    fileName: 'Indra_Putra_CV_2026.pdf',
  },
} as const

export const mailtoHref = `mailto:${profile.email}?subject=${encodeURIComponent('Hello Indra Putra')}`

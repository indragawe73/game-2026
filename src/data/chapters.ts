export type ChapterId = 'beginning' | 'experience' | 'skills' | 'projects' | 'contact'

export type Chapter = {
  id: ChapterId
  index: number
  nav: string
  title: string
  start: number
  end: number
  focus: number
}

export const CHAPTERS: readonly Chapter[] = [
  {
    id: 'beginning',
    index: 0,
    nav: 'Introduction',
    title: 'Introduction',
    start: 0,
    end: 0.28,
    focus: 0.08,
  },
  {
    id: 'experience',
    index: 1,
    nav: 'Experience',
    title: 'Professional Experience',
    start: 0.28,
    end: 0.48,
    focus: 0.31,
  },
  {
    id: 'skills',
    index: 2,
    nav: 'Skills',
    title: 'Technical Growth',
    start: 0.48,
    end: 0.65,
    focus: 0.55,
  },
  {
    id: 'projects',
    index: 3,
    nav: 'Projects',
    title: 'Selected Projects',
    start: 0.65,
    end: 0.85,
    focus: 0.74,
  },
  {
    id: 'contact',
    index: 4,
    nav: 'Contact',
    title: 'Contact',
    start: 0.85,
    end: 1,
    focus: 0.93,
  },
]

export const getChapterById = (id: string) => CHAPTERS.find((chapter) => chapter.id === id)

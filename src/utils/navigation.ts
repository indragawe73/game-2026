import { getChapterById } from '../data/chapters'
import { journeyRuntime } from '../app/journeyRuntime'
import { experienceScrollFocus } from './progress'

/** The section whose heading has passed the reading line. The last section wins once the page is at the bottom. */
export const chapterIndexFromMarkers = (
  tops: readonly number[],
  viewportHeight: number,
  scrollY: number,
  scrollHeight: number,
) => {
  if (tops.length === 0) return 0
  const remaining = scrollHeight - (scrollY + viewportHeight)
  if (remaining <= 48) return tops.length - 1
  const marker = viewportHeight * 0.34
  let index = 0
  for (let i = 0; i < tops.length; i += 1) {
    if (tops[i] <= marker) index = i
  }
  return index
}

export const getChapterScrollTop = (pageY: number, rootTop: number, rootHeight: number, viewport: number, focus: number) => {
  const distance = Math.max(rootHeight - viewport, 0)
  return pageY + rootTop + focus * distance
}

const SCROLL_TO_DURATION = 1.1

const scrollToY = (top: number, duration: number) => {
  if (journeyRuntime.lenis) journeyRuntime.lenis.scrollTo(top, { duration })
  else window.scrollTo({ top, behavior: 'smooth' })
}

export const scrollToChapter = (id: string) => {
  const chapter = getChapterById(id)
  const node = document.getElementById(id)
  if (!chapter || !node) return
  const top = window.scrollY + node.getBoundingClientRect().top
  if (journeyRuntime.lenis) journeyRuntime.lenis.scrollTo(top, { duration: SCROLL_TO_DURATION })
  else window.scrollTo({ top, behavior: 'smooth' })
}

export const scrollToExperience = (index: number, count: number) => {
  const root = document.getElementById('experience')
  if (!root) return
  const top = getChapterScrollTop(window.scrollY, root.getBoundingClientRect().top, root.offsetHeight, window.innerHeight, experienceScrollFocus(index, count))
  scrollToY(top, SCROLL_TO_DURATION)
}

import { describe, expect, it } from 'vitest'
import { chapterIndexFromMarkers, getChapterScrollTop } from './navigation'

describe('chapter scrolling', () => {
  it('converts a chapter focus into a document scroll offset', () => {
    expect(getChapterScrollTop(0, 0, 5000, 1000, 0)).toBe(0)
    expect(getChapterScrollTop(0, 0, 5000, 1000, 1)).toBe(4000)
    expect(getChapterScrollTop(200, 40, 3000, 800, 0.5)).toBe(200 + 40 + 1100)
  })

  it('keeps the reading line until the page reaches the last section', () => {
    const tops = [-800, -200, 400, 900, 1400]
    expect(chapterIndexFromMarkers(tops, 900, 400, 4000)).toBe(1)
    expect(chapterIndexFromMarkers(tops, 900, 3052, 4000)).toBe(4)
    expect(chapterIndexFromMarkers(tops, 900, 4000, 4000)).toBe(4)
  })
})

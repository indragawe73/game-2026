import { CHAPTERS } from '../../data/chapters'

type Props = {
  activeIndex: number
  onSelect: (id: (typeof CHAPTERS)[number]['id']) => void
}

export const ChapterNavigation = ({ activeIndex, onSelect }: Props) => (
  <nav className="chapter-nav" aria-label="Sections">
    <ol>
      {CHAPTERS.map((chapter) => (
        <li key={chapter.id}>
          <button
            type="button"
            aria-label={`Go to ${chapter.nav}`}
            aria-current={chapter.index === activeIndex ? 'true' : undefined}
            onClick={() => onSelect(chapter.id)}
          />
        </li>
      ))}
    </ol>
  </nav>
)

import { ArrowDown } from 'lucide-react'
import { profile } from '../data/profile'
import { ChapterDescription, ChapterLabel, ChapterTitle } from '../components/TextOverlay/TextOverlay'
import { ChapterFrame } from './ChapterFrame'

type Props = {
  cinematic: boolean
  active: boolean
  hint?: boolean
}

export const HeroChapter = ({ cinematic, active, hint = false }: Props) => (
  <ChapterFrame id="beginning" active={active} cinematic={cinematic}>
    <ChapterLabel title="Introduction" />
    <ChapterTitle as="h1">{profile.name}</ChapterTitle>
    <p className="statement">{profile.title}</p>
    <ChapterDescription>Every great journey begins with curiosity.</ChapterDescription>
    <p className="quiet" style={{ marginTop: 12 }}>
      React.js Developer · React Native Developer
    </p>
    <p className="statement">{profile.tagline}</p>
    <p className="quiet" style={{ marginTop: 8 }}>
      {profile.statement}
    </p>
    {hint ? (
      <p className="scroll-hint">
        <ArrowDown size={16} aria-hidden="true" />
        Scroll
      </p>
    ) : null}
    <p className="sr-only">
      The opening pages are ordinary pages. In Professional Experience, scrolling walks between companies from the top of the scene toward the bottom. The side dots jump to a section.
    </p>
  </ChapterFrame>
)

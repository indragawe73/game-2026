import { ContactChapter } from './ContactChapter'
import { ExperienceChapter } from './ExperienceChapter'
import { HeroChapter } from './HeroChapter'
import { ProjectsChapter } from './ProjectsChapter'
import { SkillsChapter } from './SkillsChapter'

type Props = {
  cinematic: boolean
  activeIndex: number
  experienceIndex: number
}

export const Chapters = ({ cinematic, activeIndex, experienceIndex }: Props) => (
  <>
    <HeroChapter cinematic={cinematic} active={!cinematic || activeIndex === 0} />
    <ExperienceChapter cinematic={cinematic} active={!cinematic || activeIndex === 1} experienceIndex={experienceIndex} />
    <SkillsChapter cinematic={cinematic} active={!cinematic || activeIndex === 2} />
    <ProjectsChapter cinematic={cinematic} active={!cinematic || activeIndex === 3} />
    <ContactChapter cinematic={cinematic} active={!cinematic || activeIndex === 4} />
  </>
)

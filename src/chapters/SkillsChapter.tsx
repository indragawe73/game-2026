import { skillGroups } from '../data/skills'
import { ChapterDescription, ChapterLabel, ChapterTitle, TechnologyTags } from '../components/TextOverlay/TextOverlay'
import { ChapterFrame } from './ChapterFrame'

type Props = {
  cinematic: boolean
  active: boolean
}

export const SkillsChapter = ({ cinematic, active }: Props) => (
  <ChapterFrame id="skills" active={active} cinematic={cinematic}>
    <ChapterLabel title="Technical Growth" />
    <ChapterTitle>Understanding systems, not just writing code.</ChapterTitle>
    {cinematic ? null : (
      <ChapterDescription>A practice centered on component architecture, responsive interfaces, and production frontend work.</ChapterDescription>
    )}
    {skillGroups.map((group) => (
      <div className="skill-block" key={group.id}>
        <div className={cinematic ? 'skill-group is-compact' : 'skill-group'}>
          <h3>{group.title}</h3>
          {cinematic ? null : (
            <p className="quiet" style={{ marginTop: 6 }}>
              {group.description}
            </p>
          )}
          <TechnologyTags items={group.items} />
        </div>
      </div>
    ))}
  </ChapterFrame>
)

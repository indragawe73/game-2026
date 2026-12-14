import { projects } from '../data/projects'
import { ChapterDescription, ChapterLabel, ChapterTitle, ProjectCard } from '../components/TextOverlay/TextOverlay'
import { ChapterFrame } from './ChapterFrame'

type Props = {
  cinematic: boolean
  active: boolean
}

export const ProjectsChapter = ({ cinematic, active }: Props) => (
  <ChapterFrame id="projects" active={active} cinematic={cinematic}>
    <ChapterLabel title="Selected Projects" />
    <ChapterTitle>Ideas become real products.</ChapterTitle>
    {cinematic ? null : <ChapterDescription>Public work and one named product. Nothing here is invented to fill a gap.</ChapterDescription>}
    <div className="project-grid">
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} compact={cinematic} />
      ))}
    </div>
  </ChapterFrame>
)

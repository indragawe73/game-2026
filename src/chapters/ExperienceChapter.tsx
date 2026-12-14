import { useEffect, useState, useSyncExternalStore } from 'react'
import { earlierExperience, featuredExperience, type Experience } from '../data/experience'
import { careerCheckpoints, checkpointLabel } from '../data/checkpoints'
import { ChapterDescription, ChapterLabel, ChapterTitle, TechnologyTags } from '../components/TextOverlay/TextOverlay'
import { useJourney } from '../app/JourneyProvider'
import { getInspectSnapshot, subscribeInspect, toggleInspect } from '../app/journeyRuntime'
import { scrollToExperience } from '../utils/navigation'
import { ChapterFrame } from './ChapterFrame'

type Props = {
  cinematic: boolean
  active: boolean
  experienceIndex: number
  anchored?: boolean
}

const storyCompany = (role: Experience) => (role.id === 'ats' ? 'Bank BTPNS' : role.company)

const shortCompany = (role: Experience) => {
  if (role.id === 'ats') return 'BTPNS'
  if (role.company.startsWith('Orbit-3')) return 'Orbit-3'
  if (role.company.startsWith('Klema')) return 'Klema'
  if (role.company.includes('Blue Bird')) return 'Blue Bird'
  return role.company
}

const companyTitle = (company: string) => {
  const breakAt = company.indexOf(' (')
  if (breakAt === -1) return { name: company, note: null }
  return { name: company.slice(0, breakAt), note: company.slice(breakAt + 1) }
}

const useRoleFade = (index: number, reduced: boolean) => {
  const [shown, setShown] = useState(index)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (index === shown) return
    if (reduced) {
      setShown(index)
      setVisible(true)
      return
    }
    setVisible(false)
    const timer = window.setTimeout(() => {
      setShown(index)
      setVisible(true)
    }, 260)
    return () => window.clearTimeout(timer)
  }, [index, reduced, shown])

  return { shown, visible }
}

const RoleCard = ({ role, highlights }: { role: Experience; highlights: string[] }) => (
  <article className="experience-card">
    <header>
      <h3>{storyCompany(role)}</h3>
      <p className="meta">
        {role.start} – {role.end}
      </p>
    </header>
    <p className="meta" style={{ marginTop: 6 }}>
      {role.role}
      {role.client ? ` · Client: ${role.client}` : ''} · {role.industry}
    </p>
    <p className="quiet" style={{ marginTop: 10 }}>
      {role.summary}
    </p>
    {highlights.length > 0 ? (
      <ul>
        {highlights.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    ) : null}
    <TechnologyTags items={role.technologies} />
  </article>
)

const CinematicExperience = ({ experienceIndex }: { experienceIndex: number }) => {
  const { reducedMotion } = useJourney()
  const { shown, visible } = useRoleFade(experienceIndex, reducedMotion)
  const inspecting = useSyncExternalStore(subscribeInspect, getInspectSnapshot, getInspectSnapshot)
  const checkpoint = careerCheckpoints()[Math.min(shown, careerCheckpoints().length - 1)]
  const role = featuredExperience[Math.min(shown, featuredExperience.length - 1)]
  const title = companyTitle(storyCompany(role))

  return (
    <ChapterFrame active cinematic>
      <div className={`experience-copy${visible ? '' : ' is-leaving'}`} data-stop={shown}>
        <ChapterLabel title="Professional Experience" />
        <p className="career-index">{checkpointLabel(shown)}</p>
        <h2 className="section-line">From learning to building for real businesses.</h2>
        <h3 className="career-title">
          {title.name}
          {title.note ? <span className="career-note">{title.note}</span> : null}
        </h3>
        <p className="lede">{checkpoint.summary}</p>
        <p className="career-facts">
          {checkpoint.role} · {checkpoint.industry}
          {checkpoint.client ? ` · Client: ${checkpoint.client}` : ''}
        </p>
        <p className="career-when">{checkpoint.period}</p>
        <ul className="career-notes">
          {checkpoint.highlights.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="career-stack">{checkpoint.technologies.join(' · ')}</p>
        <button type="button" className="inspect-toggle" aria-pressed={inspecting} onClick={() => toggleInspect()}>
          {inspecting ? 'Return to path' : 'Look closer'}
        </button>
        <nav className="role-index" aria-label="Companies">
          <ol>
            {featuredExperience.map((item, index) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={index === experienceIndex ? 'true' : undefined}
                  aria-label={storyCompany(item)}
                  onClick={() => scrollToExperience(index, featuredExperience.length)}
                >
                  <span className="role-index-no">{String(index + 1).padStart(2, '0')}</span>
                  {shortCompany(item)}
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <p className="quiet earlier-note">Earlier: {earlierExperience.map((item) => item.company).join(' · ')}</p>
      </div>
    </ChapterFrame>
  )
}

export const ExperienceChapter = ({ cinematic, active, experienceIndex, anchored = true }: Props) => {
  if (cinematic) return <CinematicExperience experienceIndex={experienceIndex} />

  return (
    <ChapterFrame id={anchored ? 'experience' : undefined} active={active} cinematic={false}>
      <ChapterLabel title="Professional Experience" />
      <ChapterTitle>From learning to building for real businesses.</ChapterTitle>
      <ChapterDescription>Selected roles from the verified employment history.</ChapterDescription>
      {featuredExperience.map((role) => (
        <RoleCard key={role.id} role={role} highlights={role.highlights} />
      ))}
      <h3 style={{ marginTop: 28 }}>Earlier roles</h3>
      <ul className="earlier-list">
        {earlierExperience.map((role) => (
          <li key={role.id}>
            <strong>{role.company}</strong>
            <span className="meta">
              {' '}
              · {role.role} · {role.start} – {role.end}
            </span>
            <p className="quiet">{role.summary}</p>
          </li>
        ))}
      </ul>
    </ChapterFrame>
  )
}

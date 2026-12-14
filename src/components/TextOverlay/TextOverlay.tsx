import type { ReactNode } from 'react'
import type { Project } from '../../data/projects'

export const ChapterLabel = ({ title }: { title: string }) => <p className="kicker">{title}</p>

export const ChapterTitle = ({ as = 'h2', children }: { as?: 'h1' | 'h2'; children: ReactNode }) => {
  const Tag = as
  return <Tag>{children}</Tag>
}

export const ChapterDescription = ({ children }: { children: ReactNode }) => <p className="lede">{children}</p>

export const TechnologyTags = ({ items }: { items: readonly string[] }) => {
  if (items.length === 0) return null
  return (
    <ul className="tags" aria-label="Technologies">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

export const ExternalLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
)

export const ProjectCard = ({ project, compact = false }: { project: Project; compact?: boolean }) => (
  <article className={compact ? 'project-card is-compact' : 'project-card'}>
    <header>
      <h3>{project.name}</h3>
      {project.live ? <ExternalLink href={project.live}>Live site</ExternalLink> : <span className="meta">Private release</span>}
    </header>
    <p className="quiet" style={{ marginTop: 8 }}>
      {project.description}
    </p>
    {compact ? null : (
      <p className="meta" style={{ marginTop: 8 }}>
        {project.role}
        {project.contribution ? ` · ${project.contribution}` : ''}
      </p>
    )}
    <TechnologyTags items={project.technologies} />
    {project.github ? (
      <p style={{ marginTop: 8 }}>
        <ExternalLink href={project.github}>GitHub</ExternalLink>
      </p>
    ) : null}
  </article>
)

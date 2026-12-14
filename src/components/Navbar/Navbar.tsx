import { ArrowDown, BookOpen, Link, Mail } from 'lucide-react'
import { profile, mailtoHref } from '../../data/profile'
import { CVButton } from '../DownloadCV/CVButton'
import { ExternalLink } from '../TextOverlay/TextOverlay'

type Props = {
  documentMode: boolean
  webgl: boolean
  onToggleMode: () => void
  onSkip: () => void
  onHome: () => void
}

export const Navbar = ({ documentMode, webgl, onToggleMode, onSkip, onHome }: Props) => (
  <header className="nav">
    <a
      className="brand"
      href="#beginning"
      onClick={(event) => {
        event.preventDefault()
        onHome()
      }}
    >
      <span>{profile.name}</span>
      <small>The Journey</small>
    </a>
    <nav className="nav-actions" aria-label="Primary">
      {webgl ? (
        <button type="button" onClick={onToggleMode} aria-pressed={documentMode}>
          <BookOpen size={16} aria-hidden="true" />
          <span className="nav-label">{documentMode ? 'Watch journey' : 'Read as page'}</span>
        </button>
      ) : null}
      <button type="button" onClick={onSkip}>
        <ArrowDown size={16} aria-hidden="true" />
        <span className="nav-label">Skip to contact</span>
      </button>
      <CVButton />
      <ExternalLink href={profile.linkedin}>
        <Link size={16} aria-hidden="true" />
        <span className="nav-label">LinkedIn</span>
      </ExternalLink>
      <a href={mailtoHref}>
        <Mail size={16} aria-hidden="true" />
        <span className="nav-label">Email</span>
      </a>
      {profile.github ? (
        <ExternalLink href={profile.github}>
          <span>GitHub</span>
        </ExternalLink>
      ) : null}
    </nav>
  </header>
)

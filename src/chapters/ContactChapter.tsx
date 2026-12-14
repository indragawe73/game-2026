import { Link, Mail, Phone } from 'lucide-react'
import { mailtoHref, profile } from '../data/profile'
import { CVButton } from '../components/DownloadCV/CVButton'
import { ChapterDescription, ChapterLabel, ChapterTitle, ExternalLink } from '../components/TextOverlay/TextOverlay'
import { ChapterFrame } from './ChapterFrame'

type Props = {
  cinematic: boolean
  active: boolean
}

export const ContactChapter = ({ cinematic, active }: Props) => (
  <ChapterFrame id="contact" active={active} cinematic={cinematic}>
    <ChapterLabel title="Contact" />
    <ChapterTitle>Still learning. Still building. Still evolving.</ChapterTitle>
    <ChapterDescription>
      I&apos;m always interested in meaningful challenges, collaboration, and opportunities to build better digital experiences.
    </ChapterDescription>
    <div className="link-row">
      <a className="cv-button" href={mailtoHref}>
        <Mail size={16} aria-hidden="true" />
        Start a conversation
      </a>
      <CVButton />
      <ExternalLink href={profile.linkedin}>
        <Link size={16} aria-hidden="true" /> LinkedIn
      </ExternalLink>
      <a href={`tel:${profile.phone}`}>
        <Phone size={16} aria-hidden="true" /> {profile.phoneDisplay}
      </a>
      {profile.github ? <ExternalLink href={profile.github}>GitHub</ExternalLink> : null}
    </div>
  </ChapterFrame>
)

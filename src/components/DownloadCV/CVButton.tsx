import { Download } from 'lucide-react'
import { profile } from '../../data/profile'

type Props = {
  className?: string
}

export const CVButton = ({ className = '' }: Props) => (
  <a className={`cv-button ${className}`.trim()} href={profile.cv.href} download={profile.cv.fileName}>
    <Download size={16} aria-hidden="true" />
    <span>Download CV</span>
  </a>
)

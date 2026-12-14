import type { ReactNode } from 'react'

type Props = {
  id?: string
  active: boolean
  cinematic: boolean
  children: ReactNode
}

export const ChapterFrame = ({ id, active, cinematic, children }: Props) => (
  <section
    id={id}
    className={cinematic ? `chapter${active ? ' is-active' : ''}` : 'chapter chapter--doc'}
    aria-hidden={cinematic && !active ? true : undefined}
    inert={cinematic && !active ? true : undefined}
  >
    {children}
  </section>
)

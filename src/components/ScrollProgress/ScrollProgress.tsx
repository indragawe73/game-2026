import { useEffect, useRef } from 'react'
import { journeyRuntime } from '../../app/journeyRuntime'

type Props = {
  valueNow: number
  label: string
}

export const ScrollProgress = ({ valueNow, label }: Props) => {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    journeyRuntime.progressBar = ref.current
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max <= 0 ? 0 : window.scrollY / max
      if (ref.current) ref.current.style.transform = `scaleX(${progress})`
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (journeyRuntime.progressBar === ref.current) journeyRuntime.progressBar = null
    }
  }, [])

  return (
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={valueNow} aria-valuetext={label}>
      <span ref={ref} className="progress-fill" />
    </div>
  )
}

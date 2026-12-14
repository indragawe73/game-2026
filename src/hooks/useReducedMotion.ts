import { useEffect, useState } from 'react'

const query = '(prefers-reduced-motion: reduce)'

const getMatch = () => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia(query).matches
}

export const useReducedMotion = () => {
  const [reduced, setReduced] = useState(getMatch)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const media = window.matchMedia(query)
    const onChange = () => setReduced(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return reduced
}

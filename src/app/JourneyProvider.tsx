import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { CHAPTERS } from '../data/chapters'
import { useMasterTimeline } from '../hooks/useMasterTimeline'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { getJourneySnapshot, subscribeJourney } from './journeyRuntime'
import { chapterIndexFromMarkers } from '../utils/navigation'
import { detectWebGL, getQualityProfile, type QualityProfile } from '../utils/performance'

type JourneyContextValue = {
  documentMode: boolean
  webgl: boolean
  reducedMotion: boolean
  quality: QualityProfile
  chapterIndex: number
  experienceIndex: number
  canvasReady: boolean
  setCanvasReady: (ready: boolean) => void
  setDocumentMode: (value: boolean) => void
}

const JourneyContext = createContext<JourneyContextValue | null>(null)

export const useJourney = () => {
  const value = useContext(JourneyContext)
  if (!value) throw new Error('useJourney must be used within JourneyProvider')
  return value
}

const readReduced = () => {
  if (typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export const JourneyProvider = ({ children }: { children: ReactNode }) => {
  const reducedMotion = useReducedMotion()
  const webgl = useMemo(() => detectWebGL(), [])
  const [documentMode, setDocumentModeState] = useState(() => !detectWebGL() || readReduced())
  const [canvasReady, setCanvasReady] = useState(() => !detectWebGL() || readReduced())
  const [docChapter, setDocChapter] = useState(0)
  const [width, setWidth] = useState(() => window.innerWidth)
  const experienceFromScroll = useSyncExternalStore(subscribeJourney, getJourneySnapshot, getJourneySnapshot)

  useMasterTimeline(documentMode)

  useEffect(() => {
    if (reducedMotion) setDocumentModeState(true)
  }, [reducedMotion])

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const update = () => {
      const root = document.documentElement
      const tops = CHAPTERS.map((chapter) => document.getElementById(chapter.id)?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY)
      setDocChapter(chapterIndexFromMarkers(tops, window.innerHeight, window.scrollY, root.scrollHeight))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [documentMode])

  const setDocumentMode = (value: boolean) => {
    if (!value && !webgl) return
    if (!value) setCanvasReady(false)
    setDocumentModeState(value)
    window.scrollTo(0, 0)
  }

  const quality = useMemo(() => getQualityProfile(width, reducedMotion), [width, reducedMotion])

  const value = useMemo<JourneyContextValue>(
    () => ({
      documentMode,
      webgl,
      reducedMotion,
      quality,
      chapterIndex: docChapter,
      experienceIndex: documentMode ? 0 : experienceFromScroll,
      canvasReady,
      setCanvasReady,
      setDocumentMode,
    }),
    [documentMode, webgl, reducedMotion, quality, docChapter, experienceFromScroll, canvasReady],
  )

  return <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>
}

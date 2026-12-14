import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { CanvasBoundary } from './CanvasBoundary'

const GameCanvas = lazy(() => import('../game/GameCanvas').then((module) => ({ default: module.GameCanvas })))
import { GameHud } from '../game/GameHud'
import { assetLoad, subscribeAssetLoad } from '../game/assetLoad'
import { getGameUi, setReadMode, subscribeGame, ui } from '../game/runtime'
import { detectWebGL } from '../utils/performance'
import { input } from '../game/runtime'

const useGameUi = () => {
  const [, setTick] = useState(0)
  useEffect(() => subscribeGame(() => setTick((value) => value + 1)), [])
  return getGameUi()
}

export const App = () => {
  const webgl = useMemo(() => detectWebGL(), [])
  const reduced = useMemo(() => {
    if (typeof window.matchMedia !== 'function') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])
  const state = useGameUi()
  const [ready, setReady] = useState(!webgl)
  const [width, setWidth] = useState(() => window.innerWidth)
  const [loadTick, setLoadTick] = useState(0)
  const drag = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => subscribeAssetLoad(() => setLoadTick((value) => value + 1)), [])

  useEffect(() => {
    if (reduced) setReadMode(true)
  }, [reduced])

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const low = state.lowQuality || width < 768
  const showGame = webgl && !state.readMode

  return (
    <div
      className="game-root"
      onPointerDown={(event) => {
        if (!ui.started || event.button !== 0) return
        const target = event.target as HTMLElement
        if (target.closest('button, a, input, .menu-panel, .map-overlay, .checkpoint-card, .touch-pad, .start-hit')) return
        drag.current = { x: event.clientX, y: event.clientY }
      }}
      onPointerMove={(event) => {
        if (!ui.started || !drag.current) return
        input.orbitYaw += (event.clientX - drag.current.x) * 0.005
        input.orbitPitch = Math.max(-0.45, Math.min(0.55, input.orbitPitch + (event.clientY - drag.current.y) * 0.004))
        drag.current = { x: event.clientX, y: event.clientY }
      }}
      onPointerUp={() => {
        drag.current = null
      }}
      onPointerCancel={() => {
        drag.current = null
      }}
      onWheel={(event) => {
        if (!ui.started) return
        input.zoom = Math.max(0.72, Math.min(1.7, input.zoom + event.deltaY * 0.001))
      }}
    >
      {showGame ? (
        <div className="canvas-shell" aria-hidden="true">
          <CanvasBoundary onError={() => setReadMode(true)}>
            <Suspense fallback={null}>
              <GameCanvas low={low} shadows={!low && width >= 900} onReady={() => setReady(true)} />
            </Suspense>
          </CanvasBoundary>
        </div>
      ) : null}
      {showGame && !ready ? (
        <div className="boot" role="status" aria-live="polite">
          <p>Indra Putra</p>
          {assetLoad.error ? (
            <p>The island could not finish loading. Open Read CV for the career details.</p>
          ) : (
            <p>
              Loading the island
              {assetLoad.total > 0 ? ` · ${assetLoad.loaded} / ${assetLoad.total}` : ''}
            </p>
          )}
          <span hidden>{loadTick}</span>
        </div>
      ) : null}
      <GameHud webgl={webgl} />
      {showGame ? <p className="sr-only">Drive with WASD or the arrow keys. Press M to open the map and jump to a CV checkpoint.</p> : null}
      <span hidden>{ui.started ? 'driving' : 'idle'}</span>
    </div>
  )
}

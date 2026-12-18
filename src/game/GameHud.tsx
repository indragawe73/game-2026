import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { checkpoints } from './checkpoints'
import { profile } from '../data/profile'
import { allExperience } from '../data/experience'
import { projects } from '../data/projects'
import { skillGroups } from '../data/skills'
import {
  closePanel,
  getGameUi,
  resetProps,
  respawn,
  setLowQuality,
  setMapOpen,
  setMenuOpen,
  setMuted,
  setReadMode,
  startGame,
  subscribeGame,
  teleportTo,
  touch,
  ui,
  vehicle,
} from './runtime'
import { playBootBeep, unlockAudio } from './audio'

const useGameUi = () => {
  const [, setTick] = useState(0)
  useEffect(() => subscribeGame(() => setTick((value) => value + 1)), [])
  return getGameUi()
}

/** Hold-to-drive buttons: capture pointer so mobile finger-slide does not cancel Boost. */
const holdFlag =
  (key: 'boost' | 'brake' | 'jump') =>
  (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    touch[key] = true
  }

const releaseFlag = (key: 'boost' | 'brake' | 'jump') => () => {
  touch[key] = false
}

const holdAxis =
  (axis: 'btnThrottle' | 'btnSteer', value: number) =>
  (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    touch[axis] = value
  }

const releaseAxis = (axis: 'btnThrottle' | 'btnSteer') => () => {
  touch[axis] = 0
}

const mapPoint = (x: number, z: number) => ({
  left: `${((x + 82) / 164) * 100}%`,
  top: `${((z + 76) / 152) * 100}%`,
})

export const ReadCv = () => (
  <main className="read-cv" data-testid="document-layout">
    <h1>Indra Putra</h1>
    <p>Frontend Developer</p>
    <p>
      Experienced Front-End Developer with 7+ years in building scalable web and mobile applications using React and React Native.
    </p>
    <p>
      <a href={profile.cv.href} download={profile.cv.fileName}>
        Download CV
      </a>
      {' · '}
      <a href={profile.linkedin}>LinkedIn</a>
      {' · '}
      <a href={`mailto:${profile.email}`}>{profile.email}</a>
      {' · '}
      <a href={`tel:${profile.phone}`}>{profile.phoneDisplay}</a>
    </p>
    <h2>Experience</h2>
    {allExperience.map((role) => (
      <article key={role.id}>
        <h3>{role.company}</h3>
        <p>
          {role.role}
          {role.client ? ` · ${role.client}` : ''} · {role.start} – {role.end}
          {role.industry ? ` · ${role.industry}` : ''}
        </p>
        <p>{role.summary}</p>
        <ul>
          {role.highlights.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </article>
    ))}
    <h2>Skills</h2>
    {skillGroups.map((group) => (
      <section key={group.id}>
        <h3>{group.title}</h3>
        <p>{group.items.join(' · ')}</p>
      </section>
    ))}
    <h2>Projects</h2>
    {projects.map((project) => (
      <article key={project.id}>
        <h3>{project.name}</h3>
        <p>{project.description}</p>
        {project.live ? (
          <a href={project.live} target="_blank" rel="noreferrer">
            {project.name}
          </a>
        ) : null}
      </article>
    ))}
    <h2>Contact</h2>
    <p id="contact">Still learning. Still building. Still evolving.</p>
    <button type="button" onClick={() => setReadMode(false)}>
      Back to driving
    </button>
  </main>
)

export const GameHud = ({ webgl, bootReady = true }: { webgl: boolean; bootReady?: boolean }) => {
  const state = useGameUi()
  const stick = useRef<HTMLDivElement>(null)
  const active = checkpoints.find((item) => item.id === state.activeId) ?? null
  const [car, setCar] = useState({ x: vehicle.x, z: vehicle.z })
  const [portrait, setPortrait] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(orientation: portrait) and (pointer: coarse)').matches : false,
  )
  const [rotateDismissed, setRotateDismissed] = useState(false)

  useEffect(() => {
    if (!state.mapOpen) return
    setCar({ x: vehicle.x, z: vehicle.z })
    const id = window.setInterval(() => setCar({ x: vehicle.x, z: vehicle.z }), 120)
    return () => window.clearInterval(id)
  }, [state.mapOpen])

  useEffect(() => {
    if (!(state.mapOpen || state.menuOpen)) return
    touch.throttle = 0
    touch.steer = 0
    touch.btnThrottle = 0
    touch.btnSteer = 0
    touch.boost = false
    touch.brake = false
    touch.jump = false
  }, [state.mapOpen, state.menuOpen])

  useEffect(() => {
    const query = window.matchMedia('(orientation: portrait) and (pointer: coarse)')
    const sync = () => setPortrait(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || !ui.started) return
      if (event.code === 'KeyM') setMapOpen(!ui.mapOpen)
      if (event.code === 'KeyL') setMuted(!ui.muted)
      if (event.code === 'KeyR') respawn()
      if (event.code === 'Escape') {
        setMapOpen(false)
        setMenuOpen(false)
        closePanel()
      }
      if (event.code === 'Enter' && ui.activeId) closePanel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const onStick = (event: ReactPointerEvent<HTMLDivElement>) => {
    const node = stick.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const dx = (event.clientX - rect.left) / rect.width - 0.5
    const dy = (event.clientY - rect.top) / rect.height - 0.5
    touch.steer = Math.max(-1, Math.min(1, -dx * 2.2))
    touch.throttle = Math.max(-1, Math.min(1, -dy * 2.2))
  }

  const clearStick = () => {
    touch.steer = 0
    touch.throttle = 0
  }

  const controlsLocked = state.mapOpen || state.menuOpen

  if (!webgl || state.readMode) {
    return (
      <>
        {!webgl ? (
          <p className="fallback-note" data-testid="fallback-note">
            Interactive 3D is unavailable in this browser. The full journey is written below.
          </p>
        ) : null}
        <ReadCv />
      </>
    )
  }

  if (!state.started) {
    if (!bootReady) return null
    return (
      <div className="hud">
        <button
          type="button"
          className="start-hit"
          onClick={() => {
            unlockAudio()
            playBootBeep()
            startGame()
          }}
        >
          <span className="start-cover">
            <span className="start-badge">Portfolio Island</span>
            <strong>Indra Putra</strong>
            <em>Front-End Developer</em>
            <span className="start-cta">Click to start</span>
            <small>Drive the island · Visit career checkpoints · Explore the 2026 CV</small>
          </span>
        </button>
      </div>
    )
  }

  return (
    <div className={`hud${portrait ? ' hud--portrait' : ' hud--landscape'}`}>
      {portrait && !rotateDismissed ? (
        <div className="rotate-hint" role="status">
          <p>Putar HP ke landscape biar kontrolnya seperti main game.</p>
          <button type="button" onClick={() => setRotateDismissed(true)}>
            Lanjut portrait
          </button>
        </div>
      ) : null}

      <header className="hud-top">
        <button type="button" className="hud-btn" onClick={() => setMenuOpen(!state.menuOpen)}>
          Menu
        </button>
        <div>
          <h1>Indra Putra</h1>
          <p>
            {state.visited.length} / {checkpoints.length} checkpoints
          </p>
        </div>
        <button type="button" className="hud-btn" onClick={() => setReadMode(true)}>
          Read CV
        </button>
      </header>

      <p className="controls-hint">WASD drive · Shift boost · Space jump/honk · Right-click honk · M map · R respawn</p>

      {state.toast ? <p className="toast">{state.toast}</p> : null}

      {active ? (
        <aside key={active.id} className="checkpoint-card" aria-live="polite">
          <p className="kicker">{active.kicker}</p>
          <h2>{active.title}</h2>
          {active.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {active.tags.length ? <p className="tags">{active.tags.join(' · ')}</p> : null}
          <div className="card-links">
            {active.links.map((link) => (
              <a key={link.href + link.label} href={link.href} target={link.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
                {link.label}
              </a>
            ))}
            <button type="button" onClick={() => closePanel()}>
              Close
            </button>
          </div>
        </aside>
      ) : null}

      {state.menuOpen ? (
        <aside className="menu-panel">
          <h2>Welcome</h2>
          <p>
            This is Indra Putra&apos;s portfolio. Drive around to visit career checkpoints taken from the 2026 CV.
          </p>
          <ul className="menu-list">
            {checkpoints.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => teleportTo(item.id)}>
                  {item.title}
                </button>
              </li>
            ))}
          </ul>
          <div className="menu-actions">
            <button
              type="button"
              onClick={() => {
                const next = !state.muted
                setMuted(next)
                if (!next) {
                  unlockAudio()
                  playBootBeep()
                }
              }}
            >
              {state.muted ? 'Unmute' : 'Mute'}
            </button>
            <button type="button" onClick={() => setLowQuality(!state.lowQuality)}>
              {state.lowQuality ? 'Quality: low' : 'Quality: high'}
            </button>
            <button type="button" onClick={() => respawn()}>
              Respawn
            </button>
            <button type="button" onClick={() => resetProps()}>
              Reset
            </button>
            <button type="button" onClick={() => setMenuOpen(false)}>
              Close
            </button>
          </div>
        </aside>
      ) : null}

      <button
        type="button"
        className="map-btn map-btn--desktop"
        aria-label="Open map"
        onClick={() => setMapOpen(!state.mapOpen)}
      >
        Map
      </button>

      {state.mapOpen ? (
        <div
          className="map-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Island map"
          onClick={() => setMapOpen(false)}
        >
          <div
            className="map-board"
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <div className="map-board-top">
              <h2>Map</h2>
              <button type="button" className="map-close" onClick={() => setMapOpen(false)}>
                Close
              </button>
            </div>
            <div className="map-surface">
              {checkpoints.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={state.visited.includes(item.id) ? 'map-pin visited' : 'map-pin'}
                  style={mapPoint(item.x, item.z)}
                  aria-label={item.title}
                  title={item.title}
                  onClick={() => teleportTo(item.id)}
                />
              ))}
              <span className="map-car" style={mapPoint(car.x, car.z)} />
            </div>
            <button type="button" className="map-close-wide" onClick={() => setMapOpen(false)}>
              Close map
            </button>
          </div>
        </div>
      ) : null}

      {!controlsLocked ? (
        <div className="touch-pad">
          <div className="touch-drive">
            <div
              ref={stick}
              className="stick"
              onPointerDown={(event) => {
                event.preventDefault()
                event.currentTarget.setPointerCapture(event.pointerId)
                onStick(event)
              }}
              onPointerMove={(event) => {
                if (event.buttons || event.pressure > 0) onStick(event)
              }}
              onPointerUp={clearStick}
              onPointerCancel={clearStick}
            />
            <div className="touch-dpad" aria-label="Drive pad">
              <button
                type="button"
                className="dpad-up"
                aria-label="Forward"
                onPointerDown={holdAxis('btnThrottle', 1)}
                onPointerUp={releaseAxis('btnThrottle')}
                onPointerCancel={releaseAxis('btnThrottle')}
              >
                ▲
              </button>
              <button
                type="button"
                className="dpad-left"
                aria-label="Left"
                onPointerDown={holdAxis('btnSteer', 1)}
                onPointerUp={releaseAxis('btnSteer')}
                onPointerCancel={releaseAxis('btnSteer')}
              >
                ◀
              </button>
              <button
                type="button"
                className="dpad-right"
                aria-label="Right"
                onPointerDown={holdAxis('btnSteer', -1)}
                onPointerUp={releaseAxis('btnSteer')}
                onPointerCancel={releaseAxis('btnSteer')}
              >
                ▶
              </button>
              <button
                type="button"
                className="dpad-down"
                aria-label="Reverse"
                onPointerDown={holdAxis('btnThrottle', -1)}
                onPointerUp={releaseAxis('btnThrottle')}
                onPointerCancel={releaseAxis('btnThrottle')}
              >
                ▼
              </button>
            </div>
          </div>
          <div className="touch-actions">
            <button
              type="button"
              className="touch-boost"
              onPointerDown={holdFlag('boost')}
              onPointerUp={releaseFlag('boost')}
              onPointerCancel={releaseFlag('boost')}
            >
              Boost
            </button>
            <button
              type="button"
              onPointerDown={holdFlag('brake')}
              onPointerUp={releaseFlag('brake')}
              onPointerCancel={releaseFlag('brake')}
            >
              Brake
            </button>
            <button
              type="button"
              onPointerDown={holdFlag('jump')}
              onPointerUp={releaseFlag('jump')}
              onPointerCancel={releaseFlag('jump')}
            >
              Jump
            </button>
            <button type="button" className="touch-map" onClick={() => setMapOpen(true)}>
              Map
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

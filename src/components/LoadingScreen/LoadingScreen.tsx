type Props = {
  loaded: number
  total: number
  error?: string
}

export const LoadingScreen = ({ loaded, total, error }: Props) => {
  const percent = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0
  const indeterminate = total <= 0 && !error

  return (
    <div className="boot" role="status" aria-live="polite" aria-busy={!error}>
      <div className="boot-stage" aria-hidden="true" />
      <div className="start-cover boot-cover">
        <span className="start-badge">Portfolio Island</span>
        <strong>Indra Putra</strong>
        <em>Front-End Developer</em>

        {error ? (
          <>
            <p className="boot-status">Island failed to load</p>
            <small>Open Read CV for the career details, or refresh to try again.</small>
          </>
        ) : (
          <>
            <div className="boot-cta" aria-hidden="true">
              <span className="boot-cta-label">
                Loading
                <span className="boot-dots">
                  <i />
                  <i />
                  <i />
                </span>
              </span>
            </div>

            <div
              className={`boot-meter${indeterminate ? ' boot-meter--pulse' : ''}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={indeterminate ? undefined : percent}
              role="progressbar"
            >
              <span
                className="boot-meter-fill"
                style={indeterminate ? undefined : { width: `${percent}%` }}
              />
            </div>

            <p className="boot-status">
              {indeterminate
                ? 'Preparing the island…'
                : `${percent}% · ${loaded} / ${total} assets`}
            </p>
            <small>Drive the island · Visit career checkpoints · Explore the 2026 CV</small>
          </>
        )}
      </div>
    </div>
  )
}

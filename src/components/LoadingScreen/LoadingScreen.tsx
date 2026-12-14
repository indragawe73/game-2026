type Props = {
  onSkip: () => void
}

export const LoadingScreen = ({ onSkip }: Props) => (
  <div className="loader" role="status" aria-live="polite" aria-busy="true">
    <div>
      <p className="kicker">Indra Putra</p>
      <p className="lede">Preparing the journey</p>
      <button type="button" onClick={onSkip}>
        Read as page instead
      </button>
    </div>
  </div>
)

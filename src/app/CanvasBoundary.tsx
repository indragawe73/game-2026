import { Component, type ReactNode } from 'react'

type Props = {
  children: ReactNode
  onError: () => void
}

type State = {
  failed: boolean
}

export class CanvasBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error) {
    console.error('3D scene failed', error)
    this.props.onError()
  }

  render() {
    if (this.state.failed) return null
    return this.props.children
  }
}

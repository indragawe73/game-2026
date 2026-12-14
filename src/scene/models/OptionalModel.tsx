import { Component, Suspense, lazy, type ReactNode } from 'react'
import type { GltfModelProps } from './GltfModel'
import { modelUrl, type ModelSlot } from './modelAssets'

const GltfModel = lazy(() => import('./GltfModel'))

type BoundaryProps = { fallback: ReactNode; children: ReactNode }

export class ModelBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.warn('A GLB model failed to load. The built-in model is shown instead.', error)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

type Props = GltfModelProps & {
  slot: ModelSlot
  /** Shown while the GLB loads, when it fails, and when the file is not in `src/assets/models`. */
  fallback: ReactNode
}

export const OptionalModel = ({ slot, fallback, ...model }: Props) => {
  const url = modelUrl(slot)
  if (!url) return <>{fallback}</>
  return (
    <ModelBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GltfModel url={url} {...model} />
      </Suspense>
    </ModelBoundary>
  )
}

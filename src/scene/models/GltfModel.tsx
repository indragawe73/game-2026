import { useFrame, useLoader } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { AnimationMixer, LoopRepeat, type AnimationAction, type Object3D } from 'three'
import { journeyRuntime } from '../../app/journeyRuntime'
import { experienceStageVisible } from '../stageVisibility'
import { extendLoader, GLTFLoader } from './gltfLoader'
import { prepareModel } from './prepareModel'

export type GltfModelProps = {
  shadows: boolean
  /** Loop every clip. Ignored for the clips a `stride` blend controls. */
  animate: boolean
  /** 0 = standing, 1 = walking. Blends clips named `Walk` and `Idle`. */
  stride?: () => number
  /** Receives the prepared scene after mount and `null` before unmount. */
  onScene?: (scene: Object3D | null) => void
}

type Blend = {
  actions: AnimationAction[]
  walk: AnimationAction | null
  idle: AnimationAction | null
}

const GltfModel = ({ url, shadows, animate, stride, onScene }: GltfModelProps & { url: string }) => {
  const gltf = useLoader(GLTFLoader, url, extendLoader)
  const scene = useMemo(() => prepareModel(gltf.scene, shadows), [gltf.scene, shadows])
  const mixer = useMemo(() => new AnimationMixer(scene), [scene])
  const blend = useRef<Blend>({ actions: [], walk: null, idle: null })

  useLayoutEffect(() => {
    if (!onScene) return
    onScene(scene)
    journeyRuntime.invalidate?.()
    return () => onScene(null)
  }, [onScene, scene])

  useEffect(() => {
    const actions = gltf.animations.map((clip) => mixer.clipAction(clip))
    const walk = stride ? (actions.find((action) => /walk/i.test(action.getClip().name)) ?? null) : null
    const idle = walk ? (actions.find((action) => /idle/i.test(action.getClip().name)) ?? null) : null
    for (const action of actions) {
      if (walk && action !== walk && action !== idle) continue
      action.setLoop(LoopRepeat, Infinity).play()
    }
    blend.current = { actions, walk, idle }
    journeyRuntime.invalidate?.()
    return () => {
      mixer.stopAllAction()
      mixer.uncacheRoot(scene)
    }
  }, [gltf.animations, mixer, scene, stride])

  useFrame((_, delta) => {
    const { actions, walk, idle } = blend.current
    if (!actions.length || !experienceStageVisible()) return
    if (walk && stride) {
      const weight = stride()
      walk.setEffectiveWeight(weight)
      idle?.setEffectiveWeight(1 - weight)
      if (!idle && weight < 0.02) return
    } else if (!animate) {
      return
    }
    mixer.update(Math.min(delta, 0.05))
    journeyRuntime.invalidate?.()
  })

  return <primitive object={scene} />
}

export default GltfModel

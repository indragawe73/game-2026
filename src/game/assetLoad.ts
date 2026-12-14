import { DefaultLoadingManager } from 'three'

type Listener = () => void

const listeners = new Set<Listener>()

export const assetLoad = {
  started: false,
  finished: false,
  loaded: 0,
  total: 0,
  error: '',
}

const notify = () => {
  listeners.forEach((listener) => listener())
}

DefaultLoadingManager.onStart = (_url, loaded, total) => {
  assetLoad.started = true
  assetLoad.finished = false
  assetLoad.loaded = loaded
  assetLoad.total = total
  notify()
}

DefaultLoadingManager.onProgress = (_url, loaded, total) => {
  assetLoad.started = true
  assetLoad.loaded = loaded
  assetLoad.total = total
  notify()
}

DefaultLoadingManager.onLoad = () => {
  assetLoad.finished = true
  assetLoad.loaded = assetLoad.total
  notify()
}

DefaultLoadingManager.onError = (url) => {
  assetLoad.error = url
  notify()
}

export const subscribeAssetLoad = (listener: Listener) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

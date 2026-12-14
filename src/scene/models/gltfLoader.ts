import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

let draco: DRACOLoader | null = null

/** Pass as the `useLoader` extension so Draco and Meshopt compressed files decode. */
export const extendLoader = (loader: GLTFLoader) => {
  draco ??= new DRACOLoader()
  loader.setDRACOLoader(draco)
  loader.setMeshoptDecoder(MeshoptDecoder)
}

export { GLTFLoader }

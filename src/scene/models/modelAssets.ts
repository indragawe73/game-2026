export type ModelSlot = 'character' | 'orbit' | 'klema' | 'ats' | 'bluebird' | 'nature' | 'mountain' | 'lamp' | 'taxi' | 'atm'

const files = import.meta.glob('../../assets/models/*.glb', {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** URL of `src/assets/models/<slot>.glb`, or null when that file is not in the build. */
export const modelUrl = (slot: ModelSlot): string | null => files[`../../assets/models/${slot}.glb`] ?? null

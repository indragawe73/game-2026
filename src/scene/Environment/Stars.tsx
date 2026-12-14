import { useMemo } from 'react'
import { mulberry32 } from '../../utils/random'

type Props = {
  count: number
}

export const Stars = ({ count }: Props) => {
  const positions = useMemo(() => {
    const random = mulberry32(11)
    const values = new Float32Array(count * 3)
    for (let index = 0; index < count; index += 1) {
      values[index * 3] = (random() - 0.5) * 130
      values[index * 3 + 1] = 10 + random() * 32
      values[index * 3 + 2] = (random() - 0.2) * 130
    }
    return values
  }, [count])

  if (count === 0) return null

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#ffefcd" size={0.08} sizeAttenuation transparent opacity={0.75} depthWrite={false} />
    </points>
  )
}

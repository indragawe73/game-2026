import { readFileSync, writeFileSync } from 'node:fs'
import { Matrix3, Mesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const source = 'C:/Users/ASUS/Downloads/taxi.glb'
const target = 'public/models/taxi.glb'

const data = readFileSync(source)
const loader = new GLTFLoader()
const gltf = await loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
gltf.scene.updateMatrixWorld(true)

const positions = []
const normals = []
const colors = []
const indices = []
let vertexBase = 0
const point = new Vector3()
const normal = new Vector3()
const normalMatrix = new Matrix3()

gltf.scene.traverse((node) => {
  if (!(node instanceof Mesh)) return
  const geometry = node.geometry
  const position = geometry.getAttribute('position')
  const normalAttr = geometry.getAttribute('normal')
  const material = Array.isArray(node.material) ? node.material[0] : node.material
  const color = material.color
  normalMatrix.getNormalMatrix(node.matrixWorld)

  for (let i = 0; i < position.count; i += 1) {
    point.fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld)
    positions.push(point.x, point.y, point.z)
    if (normalAttr) {
      normal.fromBufferAttribute(normalAttr, i).applyMatrix3(normalMatrix).normalize()
      normals.push(normal.x, normal.y, normal.z)
    } else {
      normals.push(0, 1, 0)
    }
    colors.push(color.r, color.g, color.b)
  }
  if (geometry.index) {
    for (let i = 0; i < geometry.index.count; i += 1) indices.push(vertexBase + geometry.index.getX(i))
  } else {
    for (let i = 0; i < position.count; i += 1) indices.push(vertexBase + i)
  }
  vertexBase += position.count
})

const positionArray = new Float32Array(positions)
const normalArray = new Float32Array(normals)
const colorArray = new Float32Array(colors)
const indexArray = vertexBase > 65535 ? new Uint32Array(indices) : new Uint16Array(indices)

const min = [Infinity, Infinity, Infinity]
const max = [-Infinity, -Infinity, -Infinity]
for (let i = 0; i < positionArray.length; i += 3) {
  for (let axis = 0; axis < 3; axis += 1) {
    const value = positionArray[i + axis]
    if (value < min[axis]) min[axis] = value
    if (value > max[axis]) max[axis] = value
  }
}

const align = (length) => (4 - (length % 4)) % 4
const parts = [positionArray, normalArray, colorArray, indexArray]
const offsets = []
let binLength = 0
for (const part of parts) {
  binLength += align(binLength)
  offsets.push(binLength)
  binLength += part.byteLength
}
binLength += align(binLength)
const binary = Buffer.alloc(binLength)
parts.forEach((part, index) => {
  Buffer.from(part.buffer, part.byteOffset, part.byteLength).copy(binary, offsets[index])
})

const document = {
  asset: { version: '2.0', generator: 'taxi-merge' },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0, name: 'taxi' }],
  meshes: [
    {
      name: 'taxi',
      primitives: [
        {
          attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 },
          indices: 3,
          material: 0,
        },
      ],
    },
  ],
  materials: [
    {
      name: 'taxi',
      doubleSided: true,
      pbrMetallicRoughness: {
        baseColorFactor: [1, 1, 1, 1],
        metallicFactor: 0.05,
        roughnessFactor: 0.55,
      },
    },
  ],
  accessors: [
    { bufferView: 0, componentType: 5126, count: vertexBase, type: 'VEC3', min, max },
    { bufferView: 1, componentType: 5126, count: vertexBase, type: 'VEC3' },
    { bufferView: 2, componentType: 5126, count: vertexBase, type: 'VEC3' },
    {
      bufferView: 3,
      componentType: indexArray instanceof Uint32Array ? 5125 : 5123,
      count: indexArray.length,
      type: 'SCALAR',
    },
  ],
  bufferViews: [
    { buffer: 0, byteOffset: offsets[0], byteLength: positionArray.byteLength, target: 34962 },
    { buffer: 0, byteOffset: offsets[1], byteLength: normalArray.byteLength, target: 34962 },
    { buffer: 0, byteOffset: offsets[2], byteLength: colorArray.byteLength, target: 34962 },
    { buffer: 0, byteOffset: offsets[3], byteLength: indexArray.byteLength, target: 34963 },
  ],
  buffers: [{ byteLength: binary.length }],
}

const json = Buffer.from(JSON.stringify(document))
const jsonBytes = Buffer.concat([json, Buffer.alloc(align(json.length), 0x20)])
const total = 12 + 8 + jsonBytes.length + 8 + binary.length
const out = Buffer.alloc(total)
out.writeUInt32LE(0x46546c67, 0)
out.writeUInt32LE(2, 4)
out.writeUInt32LE(total, 8)
out.writeUInt32LE(jsonBytes.length, 12)
out.writeUInt32LE(0x4e4f534a, 16)
jsonBytes.copy(out, 20)
const binAt = 20 + jsonBytes.length
out.writeUInt32LE(binary.length, binAt)
out.writeUInt32LE(0x004e4942, binAt + 4)
binary.copy(out, binAt + 8)
writeFileSync(target, out)
console.log({ vertices: vertexBase, bytes: out.length, min, max })

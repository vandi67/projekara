import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createLeafGeometry } from './geometry'

const foliageColors = ['#546f4e', '#607b55', '#6b8358', '#788a5e', '#899568']
const barkTexture = createBarkTexture()

export function RealisticTree({ position, scale = 1, seed = 1, height = 5.4 }) {
  const branchesWind = useRef()
  const crown = useRef()
  const branches = useMemo(() => createTreeBranches(seed, height), [height, seed])
  const leaves = useMemo(() => createCanopyLeaves(seed, branches.tips, height, 340), [branches.tips, height, seed])
  const leafGeometry = useMemo(() => createLeafGeometry(0.52), [])

  useFrame((state) => {
    if (!crown.current || !branchesWind.current) return
    const elapsed = state.clock.elapsedTime
    const time = elapsed * 0.25 + seed
    const gust = 0.86 + Math.sin(elapsed * 0.07 + seed) * 0.14
    branchesWind.current.rotation.z = Math.sin(time * 0.92) * 0.0025 * gust
    crown.current.rotation.z = Math.sin(time) * 0.008 * gust
    crown.current.rotation.x = Math.cos(time * 0.92) * 0.006 * gust
  })

  return (
    <group position={position} scale={scale}>
      <group ref={branchesWind}>
        <mesh geometry={branches.geometry} castShadow receiveShadow>
          <meshStandardMaterial
            map={barkTexture}
            bumpMap={barkTexture}
            bumpScale={0.045}
            color="#a18c69"
            roughness={0.91}
          />
        </mesh>
      </group>
      <group ref={crown}>
        <LeafInstances geometry={leafGeometry} leaves={leaves} />
      </group>
    </group>
  )
}

export function GardenShrub({ position, scale = 1, seed = 1 }) {
  const shrub = useRef()
  const leaves = useMemo(() => createCanopyLeaves(seed, [
    new THREE.Vector3(-0.4, 0.42, 0),
    new THREE.Vector3(0.35, 0.55, 0.12),
    new THREE.Vector3(0, 0.8, -0.2),
  ], 1.25, 76, 0.34), [seed])
  const geometry = useMemo(() => createLeafGeometry(0.34), [])

  useFrame((state) => {
    if (shrub.current) {
      const time = state.clock.elapsedTime
      const gust = 0.86 + Math.sin(time * 0.07 + seed) * 0.14
      shrub.current.rotation.y = Math.sin(time * 0.23 + seed) * 0.008 * gust
    }
  })

  return (
    <group ref={shrub} position={position} scale={scale}>
      <LeafInstances geometry={geometry} leaves={leaves} />
    </group>
  )
}

function LeafInstances({ geometry, leaves }) {
  const mesh = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => {
    if (!mesh.current) return
    leaves.forEach((leaf, index) => {
      dummy.position.copy(leaf.position)
      dummy.quaternion.copy(leaf.rotation)
      dummy.scale.copy(leaf.scale)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(index, dummy.matrix)
      mesh.current.setColorAt(index, leaf.color)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
  }, [dummy, leaves])

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, leaves.length]} castShadow receiveShadow>
      <meshPhysicalMaterial
        vertexColors
        roughness={0.62}
        metalness={0}
        clearcoat={0.08}
        sheen={0.22}
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  )
}

function createTreeBranches(seed, height) {
  const geometries = []
  const trunkPoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(Math.sin(seed) * 0.12, height * 0.28, 0),
    new THREE.Vector3(Math.sin(seed + 1) * 0.2, height * 0.66, Math.cos(seed) * 0.08),
    new THREE.Vector3(Math.sin(seed + 2) * 0.25, height, Math.cos(seed + 1) * 0.12),
  ]
  geometries.push(createTaperedBranch(trunkPoints, 0.22, 0.018))
  const tips = []

  for (let tier = 0; tier < 3; tier += 1) {
    const baseY = height * (0.32 + tier * 0.17)
    const spread = height * (0.34 - tier * 0.055)
    const arms = tier === 0 ? 5 : 6
    for (let arm = 0; arm < arms; arm += 1) {
      const angle = (arm / arms) * Math.PI * 2 + tier * 0.48 + seed * 0.11
      const sway = Math.sin(seed * 2 + arm * 1.7 + tier) * 0.12
      const root = new THREE.Vector3(Math.sin(seed + tier) * 0.13, baseY, Math.cos(seed + tier) * 0.07)
      const direction = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle))
      const tip = root.clone().add(direction.clone().multiplyScalar(spread))
      tip.y += spread * (0.36 + sway)
      const mid = root.clone().lerp(tip, 0.56)
      mid.y += spread * 0.12
      mid.x += direction.z * spread * 0.08
      mid.z -= direction.x * spread * 0.08
      geometries.push(createTaperedBranch([root, mid, tip], 0.072 - tier * 0.012, 0.008))
      tips.push(tip)
    }
  }

  const geometry = mergeBranchGeometries(geometries)
  geometries.forEach((branch) => branch.dispose())
  return { geometry, tips }
}

function mergeBranchGeometries(geometries) {
  const positions = []
  const uvs = []
  const indices = []
  let vertexOffset = 0

  geometries.forEach((geometry) => {
    const branchPositions = geometry.getAttribute('position').array
    const branchUvs = geometry.getAttribute('uv').array
    const branchIndices = geometry.index.array
    positions.push(...branchPositions)
    uvs.push(...branchUvs)
    branchIndices.forEach((index) => indices.push(index + vertexOffset))
    vertexOffset += branchPositions.length / 3
  })

  const merged = new THREE.BufferGeometry()
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  merged.setIndex(indices)
  merged.computeVertexNormals()
  return merged
}

function createTaperedBranch(points, baseRadius, tipRadius) {
  const curve = new THREE.CatmullRomCurve3(points)
  const segments = 20
  const radialSegments = 8
  const frames = curve.computeFrenetFrames(segments, false)
  const positions = []
  const uvs = []
  const indices = []

  for (let row = 0; row <= segments; row += 1) {
    const t = row / segments
    const center = curve.getPointAt(t)
    const radius = tipRadius + (baseRadius - tipRadius) * Math.pow(1 - t, 0.78)
    for (let column = 0; column <= radialSegments; column += 1) {
      const angle = (column / radialSegments) * Math.PI * 2
      const normal = frames.normals[row].clone().multiplyScalar(Math.cos(angle))
      const binormal = frames.binormals[row].clone().multiplyScalar(Math.sin(angle))
      const vertex = center.clone().addScaledVector(normal.add(binormal), radius)
      positions.push(vertex.x, vertex.y, vertex.z)
      uvs.push((column / radialSegments) * 2, t * 3)
    }
  }

  for (let row = 0; row < segments; row += 1) {
    for (let column = 0; column < radialSegments; column += 1) {
      const a = row * (radialSegments + 1) + column
      const b = a + radialSegments + 1
      indices.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function createCanopyLeaves(seed, tips, height, count, leafLength = 1) {
  const random = randomGenerator(seed)
  return Array.from({ length: count }, () => {
    const center = tips[Math.floor(random() * tips.length)] ?? new THREE.Vector3(0, height * 0.7, 0)
    const position = center.clone().add(new THREE.Vector3(
      (random() - 0.5) * height * 0.24,
      (random() - 0.5) * height * 0.17,
      (random() - 0.5) * height * 0.22,
    ))
    const direction = new THREE.Vector3(
      position.x * 0.38 + (random() - 0.5) * 0.42,
      0.4 + random() * 0.8,
      position.z * 0.38 + (random() - 0.5) * 0.42,
    ).normalize()
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction)
    rotation.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), random() * Math.PI * 2))
    const size = leafLength * (0.62 + random() * 0.58)
    const colorIndex = Math.floor(random() * foliageColors.length)
    return {
      position,
      rotation,
      scale: new THREE.Vector3(size * (0.72 + random() * 0.38), size, size * 0.2),
      color: new THREE.Color(foliageColors[colorIndex]).multiplyScalar(0.92 + random() * 0.16),
    }
  })
}

function createBarkTexture() {
  const width = 128
  const height = 256
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const grain = Math.sin(x * 0.42 + Math.sin(y * 0.035) * 2.2) * 10
      const ridge = Math.sin(x * 0.13 + Math.sin(x * 0.07) * 4) * 12
      const fleck = Math.sin(x * 1.9 + y * 0.37) * Math.sin(y * 0.11) * 7
      const shade = Math.max(0, Math.min(255, 104 + grain + ridge + fleck))
      const pixel = (y * width + x) * 4
      data[pixel] = shade * 1.03
      data[pixel + 1] = shade * 0.84
      data[pixel + 2] = shade * 0.63
      data[pixel + 3] = 255
    }
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

function randomGenerator(seed) {
  let state = Math.floor(Math.abs(seed) * 1000) + 1
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

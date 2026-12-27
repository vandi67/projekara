import * as THREE from 'three'

export function createPetalGeometry(color, length = 0.88, shape = 'ruffled') {
  const lengthSegments = 32
  const widthSegments = 16
  const positions = []
  const colors = []
  const indices = []
  const blossom = new THREE.Color(color)
  const ivory = new THREE.Color('#fff5ec')
  const tip = new THREE.Color('#fff0f3')
  const proportion = length / 0.88

  for (let row = 0; row <= lengthSegments; row += 1) {
    const u = row / lengthSegments
    for (let column = 0; column <= widthSegments; column += 1) {
      const v = (column / widthSegments) * 2 - 1
      const profile = shape === 'ray' || shape === 'cosmos'
        ? Math.pow(Math.sin(Math.PI * u), 0.54) * (0.22 + 0.78 * u)
        : shape === 'rose'
          ? Math.pow(Math.sin(Math.PI * u), 0.76) * (0.42 + 0.58 * u)
          : shape === 'cup'
            ? Math.pow(Math.sin(Math.PI * u), 0.66) * (0.48 + 0.52 * u)
            : Math.pow(Math.sin(Math.PI * u), 0.68) * (0.38 + 0.62 * u)
      const scallop = shape === 'ruffled'
        ? Math.cos(v * Math.PI * 5 + u * 13) * 0.018 * Math.pow(u, 3)
        : shape === 'rose'
          ? Math.sin(v * Math.PI * 3 + u * 8) * 0.01 * Math.pow(u, 2)
          : 0
      const widthScale = shape === 'cosmos' ? 0.19 : shape === 'cherry' ? 0.26 : 0.3
      const width = (widthScale * proportion * profile) + scallop
      const asymmetry = Math.sin(u * 7.5 + v * 3.2) * 0.012 * Math.sin(Math.PI * u)
      const x = v * width + asymmetry + 0.01 * proportion * Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.5)
      const notch = shape === 'cherry' ? 0.055 * Math.exp(-Math.pow(v / 0.16, 2)) * Math.pow(u, 8) : 0
      const y = u * length - notch
      const curl = shape === 'cup' ? 0.13 : shape === 'rose' ? 0.11 : 0.085
      const z = 0.035 * proportion * Math.sin(Math.PI * u) + curl * proportion * u * u + (1 - v * v) * 0.025 * proportion
      positions.push(x, y, z)

      const colorBlend = Math.min(1, Math.max(0, (u - 0.04) / 0.76))
      const vertexColor = ivory.clone().lerp(blossom, colorBlend).lerp(tip, Math.max(0, (u - 0.84) * 0.45))
      const pigmentVariation = Math.sin(u * 18 + v * 11) * Math.sin(v * 7 - u * 9) * 0.025
      vertexColor.lerp(new THREE.Color('#ffffff'), Math.abs(v) * 0.07 + pigmentVariation)
      colors.push(vertexColor.r, vertexColor.g, vertexColor.b)
    }
  }

  addGridIndices(indices, lengthSegments, widthSegments)
  return makeGeometry(positions, colors, indices)
}

export function createLeafGeometry(length = 0.76) {
  const lengthSegments = 18
  const widthSegments = 10
  const positions = []
  const colors = []
  const indices = []
  const sage = new THREE.Color('#718d65')
  const mint = new THREE.Color('#bfd2a3')

  for (let row = 0; row <= lengthSegments; row += 1) {
    const u = row / lengthSegments
    for (let column = 0; column <= widthSegments; column += 1) {
      const v = (column / widthSegments) * 2 - 1
      const width = 0.18 * Math.pow(Math.sin(Math.PI * u), 0.82)
      const edge = Math.sin(u * 30 + v * 4) * 0.006 * Math.pow(Math.abs(v), 2)
      positions.push(v * width + edge, u * length, 0.022 * (1 - v * v) + 0.018 * Math.sin(Math.PI * u))
      const leafColor = sage.clone().lerp(mint, 0.2 + 0.48 * (1 - Math.abs(v)))
      leafColor.lerp(new THREE.Color('#526d49'), Math.max(0, Math.sin(u * 47 + v * 22)) * 0.08)
      colors.push(leafColor.r, leafColor.g, leafColor.b)
    }
  }

  addGridIndices(indices, lengthSegments, widthSegments)
  return makeGeometry(positions, colors, indices)
}

export function createGrassBladeGeometry() {
  const lengthSegments = 7
  const widthSegments = 3
  const positions = []
  const colors = []
  const indices = []
  const baseColor = new THREE.Color('#617d4e')
  const tipColor = new THREE.Color('#a9b77a')

  for (let row = 0; row <= lengthSegments; row += 1) {
    const u = row / lengthSegments
    for (let column = 0; column <= widthSegments; column += 1) {
      const v = (column / widthSegments) * 2 - 1
      const width = 0.032 * Math.pow(Math.sin(Math.PI * u), 0.72)
      const bend = 0.075 * u * u
      positions.push(v * width + bend, u * 0.48, 0.035 * u * u + (1 - v * v) * 0.012 * u)
      const bladeColor = baseColor.clone().lerp(tipColor, u * 0.62 + (1 - Math.abs(v)) * 0.12)
      colors.push(bladeColor.r, bladeColor.g, bladeColor.b)
    }
  }

  addGridIndices(indices, lengthSegments, widthSegments)
  return makeGeometry(positions, colors, indices)
}

export function createVeins(length = 0.88, leaf = false) {
  const curves = []
  const width = leaf ? 0.18 : 0.3
  const surfaceZ = (u, v) => leaf
    ? 0.022 * (1 - v * v) + 0.018 * Math.sin(Math.PI * u) + 0.002
    : 0.035 * Math.sin(Math.PI * u) + 0.09 * u * u + (1 - v * v) * 0.025 + 0.002
  const makeVein = (points) => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map(([u, v]) => new THREE.Vector3(
      v * width * Math.pow(Math.sin(Math.PI * u), leaf ? 0.82 : 0.72),
      u * length,
      surfaceZ(u, v),
    ))),
    12,
    leaf ? 0.002 : 0.0015,
    4,
    false,
  )

  curves.push(makeVein(Array.from({ length: 12 }, (_, i) => [0.08 + i * 0.073, 0])))
  for (const side of [-1, 1]) {
    const branchCount = leaf ? 4 : 3
    for (let branch = 0; branch < branchCount; branch += 1) {
      const start = leaf ? 0.2 + branch * 0.15 : 0.27 + branch * 0.2
      curves.push(makeVein(Array.from({ length: 4 }, (_, i) => {
        const progress = i / 3
        return [start + progress * (leaf ? 0.16 : 0.14), side * progress * 0.78]
      })))
    }
  }
  return curves
}

function addGridIndices(indices, lengthSegments, widthSegments) {
  for (let row = 0; row < lengthSegments; row += 1) {
    for (let column = 0; column < widthSegments; column += 1) {
      const a = row * (widthSegments + 1) + column
      const b = a + widthSegments + 1
      const c = a + 1
      const d = b + 1
      indices.push(a, c, b, b, c, d)
    }
  }
}

function makeGeometry(positions, colors, indices) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

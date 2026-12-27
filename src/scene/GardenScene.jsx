import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { BotanicalFlower } from './BotanicalFlower'
import { Butterfly } from './Butterfly'
import { flightPath } from './flightPath'
import { GardenShrub, RealisticTree } from './Tree'
import { createGrassBladeGeometry } from './geometry'
import { WildflowerLayer } from './WildflowerLayer'
import { flowerBeds } from '../data/garden-layout'

const fieldFlowers = flowerBeds.flatMap((bed, bedIndex) => Array.from({ length: 20 }, (_, index) => {
  const column = index % 5
  const row = Math.floor(index / 5)
  const seed = bed.seed * 97 + index * 13
  const jitterX = Math.sin(seed * 1.31) * 0.16
  const jitterZ = Math.cos(seed * 0.73) * 0.2
  return {
    key: `${bedIndex}-${index}`,
    position: [
      bed.center[0] + (column - 2) * 0.36 + jitterX,
      -0.34,
      bed.center[1] + (row - 1.5) * 0.44 + jitterZ,
    ],
    scale: 0.32 + Math.abs(Math.sin(seed)) * 0.19,
    rotation: Math.sin(seed * 0.4) * 0.14,
    ...bed.palette[index % bed.palette.length],
  }
}))

const accentFlowers = [
  { key: 'center-rose', position: [-2.9, -0.34, -2.2], color: '#d88ca5', species: 'rose', scale: 0.64, rotation: -0.12 },
  { key: 'center-tulip', position: [-1.8, -0.34, -3.75], color: '#ddc6e7', species: 'tulip', scale: 0.7, rotation: 0.1 },
  { key: 'center-peony', position: [-0.65, -0.34, -2.4], color: '#e8a4b7', species: 'peony', scale: 0.66, rotation: -0.06 },
  { key: 'center-hydrangea', position: [0.65, -0.34, -3.9], color: '#c9b3dc', species: 'hydrangea', scale: 0.68, rotation: 0.08 },
  { key: 'center-daisy', position: [1.9, -0.34, -2.2], color: '#f0d9c6', species: 'daisy', scale: 0.62, rotation: -0.1 },
  { key: 'center-lavender', position: [3, -0.34, -3.7], color: '#a995c2', species: 'lavender', scale: 0.7, rotation: 0.13 },
]

const bouquetFlowers = [
  { position: [-0.86, 0.08, 0.1], wish: 0 },
  { position: [-0.42, 0.35, -0.18], wish: 1 },
  { position: [0.08, 0.48, -0.28], wish: 2 },
  { position: [0.53, 0.27, -0.12], wish: 3 },
  { position: [0.89, 0.02, 0.1], wish: 4 },
]

export function GardenScene({ phase, progressRef, replayKey }) {
  return (
    <div className="garden-canvas" aria-label="Cinematic three-dimensional fantasy garden">
      <Canvas
        key={replayKey}
        camera={{ position: [0, 5, 14], fov: 42, near: 0.1, far: 100 }}
        dpr={[1, 1.45]}
        shadows
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <fog attach="fog" args={['#c8d6d1', 24, 62]} />
        <GardenLighting phase={phase} />
        <Landscape />
        <GrassField />
        <DistantTrees />
        <GardenShrub position={[-3.1, -0.28, -5.2]} scale={1.2} seed={19} />
        <GardenShrub position={[3.4, -0.28, -5.6]} scale={1.1} seed={27} />
        <GardenShrub position={[5.6, -0.28, 0.7]} scale={0.9} seed={31} />
        <WildflowerLayer beds={flowerBeds} />
        {fieldFlowers.map((flower) => (
          <BotanicalFlower
            key={flower.key}
            position={flower.position}
            color={flower.color}
            species={flower.species}
            scale={flower.scale}
            rotation={flower.rotation}
            detail={false}
            sway
          />
        ))}
        {accentFlowers.map((flower) => (
          <BotanicalFlower
            key={flower.key}
            position={flower.position}
            color={flower.color}
            species={flower.species}
            scale={flower.scale}
            rotation={flower.rotation}
            detail
            sway
          />
        ))}
        {phase >= 2 && (
          <Bouquet progress={phase} />
        )}
        <Butterfly progressRef={progressRef} visible={phase === 1} />
        <Sparkles
          count={phase === 3 ? 180 : phase >= 2 ? 105 : 60}
          scale={[13, 6, 14]}
          size={phase === 3 ? 1.8 : 1.4}
          speed={phase === 3 ? 0.14 : 0.1}
          color={phase === 3 ? '#ffd990' : '#fff2d6'}
          opacity={phase === 3 ? 0.72 : 0.46}
        />
        <CameraDirector phase={phase} progressRef={progressRef} />
      </Canvas>
    </div>
  )
}

function GardenLighting({ phase }) {
  const sun = useRef()
  const fill = useRef()
  const hemisphere = useRef()
  const palettes = useMemo(() => [
    { sun: new THREE.Color('#fff1d2'), fill: new THREE.Color('#f5e9dd'), sky: new THREE.Color('#e3eff4'), ground: new THREE.Color('#536c50'), sunPower: 2.7, fillPower: 0.88 },
    { sun: new THREE.Color('#ffe3c3'), fill: new THREE.Color('#f1dfd7'), sky: new THREE.Color('#e8e4ed'), ground: new THREE.Color('#596650'), sunPower: 2.25, fillPower: 0.8 },
    { sun: new THREE.Color('#ffd8cb'), fill: new THREE.Color('#ebd8df'), sky: new THREE.Color('#e3d6e5'), ground: new THREE.Color('#4f604c'), sunPower: 1.85, fillPower: 0.72 },
    { sun: new THREE.Color('#d6b7cd'), fill: new THREE.Color('#c7bac9'), sky: new THREE.Color('#b8b5c5'), ground: new THREE.Color('#35483d'), sunPower: 0.95, fillPower: 0.56 },
  ], [])
  const target = palettes[Math.min(phase, palettes.length - 1)]

  useFrame((_, delta) => {
    if (!sun.current || !fill.current || !hemisphere.current) return
    const blend = 1 - Math.exp(-delta * 0.55)
    sun.current.color.lerp(target.sun, blend)
    sun.current.intensity = THREE.MathUtils.damp(sun.current.intensity, target.sunPower, 0.8, delta)
    fill.current.color.lerp(target.fill, blend)
    fill.current.intensity = THREE.MathUtils.damp(fill.current.intensity, target.fillPower, 0.8, delta)
    hemisphere.current.color.lerp(target.sky, blend)
    hemisphere.current.groundColor.lerp(target.ground, blend)
  })

  return (
    <>
      <ambientLight ref={fill} intensity={0.88} color="#f5e9dd" />
      <directionalLight
        ref={sun}
        position={[-5, 10, 4]}
        intensity={2.7}
        color="#fff1d2"
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />
      <hemisphereLight ref={hemisphere} args={['#e3eff4', '#536c50', 1]} />
      <pointLight position={[-4, 5, 2]} intensity={0.85} color="#ffe6bf" />
    </>
  )
}

function Landscape() {
  return (
    <group>
      <mesh position={[0, -0.34, -9]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[100, 100, 1, 1]} />
        <meshStandardMaterial color="#617b56" roughness={0.98} />
      </mesh>
      <mesh position={[-12, 1.4, -23]} scale={[18, 4.5, 3]}>
        <sphereGeometry args={[1, 36, 20]} />
        <meshStandardMaterial color="#8ba493" roughness={1} />
      </mesh>
      <mesh position={[11, 1, -25]} scale={[17, 4, 3]}>
        <sphereGeometry args={[1, 36, 20]} />
        <meshStandardMaterial color="#a6b8a5" roughness={1} />
      </mesh>
      <mesh position={[0, 2.2, -34]} scale={[24, 5.5, 3]}>
        <sphereGeometry args={[1, 36, 20]} />
        <meshStandardMaterial color="#c0c8b3" roughness={1} />
      </mesh>
      <mesh position={[0, 12, -30]}>
        <sphereGeometry args={[4.5, 32, 24]} />
        <meshBasicMaterial color="#fff0cf" transparent opacity={0.32} />
      </mesh>
    </group>
  )
}

function GrassField() {
  const mesh = useRef()
  const count = useThree((state) => (state.size.width < 760 ? 520 : 1150))
  const blade = useMemo(() => createGrassBladeGeometry(), [])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const blades = useMemo(() => {
    const items = []
    for (let i = 0; i < count; i += 1) {
      const xValue = Math.sin(i * 127.1) * 43758.5453
      const zValue = Math.sin(i * 311.7) * 96321.382
      const x = xValue - Math.floor(xValue)
      const z = zValue - Math.floor(zValue)
      const px = x * 19 - 9.5
      const pz = -4 + z * 14
      const scale = 0.45 + Math.abs(Math.sin(i * 11.13)) * 0.62
      items.push({
        position: new THREE.Vector3(px, -0.32, pz),
        rotation: new THREE.Euler(0, Math.sin(i * 4.77) * Math.PI, Math.sin(i * 5.3) * 0.12),
        scale: new THREE.Vector3(scale, scale, scale),
        phase: i * 0.35,
      })
    }
    return items
  }, [count])

  useEffect(() => {
    if (!mesh.current) return
    blades.forEach((item, index) => {
      dummy.position.copy(item.position)
      dummy.rotation.copy(item.rotation)
      dummy.scale.copy(item.scale)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(index, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, [blades, dummy])

  useFrame((state) => {
    if (!mesh.current) return
    const time = state.clock.elapsedTime
    blades.forEach((item, index) => {
      dummy.position.copy(item.position)
      dummy.rotation.set(
        Math.sin(time * 0.26 + item.phase) * 0.03,
        item.rotation.y,
        item.rotation.z + Math.sin(time * 0.23 + item.phase) * 0.075,
      )
      dummy.scale.copy(item.scale)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(index, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[blade, undefined, count]} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.86} side={THREE.DoubleSide} />
    </instancedMesh>
  )
}

function DistantTrees() {
  const trees = [
    { position: [-9.5, -0.3, -9], scale: 0.78, seed: 1, height: 5.2 },
    { position: [-7.2, -0.3, -12], scale: 0.66, seed: 4, height: 5.8 },
    { position: [8.4, -0.3, -10], scale: 0.78, seed: 8, height: 5.5 },
    { position: [10.5, -0.3, -8], scale: 0.92, seed: 12, height: 6 },
    { position: [-11.2, -0.3, -16], scale: 1, seed: 16, height: 6.2 },
    { position: [12.4, -0.3, -17], scale: 1.05, seed: 22, height: 6.5 },
    { position: [-4.1, -0.3, -21], scale: 0.58, seed: 29, height: 5.7 },
    { position: [5.2, -0.3, -22], scale: 0.64, seed: 36, height: 5.4 },
  ]

  return (
    <group>
      {trees.map((tree) => (
        <RealisticTree key={tree.seed} {...tree} />
      ))}
    </group>
  )
}

function Bouquet({ phase }) {
  return (
    <group position={[0.25, -0.22, 1]}>
      <Float speed={0.38} rotationIntensity={0.012} floatIntensity={0.028}>
        {bouquetFlowers.map(({ position, wish }, index) => {
          const original = [
            { color: '#e8a4b7', species: 'peony' },
            { color: '#d8b8d7', species: 'rose' },
            { color: '#d9c3e3', species: 'hydrangea' },
            { color: '#d9c6e8', species: 'tulip' },
            { color: '#fff5e8', species: 'baby-breath' },
          ][wish]
          return (
            <BotanicalFlower
              key={wish}
              position={position}
              color={original.color}
              species={original.species}
              scale={0.9 + (index === 2 ? 0.12 : 0)}
              rotation={position[0] * 0.07}
              delay={index * 0.35}
              bloom={phase >= 2}
              sway
            />
          )
        })}
        <BouquetWrap />
        <LavenderSprig position={[-1.28, 0.08, -0.12]} rotation={0.18} />
        <LavenderSprig position={[1.28, 0.12, -0.16]} rotation={-0.18} />
      </Float>
    </group>
  )
}

function BouquetWrap() {
  return (
    <group position={[0, 0.22, 0.22]} rotation={[0.09, 0, 0]}>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.83, 0.28, 1.18, 24, 1, true]} />
        <meshStandardMaterial color="#eee0d5" roughness={0.82} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.42, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.49, 0.035, 8, 36]} />
        <meshStandardMaterial color="#c98ea0" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.43, 0.12]}>
        <sphereGeometry args={[0.07, 12, 10]} />
        <meshStandardMaterial color="#c98ea0" roughness={0.6} />
      </mesh>
    </group>
  )
}

function LavenderSprig({ position, rotation }) {
  const buds = Array.from({ length: 7 }, (_, index) => ({
    y: 1.28 + index * 0.1,
    x: Math.sin(index * 2.1) * 0.06,
  }))
  return (
    <group position={position} rotation={[0, 0, rotation]}>
      <mesh position={[0, 0.69, 0]}>
        <cylinderGeometry args={[0.012, 0.02, 1.38, 6]} />
        <meshStandardMaterial color="#78906d" roughness={0.82} />
      </mesh>
      {buds.map((bud, index) => (
        <mesh key={index} position={[bud.x, bud.y, 0]}>
          <sphereGeometry args={[0.07, 9, 7]} />
          <meshStandardMaterial color={index % 2 ? '#b49ac7' : '#c1a8d1'} roughness={0.65} />
        </mesh>
      ))}
    </group>
  )
}

function CameraDirector({ phase, progressRef }) {
  useFrame(({ camera }, delta) => {
    let position
    let target
    if (phase === 1) {
      const point = flightPath.getPoint(Math.min(progressRef.current.value, 1))
      position = new THREE.Vector3(point.x * 0.55, point.y + 1.6, 11)
      target = new THREE.Vector3(point.x, point.y + 0.2, -1.5)
    } else if (phase >= 2) {
      position = new THREE.Vector3(0.7, 4.1, 12.8)
      target = new THREE.Vector3(0.25, 1.1, 0.3)
    } else {
      position = new THREE.Vector3(0, 5.1, 14.5)
      target = new THREE.Vector3(0, 1.2, -1.5)
    }
    camera.position.lerp(position, 1 - Math.exp(-delta * 0.82))
    camera.lookAt(target)
  })
  return null
}

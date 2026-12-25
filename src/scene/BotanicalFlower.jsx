import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import { speciesPetals } from '../data/garden'
import { createLeafGeometry, createPetalGeometry, createVeins } from './geometry'

export function BotanicalFlower({
  position,
  color,
  species = 'peony',
  scale = 1,
  rotation = 0,
  delay = 0,
  bloom = false,
  detail = true,
  sway = true,
}) {
  const plant = useRef()
  const style = speciesPetals[species] ?? speciesPetals.peony
  const petalGeometry = useMemo(() => createPetalGeometry(color, style.length), [color, style.length])
  const petalVeins = useMemo(() => createVeins(style.length), [style.length])
  const petalCount = detail ? style.outer : 6
  const petals = useMemo(() => {
    const outer = Array.from({ length: petalCount }, (_, index) => ({ index, count: petalCount, layer: 0 }))
    const innerCount = detail ? style.inner : 0
    const inner = Array.from({ length: innerCount }, (_, index) => ({ index, count: innerCount, layer: 1 }))
    return [...outer, ...inner]
  }, [detail, petalCount, style.inner])

  useEffect(() => {
    if (!plant.current) return undefined
    const growth = gsap.fromTo(plant.current.scale, { x: 0.01, y: 0.01, z: 0.01 }, {
      x: scale,
      y: scale,
      z: scale,
      duration: detail ? 1.25 : 0.8,
      delay,
      ease: 'power2.out',
    })
    return () => growth.kill()
  }, [delay, detail, scale])

  useFrame((state) => {
    if (!plant.current || !sway) return
    plant.current.rotation.z = rotation + Math.sin(state.clock.elapsedTime * 0.55 + delay * 3) * 0.025
  })

  return (
    <group ref={plant} position={position} scale={0.01} rotation={[0, 0, rotation]}>
      <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.014, 0.026, 1.36, 8]} />
        <meshStandardMaterial color="#708b66" roughness={0.82} />
      </mesh>
      <Leaf position={[-0.012, 0.46, 0.018]} rotation={[0, 0, -1.08]} scale={0.72} length={0.66} detail={detail} />
      <Leaf position={[0.012, 0.83, 0.02]} rotation={[0, 0, 0.88]} scale={0.63} length={0.61} detail={detail} />
      <group position={[0, 1.36, 0]}>
        {petals.map(({ index, count, layer }, key) => {
          const angle = (index / count) * Math.PI * 2 + layer * 0.2
          const openScale = layer === 0 ? 1 : 0.74
          return (
            <Petal
              key={`${layer}-${index}`}
              angle={angle}
              layer={layer}
              geometry={petalGeometry}
              veins={detail ? petalVeins : []}
              bloom={bloom}
              initialScale={bloom ? 0.07 : openScale}
              openScale={openScale}
              delay={delay + key * (detail ? 0.045 : 0.025)}
              detail={detail}
            />
          )
        })}
        <mesh position={[0, 0, 0.035]} castShadow receiveShadow>
          <sphereGeometry args={[species === 'daisy' ? 0.105 : 0.075, 18, 12]} />
          <meshPhysicalMaterial color={species === 'daisy' ? '#d9ac60' : '#f0d7a2'} roughness={0.56} clearcoat={0.14} />
        </mesh>
        {detail && <StamenCluster species={species} />}
      </group>
    </group>
  )
}

function Petal({ angle, layer, geometry, veins, bloom, initialScale, openScale, delay, detail }) {
  const petal = useRef()

  useEffect(() => {
    if (!petal.current || !bloom) return undefined
    const opening = gsap.fromTo(petal.current.scale, {
      x: initialScale,
      y: initialScale,
      z: initialScale,
    }, {
      x: openScale,
      y: openScale,
      z: openScale,
      duration: 0.85,
      delay,
      ease: 'elastic.out(1, 0.8)',
    })
    return () => opening.kill()
  }, [bloom, delay, initialScale, openScale])

  return (
    <group
      ref={petal}
      position={[Math.sin(angle) * layer * 0.018, Math.cos(angle) * layer * 0.018, layer * 0.018]}
      rotation={[layer * -0.12, 0, -angle]}
      scale={[initialScale, initialScale, initialScale]}
    >
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshPhysicalMaterial vertexColors roughness={0.48} metalness={0} clearcoat={detail ? 0.16 : 0} clearcoatRoughness={0.52} side={THREE.DoubleSide} />
      </mesh>
      {veins.map((vein, index) => (
        <mesh key={index} geometry={vein}>
          <meshBasicMaterial color={index === 0 ? '#fff7ed' : '#efcbd1'} transparent opacity={index === 0 ? 0.38 : 0.17} />
        </mesh>
      ))}
    </group>
  )
}

function Leaf({ position, rotation, scale, length, detail }) {
  const geometry = useMemo(() => createLeafGeometry(length), [length])
  const veins = useMemo(() => detail ? createVeins(length, true) : [], [detail, length])

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.73} side={THREE.DoubleSide} />
      </mesh>
      {veins.map((vein, index) => (
        <mesh key={index} geometry={vein}>
          <meshBasicMaterial color="#dce8bd" transparent opacity={index === 0 ? 0.48 : 0.27} />
        </mesh>
      ))}
    </group>
  )
}

function StamenCluster({ species }) {
  const stamens = useMemo(() => {
    const count = species === 'daisy' ? 21 : 13
    return Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2
      const radius = species === 'daisy' ? 0.072 : 0.052
      const length = 0.064 + (index % 4) * 0.012
      return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, length }
    })
  }, [species])

  return (
    <group position={[0, 0, 0.075]}>
      {stamens.map(({ x, y, length }, index) => (
        <group key={index} position={[x, y, 0]}>
          <mesh position={[0, 0, length * 0.42]}>
            <cylinderGeometry args={[0.0025, 0.004, length, 5]} />
            <meshStandardMaterial color="#d2a85d" roughness={0.64} />
          </mesh>
          <mesh position={[0, 0, length]}>
            <sphereGeometry args={[0.009, 7, 6]} />
            <meshStandardMaterial color="#bd8f46" roughness={0.53} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

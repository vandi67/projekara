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
  const flowerHead = useRef()
  const style = speciesPetals[species] ?? speciesPetals.peony
  const petalGeometry = useMemo(() => createPetalGeometry(color, style.length, style.shape), [color, style.length, style.shape])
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
      duration: detail ? 1.9 : 1.3,
      delay,
      ease: 'power2.out',
    })
    return () => growth.kill()
  }, [delay, detail, scale])

  useFrame((state) => {
    if (!plant.current || !sway) return
    const time = state.clock.elapsedTime
    const phaseOffset = position[0] * 1.3 + position[2] * 1.7 + delay * 3
    const gust = 0.84 + Math.sin(time * 0.07 + phaseOffset * 0.3) * 0.16
    plant.current.rotation.z = rotation + Math.sin(time * 0.25 + phaseOffset) * 0.016 * gust
    if (detail && flowerHead.current) {
      flowerHead.current.rotation.x = Math.sin(time * 0.26 + phaseOffset * 1.2) * 0.007 * gust
      flowerHead.current.rotation.y = Math.sin(time * 0.23 + phaseOffset * 0.8) * 0.005 * gust
    }
  })

  return (
    <group ref={plant} position={position} scale={0.01} rotation={[0, 0, rotation]}>
      <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.014, 0.026, 1.36, 8]} />
        <meshStandardMaterial color="#708b66" roughness={0.82} />
      </mesh>
      <Leaf position={[-0.012, 0.46, 0.018]} rotation={[0, 0, -1.08]} scale={0.72} length={0.66} detail={detail} />
      <Leaf position={[0.012, 0.83, 0.02]} rotation={[0, 0, 0.88]} scale={0.63} length={0.61} detail={detail} />
      <group ref={flowerHead} position={[0, 1.36, 0]}>
        {species === 'hydrangea' ? (
          <HydrangeaHead color={color} detail={detail} bloom={bloom} delay={delay} />
        ) : species === 'lavender' ? (
          <LavenderHead color={color} detail={detail} />
        ) : species === 'baby-breath' ? (
          <BabyBreathHead detail={detail} />
        ) : (
          <>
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
                  delay={delay + key * (detail ? 0.06 : 0.035)}
                  detail={detail}
                  length={style.length}
                  dew={detail && layer === 0 && index % 5 === 0}
                />
              )
            })}
            <mesh position={[0, 0, 0.035]} castShadow receiveShadow>
              <sphereGeometry args={[species === 'daisy' || species === 'cosmos' ? 0.105 : 0.075, 18, 12]} />
              <meshPhysicalMaterial
                color={species === 'daisy' || species === 'cosmos' ? '#d9ac60' : species === 'cherry-blossom' ? '#d39b66' : '#f0d7a2'}
                roughness={0.56}
                clearcoat={0.14}
              />
            </mesh>
            {detail && <StamenCluster species={species} />}
          </>
        )}
      </group>
    </group>
  )
}

function Petal({ angle, layer, geometry, veins, bloom, initialScale, openScale, delay, detail, length, dew = false }) {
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
      duration: 2,
      delay,
      ease: 'sine.inOut',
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
        <meshPhysicalMaterial
          vertexColors
          roughness={0.46}
          metalness={0}
          clearcoat={detail ? 0.22 : 0.08}
          clearcoatRoughness={0.46}
          sheen={0.28}
          sheenColor="#f4dce0"
          transmission={detail ? 0.035 : 0}
          thickness={0.08}
          attenuationColor="#f3cbd2"
          attenuationDistance={0.18}
          side={THREE.DoubleSide}
        />
      </mesh>
      {veins.map((vein, index) => (
        <mesh key={index} geometry={vein}>
          <meshBasicMaterial color={index === 0 ? '#fff7ed' : '#efcbd1'} transparent opacity={index === 0 ? 0.38 : 0.17} />
        </mesh>
      ))}
      {dew && <DewDrop position={[0.055, length * 0.72, 0.13]} scale={0.72} />}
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
      {detail && <DewDrop position={[-0.035, length * 0.72, 0.055]} scale={0.82} />}
    </group>
  )
}

function DewDrop({ position, scale = 1 }) {
  return (
    <mesh position={position} scale={scale} castShadow>
      <sphereGeometry args={[0.019, 12, 10]} />
      <meshPhysicalMaterial
        color="#f4fbff"
        roughness={0.035}
        metalness={0}
        clearcoat={1}
        clearcoatRoughness={0.025}
        transmission={0.38}
        thickness={0.12}
        ior={1.33}
      />
    </mesh>
  )
}

function HydrangeaHead({ color, detail, bloom, delay }) {
  const floretGeometry = useMemo(() => createPetalGeometry(color, 0.23, 'ruffled'), [color])
  const florets = useMemo(() => Array.from({ length: 11 }, (_, index) => {
    const angle = index * 2.399
    const radius = index === 0 ? 0 : 0.19 + (index % 3) * 0.035
    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      z: 0.04 + (index % 3) * 0.018,
      angle,
    }
  }), [])

  if (!detail) {
    return <HydrangeaFlorets color={color} florets={florets.slice(0, 7)} />
  }

  return (
    <group>
      {florets.map((floret, index) => (
        <group key={index} position={[floret.x, floret.y, floret.z]}>
          {Array.from({ length: 4 }, (_, petalIndex) => {
            const angle = (petalIndex / 4) * Math.PI * 2 + floret.angle
            return (
              <Petal
                key={petalIndex}
                angle={angle}
                layer={0}
                geometry={floretGeometry}
                veins={[]}
                bloom={bloom}
                initialScale={bloom ? 0.12 : 0.62}
                openScale={0.62}
                delay={delay + index * 0.07 + petalIndex * 0.035}
                detail={false}
                length={0.23}
              />
            )
          })}
          {detail && <DewDrop position={[0.025, 0.13, 0.17]} scale={0.46} />}
        </group>
      ))}
    </group>
  )
}

function HydrangeaFlorets({ color, florets }) {
  const mesh = useRef()
  const geometry = useMemo(() => createPetalGeometry(color, 0.23, 'ruffled'), [color])
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => {
    if (!mesh.current) return
    florets.forEach((floret, index) => {
      for (let petal = 0; petal < 4; petal += 1) {
        const instance = index * 4 + petal
        const angle = (petal / 4) * Math.PI * 2 + floret.angle
        dummy.position.set(floret.x, floret.y, floret.z)
        dummy.rotation.set(0, 0, -angle)
        dummy.scale.setScalar(0.62)
        dummy.updateMatrix()
        mesh.current.setMatrixAt(instance, dummy.matrix)
        mesh.current.setColorAt(instance, new THREE.Color().setHSL(0.78 + (index % 3) * 0.008, 0.25, 0.86 + (index % 4) * 0.018))
      }
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
  }, [dummy, florets])

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, florets.length * 4]} castShadow receiveShadow>
      <meshPhysicalMaterial vertexColors roughness={0.49} clearcoat={0.12} side={THREE.DoubleSide} />
    </instancedMesh>
  )
}

function LavenderHead({ color, detail }) {
  const buds = useMemo(() => Array.from({ length: detail ? 9 : 5 }, (_, index) => ({
    x: Math.sin(index * 2.15) * (0.055 + index * 0.005),
    y: -0.12 + index * 0.075,
    z: 0.02 + (index % 2) * 0.025,
    size: 0.052 + (index % 3) * 0.008,
  })), [detail])

  return (
    <group>
      {buds.map((bud, index) => (
        <group key={index} position={[bud.x, bud.y, bud.z]}>
          <mesh scale={[0.78, 1.2, 0.8]}>
            <sphereGeometry args={[bud.size, 10, 8]} />
            <meshStandardMaterial color={index % 3 ? color : '#d4c0e0'} roughness={0.7} />
          </mesh>
          {detail && (
            <mesh position={[0.025, -0.025, 0.02]} scale={0.66}>
              <sphereGeometry args={[bud.size, 9, 7]} />
              <meshStandardMaterial color="#9d87b5" roughness={0.75} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}

function BabyBreathHead({ detail }) {
  const branches = useMemo(() => Array.from({ length: detail ? 13 : 7 }, (_, index) => {
    const angle = index * 2.4
    const distance = 0.06 + (index % 4) * 0.045
    return {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance + (index % 3) * 0.025,
      z: 0.025 + (index % 3) * 0.025,
      size: 0.035 + (index % 2) * 0.012,
    }
  }), [detail])

  return (
    <group>
      {branches.map((bud, index) => (
        <group key={index} position={[bud.x, bud.y, bud.z]}>
          <mesh scale={[1, 0.82, 0.9]}>
            <sphereGeometry args={[bud.size, 10, 8]} />
            <meshPhysicalMaterial color={index % 4 ? '#fff8ee' : '#f4e3e7'} roughness={0.68} sheen={0.25} />
          </mesh>
          {detail && (
            <mesh position={[0, -0.018, 0.014]} scale={0.43}>
              <sphereGeometry args={[bud.size, 8, 6]} />
              <meshStandardMaterial color="#dfc5a5" roughness={0.72} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}

function StamenCluster({ species }) {
  const stamens = useMemo(() => {
    const count = species === 'daisy' || species === 'cosmos' ? 21 : species === 'cherry-blossom' ? 15 : 13
    return Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2
      const radius = species === 'daisy' || species === 'cosmos' ? 0.072 : species === 'cherry-blossom' ? 0.06 : 0.052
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

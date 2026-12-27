import { useCallback, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createLeafGeometry, createPetalGeometry } from './geometry'
import { useFrame } from '@react-three/fiber'

export function WildflowerLayer({ beds }) {
  const group = useRef()
  const stems = useRef()
  const petals = useRef()
  const centers = useRef()
  const leaves = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const flowers = useMemo(() => createWildflowers(beds), [beds])
  const stemGeometry = useMemo(() => new THREE.CylinderGeometry(0.012, 0.021, 1, 7), [])
  const petalGeometry = useMemo(() => createPetalGeometry('#fffaf2', 0.22), [])
  const centerGeometry = useMemo(() => new THREE.SphereGeometry(0.06, 12, 9), [])
  const leafGeometry = useMemo(() => createLeafGeometry(0.3), [])

  const updateInstances = useCallback((time) => {
    if (!stems.current || !petals.current || !centers.current || !leaves.current) return
    flowers.forEach((flower, index) => {
      const gust = 0.84 + Math.sin(time * 0.07 + flower.phase) * 0.16
      const sway = Math.sin(time * 0.27 + flower.phase) * 0.035 * gust
      const bend = Math.sin(sway)

      dummy.position.set(flower.x - bend * flower.height * 0.5, flower.groundY + flower.height / 2, flower.z)
      dummy.rotation.set(0, flower.rotation, sway)
      dummy.scale.set(flower.scale, flower.height, flower.scale)
      dummy.updateMatrix()
      stems.current.setMatrixAt(index, dummy.matrix)

      dummy.position.set(flower.x - bend * flower.height, flower.groundY + flower.height * Math.cos(sway), flower.z + 0.02)
      dummy.rotation.set(0, 0, sway)
      dummy.scale.set(flower.scale, flower.scale, flower.scale)
      dummy.updateMatrix()
      centers.current.setMatrixAt(index, dummy.matrix)

      for (let petal = 0; petal < 6; petal += 1) {
        const angle = (petal / 6) * Math.PI * 2 + flower.rotation
        dummy.position.set(
          flower.x - bend * flower.height + Math.sin(angle) * 0.012 * flower.scale,
          flower.groundY + flower.height * Math.cos(sway),
          flower.z + 0.025,
        )
        dummy.rotation.set(0, 0, -angle + sway)
        dummy.scale.set(flower.scale * 0.78, flower.scale * 0.78, flower.scale * 0.2)
        dummy.updateMatrix()
        const instance = index * 6 + petal
        petals.current.setMatrixAt(instance, dummy.matrix)
      }

      for (let leaf = 0; leaf < 2; leaf += 1) {
        const side = leaf === 0 ? -1 : 1
        const heightRatio = leaf === 0 ? 0.34 : 0.56
        dummy.position.set(
          flower.x - bend * flower.height * heightRatio + side * 0.025 * flower.scale,
          flower.groundY + flower.height * heightRatio,
          flower.z + 0.018,
        )
        dummy.rotation.set(0, 0, side * 1.08 + sway * 0.7)
        dummy.scale.set(flower.scale * 0.66, flower.scale * 0.7, flower.scale * 0.18)
        dummy.updateMatrix()
        leaves.current.setMatrixAt(index * 2 + leaf, dummy.matrix)
      }
    })

    for (const mesh of [stems.current, petals.current, centers.current, leaves.current]) {
      mesh.instanceMatrix.needsUpdate = true
    }
  }, [dummy, flowers])

  useEffect(() => {
    if (!stems.current || !petals.current || !centers.current || !leaves.current) return
    flowers.forEach((flower, index) => {
      stems.current.setColorAt(index, new THREE.Color('#738c69').multiplyScalar(flower.shade))
      centers.current.setColorAt(index, new THREE.Color(flower.centerColor))
      for (let petal = 0; petal < 6; petal += 1) {
        petals.current.setColorAt(index * 6 + petal, new THREE.Color(flower.color).multiplyScalar(0.94 + (petal % 3) * 0.035))
      }
      for (let leaf = 0; leaf < 2; leaf += 1) {
        leaves.current.setColorAt(index * 2 + leaf, new THREE.Color(leaf === 0 ? '#829d70' : '#9aab79').multiplyScalar(flower.shade))
      }
    })
    updateInstances(0)
    for (const mesh of [stems.current, petals.current, centers.current, leaves.current]) {
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }, [flowers, updateInstances])

  useFrame((state) => updateInstances(state.clock.elapsedTime))

  return (
    <group ref={group}>
      <instancedMesh ref={stems} args={[stemGeometry, undefined, flowers.length]} receiveShadow>
        <meshStandardMaterial roughness={0.78} />
      </instancedMesh>
      <instancedMesh ref={petals} args={[petalGeometry, undefined, flowers.length * 6]} castShadow receiveShadow>
        <meshPhysicalMaterial vertexColors roughness={0.46} clearcoat={0.12} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={centers} args={[centerGeometry, undefined, flowers.length]} castShadow>
        <meshStandardMaterial roughness={0.64} />
      </instancedMesh>
      <instancedMesh ref={leaves} args={[leafGeometry, undefined, flowers.length * 2]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.73} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  )
}

function createWildflowers(beds) {
  const clusteredFlowers = beds.flatMap((bed) => Array.from({ length: 44 }, (_, index) => {
    const seed = bed.seed * 131 + index * 17
    const random = randomFromSeed(seed)
    const x = bed.center[0] + (random() - 0.5) * 3.2
    const z = bed.center[1] + (random() - 0.5) * 3.4
    const flower = bed.palette[Math.floor(random() * bed.palette.length)]
    return {
      x,
      z,
      groundY: -0.34,
      height: 0.4 + random() * 0.25,
      scale: 0.68 + random() * 0.38,
      rotation: (random() - 0.5) * 0.8,
      phase: random() * Math.PI * 2,
      color: flower.color,
      centerColor: ['daisy', 'cosmos'].includes(flower.species) ? '#d9ac60' : '#e5c985',
      shade: 0.93 + random() * 0.13,
    }
  }))
  const palette = beds.flatMap((bed) => bed.palette)
  const random = randomFromSeed(8043)
  const scatteredFlowers = Array.from({ length: 240 }, () => {
    const x = (random() - 0.5) * 17
    let z = -5.8 + random() * 14.5
    if (Math.abs(x) < 1.7 && z > -0.5 && z < 2.8) {
      z = -1.6 - random() * 2.4
    }
    const flower = palette[Math.floor(random() * palette.length)]
    return {
      x,
      z,
      groundY: -0.34,
      height: 0.34 + random() * 0.3,
      scale: 0.52 + random() * 0.56,
      rotation: (random() - 0.5) * 1.1,
      phase: random() * Math.PI * 2,
      color: flower.color,
      centerColor: ['daisy', 'cosmos'].includes(flower.species) ? '#d9ac60' : '#e5c985',
      shade: 0.9 + random() * 0.18,
    }
  })

  return [...clusteredFlowers, ...scatteredFlowers]
}

function randomFromSeed(seed) {
  let state = Math.floor(Math.abs(seed)) + 1
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

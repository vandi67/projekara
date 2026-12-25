import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createLeafGeometry, createPetalGeometry } from './geometry'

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

  useEffect(() => {
    if (!stems.current || !petals.current || !centers.current || !leaves.current) return

    flowers.forEach((flower, index) => {
      dummy.position.set(flower.x, flower.groundY + flower.height / 2, flower.z)
      dummy.rotation.set(0, flower.rotation, 0)
      dummy.scale.set(flower.scale, flower.height, flower.scale)
      dummy.updateMatrix()
      stems.current.setMatrixAt(index, dummy.matrix)
      stems.current.setColorAt(index, new THREE.Color('#738c69').multiplyScalar(flower.shade))

      dummy.position.set(flower.x, flower.groundY + flower.height, flower.z + 0.02)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(flower.scale, flower.scale, flower.scale)
      dummy.updateMatrix()
      centers.current.setMatrixAt(index, dummy.matrix)
      centers.current.setColorAt(index, new THREE.Color(flower.centerColor))

      for (let petal = 0; petal < 6; petal += 1) {
        const angle = (petal / 6) * Math.PI * 2 + flower.rotation
        dummy.position.set(
          flower.x + Math.sin(angle) * 0.012 * flower.scale,
          flower.groundY + flower.height,
          flower.z + 0.025,
        )
        dummy.rotation.set(0, 0, -angle)
        dummy.scale.set(flower.scale * 0.78, flower.scale * 0.78, flower.scale * 0.2)
        dummy.updateMatrix()
        const instance = index * 6 + petal
        petals.current.setMatrixAt(instance, dummy.matrix)
        petals.current.setColorAt(instance, new THREE.Color(flower.color).multiplyScalar(0.94 + (petal % 3) * 0.035))
      }

      for (let leaf = 0; leaf < 2; leaf += 1) {
        const side = leaf === 0 ? -1 : 1
        dummy.position.set(
          flower.x + side * 0.025 * flower.scale,
          flower.groundY + flower.height * (leaf === 0 ? 0.34 : 0.56),
          flower.z + 0.018,
        )
        dummy.rotation.set(0, 0, side * 1.08)
        dummy.scale.set(flower.scale * 0.66, flower.scale * 0.7, flower.scale * 0.18)
        dummy.updateMatrix()
        leaves.current.setMatrixAt(index * 2 + leaf, dummy.matrix)
        leaves.current.setColorAt(index * 2 + leaf, new THREE.Color(leaf === 0 ? '#829d70' : '#9aab79').multiplyScalar(flower.shade))
      }
    })

    for (const mesh of [stems.current, petals.current, centers.current, leaves.current]) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }, [dummy, flowers])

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
  return beds.flatMap((bed) => Array.from({ length: 24 }, (_, index) => {
    const column = index % 6
    const row = Math.floor(index / 6)
    const seed = bed.seed * 131 + index * 17
    const random = randomFromSeed(seed)
    const x = bed.center[0] + (column - 2.5) * 0.27 + (random() - 0.5) * 0.15
    const z = bed.center[1] + (row - 1.5) * 0.31 + (random() - 0.5) * 0.16
    const flower = bed.palette[(column + row + 1) % bed.palette.length]
    return {
      x,
      z,
      groundY: -0.34,
      height: 0.42 + random() * 0.2,
      scale: 0.7 + random() * 0.32,
      rotation: (random() - 0.5) * 0.8,
      color: flower.color,
      centerColor: flower.species === 'daisy' ? '#d9ac60' : '#e5c985',
      shade: 0.93 + random() * 0.13,
    }
  }))
}

function randomFromSeed(seed) {
  let state = Math.floor(Math.abs(seed)) + 1
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

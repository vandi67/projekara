import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { flightPath } from './flightPath'

export function Butterfly({ progressRef, visible }) {
  const butterfly = useRef()
  const leftWing = useRef()
  const rightWing = useRef()
  const leftAntenna = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.018, 0.055, 0.015),
    new THREE.Vector3(-0.045, 0.14, 0.025),
    new THREE.Vector3(-0.11, 0.18, 0.025),
  ]), [])
  const rightAntenna = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.018, 0.055, 0.015),
    new THREE.Vector3(0.045, 0.14, 0.025),
    new THREE.Vector3(0.11, 0.18, 0.025),
  ]), [])

  useFrame((state) => {
    if (!butterfly.current || !visible) return
    const time = state.clock.elapsedTime
    const point = flightPath.getPoint(Math.min(progressRef.current.value, 1))
    point.y += Math.sin(time * 1.8) * 0.07
    butterfly.current.position.copy(point)
    butterfly.current.rotation.z = Math.sin(time * 0.95) * 0.1
    if (leftWing.current && rightWing.current) {
      const flap = Math.sin(time * 11) * 0.68
      leftWing.current.rotation.y = -0.16 - flap
      rightWing.current.rotation.y = 0.16 + flap
    }
  })

  return (
    <group ref={butterfly} visible={visible} scale={0.52}>
      <mesh position={[0, 0, 0.035]} scale={[0.045, 0.22, 0.045]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color="#735965" roughness={0.74} />
      </mesh>
      <mesh ref={leftWing} position={[-0.045, 0.08, 0]} rotation={[0, -0.16, 0]}>
        <sphereGeometry args={[0.22, 16, 12]} />
        <meshPhysicalMaterial color="#e5acc4" roughness={0.38} clearcoat={0.2} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={rightWing} position={[0.045, 0.08, 0]} rotation={[0, 0.16, 0]}>
        <sphereGeometry args={[0.22, 16, 12]} />
        <meshPhysicalMaterial color="#cdb6dd" roughness={0.38} clearcoat={0.2} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-0.025, 0.22, 0.01]} rotation={[0, 0, -0.35]}>
        <tubeGeometry args={[leftAntenna, 12, 0.006, 5, false]} />
        <meshStandardMaterial color="#725866" />
      </mesh>
      <mesh position={[0.025, 0.22, 0.01]} rotation={[0, 0, 0.35]}>
        <tubeGeometry args={[rightAntenna, 12, 0.006, 5, false]} />
        <meshStandardMaterial color="#725866" />
      </mesh>
    </group>
  )
}

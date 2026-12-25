import * as THREE from 'three'

export const flightPath = new THREE.CubicBezierCurve3(
  new THREE.Vector3(-4.4, 1.2, 1.6),
  new THREE.Vector3(-3.2, 3.8, 0.4),
  new THREE.Vector3(2.4, 2.5, 1),
  new THREE.Vector3(0.35, 2.1, 0.5),
)

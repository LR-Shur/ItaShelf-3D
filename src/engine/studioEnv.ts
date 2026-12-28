import * as THREE from 'three'
import type { LedMoodPreset } from '../types/shelf'

/**
 * Generates an HDR-like procedural studio softbox environment map via PMREMGenerator.
 * Zero external HDRI downloads, instant load, crisp specular strips across glass, acrylic, and metallic foil.
 */
export function createStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  mood: LedMoodPreset
): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()

  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color(mood.backdropBottom)

  const panels: Array<{
    pos: [number, number, number]
    rot: [number, number, number]
    scale: [number, number, number]
    color: string
  }> = [
    // Overhead architectural gallery softbox
    { pos: [0, 9, 2.5], rot: [Math.PI / 2, 0, 0], scale: [12, 4.5, 1], color: mood.ledColor },
    // Left warm/tinted vertical edge softbox (makes acrylic bevels sing)
    { pos: [-9, 2.2, 4.5], rot: [0, Math.PI / 2.4, 0], scale: [6.5, 10, 1], color: mood.secondaryColor },
    // Right crisp key softbox
    { pos: [9, 2.5, 4.0], rot: [0, -Math.PI / 2.4, 0], scale: [6.5, 10, 1], color: '#ffffff' },
    // Upper front specular catchlight bar (gives metallic badge rims & foil crisp shine)
    { pos: [0, 5.5, 8.5], rot: [Math.PI / 4, 0, 0], scale: [10, 1.8, 1], color: '#fff9ef' },
    // Rear rim strip matching LED mood
    { pos: [0, 2.5, -9.5], rot: [0, 0, 0], scale: [13, 5.5, 1], color: mood.ledColor },
    // Lower dark matte studio bounce
    { pos: [0, -8, 0], rot: [-Math.PI / 2, 0, 0], scale: [18, 18, 1], color: mood.ambientColor },
  ]

  const planeGeo = new THREE.PlaneGeometry(1, 1)
  const mats: THREE.Material[] = []

  for (const p of panels) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.color),
      side: THREE.DoubleSide,
    })
    mats.push(mat)
    const mesh = new THREE.Mesh(planeGeo, mat)
    mesh.position.set(...p.pos)
    mesh.rotation.set(...p.rot)
    mesh.scale.set(...p.scale)
    envScene.add(mesh)
  }

  const envRT = pmrem.fromScene(envScene, 0.04)

  planeGeo.dispose()
  mats.forEach((m) => m.dispose())
  pmrem.dispose()

  return envRT
}

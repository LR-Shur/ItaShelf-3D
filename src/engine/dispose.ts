import * as THREE from 'three'

const TEXTURE_PROPS = [
  'map',
  'alphaMap',
  'emissiveMap',
  'roughnessMap',
  'metalnessMap',
  'normalMap',
  'bumpMap',
  'envMap',
  'aoMap',
  'lightMap',
  'displacementMap',
  'clearcoatNormalMap',
] as const

function collectMaterialTextures(mat: THREE.Material, textures: Set<THREE.Texture>): void {
  const rec = mat as unknown as Record<string, unknown>
  for (const key of TEXTURE_PROPS) {
    const tex = rec[key]
    if (tex instanceof THREE.Texture) {
      textures.add(tex)
    }
  }
  if (mat instanceof THREE.ShaderMaterial) {
    for (const uniform of Object.values(mat.uniforms)) {
      if (uniform && uniform.value instanceof THREE.Texture) {
        textures.add(uniform.value)
      }
    }
  }
}

export function disposeObject3D(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>()
  const materials = new Set<THREE.Material>()
  const textures = new Set<THREE.Texture>()

  root.traverse((obj) => {
    const withGeo = obj as { geometry?: THREE.BufferGeometry }
    if (withGeo.geometry instanceof THREE.BufferGeometry) {
      geometries.add(withGeo.geometry)
    }
    const withMat = obj as { material?: THREE.Material | THREE.Material[] }
    if (Array.isArray(withMat.material)) {
      withMat.material.forEach((m) => materials.add(m))
    } else if (withMat.material instanceof THREE.Material) {
      materials.add(withMat.material)
    }
  })

  materials.forEach((m) => collectMaterialTextures(m, textures))
  textures.forEach((t) => {
    if (!t.userData?.shared) {
      t.dispose()
    }
  })
  materials.forEach((m) => m.dispose())
  geometries.forEach((g) => g.dispose())
}

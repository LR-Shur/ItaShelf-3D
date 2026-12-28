import * as THREE from 'three'
import { createArtTexture } from '../art/proceduralArt'
import { QUICKSAND_PALETTE_MAP } from '../data/presets'
import type { ShelfItem } from '../types/shelf'
import {
  FOIL_ART_FRAG,
  FOIL_ART_VERT,
  HOLO_BADGE_FRAG,
  HOLO_BADGE_VERT,
  QUICKSAND_FRAG,
  QUICKSAND_VERT,
} from './shaders'

export interface GoodsUpdateContext {
  dt: number
  elapsed: number
  tiltX: number
  tiltY: number
  shakeEnergy: number
  sweepEnergy: number
  camDirDeltaX: number
  camDirDeltaY: number
  finishMode: number
  ledColor: THREE.Color
}

export interface BuiltGoodsHandle {
  group: THREE.Group
  type: ShelfItem['type']
  inspectCameraDistance: number
  update: (ctx: GoodsUpdateContext) => void
  triggerShake: (strength?: number) => void
  setEaselVisible?: (visible: boolean) => void
}

// ============================================================================
// Shared Geometry Helpers (Rounded Rect, Arch Slab, Miniature Acrylic Easel, Soft Contact Shadow)
// ============================================================================

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape()
  const hw = width / 2
  const hh = height / 2
  const r = Math.min(radius, hw * 0.45, hh * 0.45)

  s.moveTo(-hw + r, -hh)
  s.lineTo(hw - r, -hh)
  s.quadraticCurveTo(hw, -hh, hw, -hh + r)
  s.lineTo(hw, hh - r)
  s.quadraticCurveTo(hw, hh, hw - r, hh)
  s.lineTo(-hw + r, hh)
  s.quadraticCurveTo(-hw, hh, -hw, hh - r)
  s.lineTo(-hw, -hh + r)
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh)
  return s
}

function createArchPlateShape(width: number, height: number): THREE.Shape {
  const s = new THREE.Shape()
  const hw = width / 2
  const archR = hw
  const straightH = Math.max(0.25, height - archR)
  const rBottom = Math.min(0.05, hw * 0.2)

  s.moveTo(-hw + rBottom, 0)
  s.lineTo(hw - rBottom, 0)
  s.quadraticCurveTo(hw, 0, hw, rBottom)
  s.lineTo(hw, straightH)
  s.absarc(0, straightH, archR, 0, Math.PI, false)
  s.lineTo(-hw, rBottom)
  s.quadraticCurveTo(-hw, 0, -hw + rBottom, 0)
  return s
}

let cachedShadowTex: THREE.CanvasTexture | null = null
function getSoftShadowTexture(): THREE.CanvasTexture {
  if (cachedShadowTex) return cachedShadowTex
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60)
    g.addColorStop(0, 'rgba(0, 0, 0, 0.56)')
    g.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)')
    g.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.userData = { shared: true }
  cachedShadowTex = tex
  return tex
}

function createContactShadowMesh(width: number, depth: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, depth)
  const mat = new THREE.MeshBasicMaterial({
    map: getSoftShadowTexture(),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.004
  mesh.renderOrder = 2
  return mesh
}

/**
 * Miniature crystal-clear tabletop acrylic easel so badges & shikishi rest authentically on glass shelves!
 */
function createMiniAcrylicEasel(width: number, height: number): THREE.Group {
  const easel = new THREE.Group()
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#eaf4ff'),
    transparent: true,
    opacity: 0.34,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
  })

  // Flat base plate resting on y = 0
  const baseGeo = new THREE.BoxGeometry(width * 0.62, 0.024, 0.34)
  const base = new THREE.Mesh(baseGeo, mat)
  base.position.set(0, 0.012, -0.02)
  base.renderOrder = 4
  easel.add(base)

  // Front lip stopper keeping collectible seated
  const lipGeo = new THREE.BoxGeometry(width * 0.54, 0.068, 0.026)
  const lip = new THREE.Mesh(lipGeo, mat)
  lip.position.set(0, 0.044, 0.13)
  lip.renderOrder = 4
  easel.add(lip)

  // Two angled rear support struts
  const strutGeo = new THREE.BoxGeometry(0.036, height * 0.62, 0.028)
  for (const side of [-1, 1]) {
    const strut = new THREE.Mesh(strutGeo, mat)
    strut.position.set(side * width * 0.19, height * 0.3, -0.11)
    strut.rotation.x = -0.24
    strut.renderOrder = 4
    easel.add(strut)
  }

  return easel
}

function getSourceAspect(art: ShelfItem['art']): number {
  return art.kind === 'upload' ? art.aspectRatio : 1.0
}

// ============================================================================
// Procedural Detail Textures (Engraved Pedestal, Brick Foil Frame, Washi Back, Polaroid Frame)
// ============================================================================

function createEngravedPedestalTexture(item: ShelfItem): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512)
    const grad = ctx.createRadialGradient(256, 256, 18, 256, 256, 246)
    grad.addColorStop(0, 'rgba(255, 252, 246, 0.22)')
    grad.addColorStop(0.7, 'rgba(240, 218, 168, 0.14)')
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.36)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(256, 256, 244, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = 'rgba(255, 246, 232, 0.62)'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(256, 256, 222, 0, Math.PI * 2)
    ctx.stroke()

    ctx.setLineDash([6, 10])
    ctx.strokeStyle = 'rgba(240, 212, 148, 0.56)'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.arc(256, 256, 198, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])

    // Engraved center slot outline
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'
    ctx.fillRect(178, 246, 156, 20)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)'
    ctx.lineWidth = 2
    ctx.strokeRect(178, 246, 156, 20)

    ctx.fillStyle = 'rgba(255, 246, 228, 0.85)'
    ctx.textAlign = 'center'
    ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText('ITASHELF · EDITION', 256, 150)
    ctx.fillStyle = 'rgba(240, 214, 152, 0.88)'
    ctx.fillText(item.serialCode, 256, 376)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createQuicksandFrameTexture(item: ShelfItem): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 700
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.clearRect(0, 0, 512, 700)
    ctx.strokeStyle = 'rgba(255, 242, 204, 0.82)'
    ctx.lineWidth = 4
    ctx.strokeRect(20, 20, 472, 660)

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)'
    ctx.lineWidth = 1.6
    ctx.strokeRect(32, 32, 448, 636)

    // Delicate 4-corner star dots
    const corners: Array<[number, number]> = [
      [34, 34],
      [478, 34],
      [34, 666],
      [478, 666],
    ]
    ctx.fillStyle = 'rgba(255, 245, 214, 0.94)'
    for (const [cx, cy] of corners) {
      ctx.beginPath()
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.fillStyle = 'rgba(255, 248, 232, 0.88)'
    ctx.font = '600 17px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.textAlign = 'center'
    ctx.fillText(`QUICKSAND · ${item.serialCode}`, 256, 650)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createShikishiBackTexture(item: ShelfItem): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#efe7d7'
    ctx.fillRect(0, 0, 512, 512)

    // Traditional flecked Japanese washi gold/silver leaf specks
    for (let i = 0; i < 150; i++) {
      const x = (i * 197.3) % 512
      const y = (i * 311.7) % 512
      ctx.fillStyle = i % 3 === 0 ? 'rgba(204, 166, 86, 0.38)' : 'rgba(150, 140, 124, 0.22)'
      ctx.fillRect(x, y, 2 + (i % 5), 2 + ((i * 3) % 4))
    }

    ctx.strokeStyle = 'rgba(186, 146, 66, 0.54)'
    ctx.lineWidth = 4
    ctx.strokeRect(28, 28, 456, 456)

    ctx.fillStyle = '#5c4b32'
    ctx.textAlign = 'center'
    ctx.font = '600 22px Georgia, serif'
    ctx.fillText('ITASHELF · COLLECTOR BOARD', 256, 224)

    ctx.fillStyle = '#8b6c39'
    ctx.font = '500 16px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(`SERIAL ${item.serialCode} · 24K GILDED`, 256, 266)

    // Minimal geometric vermilion seal stamp
    ctx.strokeStyle = 'rgba(186, 70, 58, 0.78)'
    ctx.lineWidth = 3
    ctx.strokeRect(228, 304, 56, 56)
    ctx.fillStyle = 'rgba(186, 70, 58, 0.85)'
    ctx.font = '700 22px Georgia, serif'
    ctx.fillText('藏', 256, 340)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createPolaroidOverlayTexture(item: ShelfItem): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 640
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.clearRect(0, 0, 512, 640)

    // Crisp translucent white frosted Polaroid film border
    ctx.fillStyle = 'rgba(250, 250, 255, 0.86)'
    ctx.fillRect(0, 0, 512, 42) // top
    ctx.fillRect(0, 0, 38, 640) // left
    ctx.fillRect(474, 0, 38, 640) // right
    ctx.fillRect(0, 494, 512, 146) // iconic wide bottom Polaroid caption bar

    // Inner metallic foil aperture line
    ctx.strokeStyle = 'rgba(232, 206, 142, 0.85)'
    ctx.lineWidth = 3
    ctx.strokeRect(38, 42, 436, 452)

    // Minimal stamped caption & serial on bottom bar
    ctx.fillStyle = '#252630'
    ctx.textAlign = 'left'
    ctx.font = '600 21px system-ui, -apple-system, sans-serif'
    ctx.fillText(item.title.slice(0, 22), 42, 558)

    ctx.fillStyle = '#737688'
    ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(`INSTANT CLEAR · ${item.serialCode}`, 42, 594)

    // Metallic foil star stamp on bottom right
    ctx.fillStyle = '#d4a94f'
    ctx.beginPath()
    const cx = 446
    const cy = 568
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2
      const r = i % 2 === 0 ? 18 : 6
      const x = cx + Math.cos(a) * r
      const y = cy + Math.sin(a) * r
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// ============================================================================
// 1. 58mm Double-Flash Rainbow Holo Tin Badge
// ============================================================================
export function buildHoloBadge(
  item: ShelfItem,
  maxAnisotropy: number,
  initialFinishMode: number,
  initialLedColor: THREE.Color
): BuiltGoodsHandle {
  const root = new THREE.Group()
  const radius = 0.5

  // Soft shelf shadow + miniature clear acrylic display easel
  const shadow = createContactShadowMesh(0.95, 0.56)
  root.add(shadow)

  const easel = createMiniAcrylicEasel(0.76, 0.82)
  root.add(easel)

  // Tilted badge assembly resting naturally in easel lip
  const badgeBody = new THREE.Group()
  badgeBody.position.set(0, radius + 0.04, 0.02)
  badgeBody.rotation.x = -0.22
  root.add(badgeBody)

  // Curved spherical cap dome with planar circular UVs (zero portrait warping!)
  const capAngle = 0.45
  const sphereR = radius / Math.sin(capAngle)
  const domeGeo = new THREE.SphereGeometry(sphereR, 64, 28, 0, Math.PI * 2, 0, capAngle)
  domeGeo.rotateX(Math.PI / 2)
  const posAttr = domeGeo.attributes.position
  const uvAttr = domeGeo.attributes.uv
  const domeBaseZ = sphereR * Math.cos(capAngle)

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i)
    const y = posAttr.getY(i)
    const z = posAttr.getZ(i)
    posAttr.setZ(i, (z - domeBaseZ) * 0.72)
    uvAttr.setXY(i, x / (radius * 2) + 0.5, y / (radius * 2) + 0.5)
  }
  posAttr.needsUpdate = true
  uvAttr.needsUpdate = true
  domeGeo.computeVertexNormals()

  const artTex = createArtTexture(item.art, maxAnisotropy)
  const holoMat = new THREE.ShaderMaterial({
    vertexShader: HOLO_BADGE_VERT,
    fragmentShader: HOLO_BADGE_FRAG,
    uniforms: {
      uMap: { value: artTex },
      uTime: { value: 0 },
      uSweep: { value: 0 },
      uHoloStrength: { value: item.holoIntensity },
      uFinishMode: { value: initialFinishMode },
      uImgAspect: { value: getSourceAspect(item.art) },
      uTilt: { value: new THREE.Vector2(0, 0) },
      uAccent: { value: new THREE.Color(item.accentColor) },
      uLedColor: { value: initialLedColor.clone() },
    },
  })

  const domeMesh = new THREE.Mesh(domeGeo, holoMat)
  domeMesh.position.z = 0.018
  domeMesh.renderOrder = 3
  badgeBody.add(domeMesh)

  // Crimped brushed-tin silver rim
  const rimGeo = new THREE.TorusGeometry(radius, 0.028, 20, 72)
  const metalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e2e8f2'),
    metalness: 0.94,
    roughness: 0.18,
    envMapIntensity: 1.85,
  })
  const rimMesh = new THREE.Mesh(rimGeo, metalMat)
  rimMesh.position.z = 0.008
  rimMesh.renderOrder = 3
  badgeBody.add(rimMesh)

  // Metallic tin backplate + 3D safety pin clasp (reward for 360° orbit!)
  const backGeo = new THREE.CylinderGeometry(radius * 0.985, radius * 0.95, 0.038, 56)
  backGeo.rotateX(Math.PI / 2)
  const backMetalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c3cbd8'),
    metalness: 0.88,
    roughness: 0.3,
    envMapIntensity: 1.4,
  })
  const backPlate = new THREE.Mesh(backGeo, backMetalMat)
  backPlate.position.z = -0.012
  backPlate.renderOrder = 3
  badgeBody.add(backPlate)

  // Pin bar + twin clasps
  const pinWireGeo = new THREE.CylinderGeometry(0.01, 0.01, radius * 1.32, 10)
  pinWireGeo.rotateZ(Math.PI / 2)
  const pinWire = new THREE.Mesh(pinWireGeo, metalMat)
  pinWire.position.set(0, 0.03, -0.05)
  badgeBody.add(pinWire)

  const claspGeo = new THREE.BoxGeometry(0.075, 0.068, 0.048)
  const claspL = new THREE.Mesh(claspGeo, metalMat)
  claspL.position.set(-radius * 0.6, 0.03, -0.042)
  const claspR = new THREE.Mesh(claspGeo, metalMat)
  claspR.position.set(radius * 0.6, 0.03, -0.042)
  badgeBody.add(claspL, claspR)

  let localSweep = 0

  return {
    group: root,
    type: 'badge',
    inspectCameraDistance: 2.35,
    setEaselVisible: (visible: boolean) => {
      easel.visible = visible
      shadow.visible = visible
      badgeBody.rotation.x = visible ? -0.22 : 0
      badgeBody.position.y = visible ? radius + 0.04 : 0
    },
    triggerShake: (strength = 1.0) => {
      localSweep = Math.min(1.4, localSweep + strength)
    },
    update: (ctx) => {
      localSweep *= Math.exp(-ctx.dt * 2.0)
      if (localSweep < 0.002) localSweep = 0
      const sweep = Math.max(ctx.sweepEnergy, localSweep)

      holoMat.uniforms.uTime.value = ctx.elapsed
      holoMat.uniforms.uSweep.value = sweep
      holoMat.uniforms.uFinishMode.value = ctx.finishMode
      holoMat.uniforms.uTilt.value.set(ctx.tiltX, ctx.tiltY)
      holoMat.uniforms.uLedColor.value.copy(ctx.ledColor)

      // Subtle living micro-glint sway when swept
      badgeBody.rotation.y = Math.sin(ctx.elapsed * 14) * 0.12 * sweep + ctx.tiltX * 0.07
      badgeBody.rotation.z = Math.cos(ctx.elapsed * 12) * 0.05 * sweep
    },
  }
}

// ============================================================================
// 2. Physics Gravity Quicksand Mahjong Acrylic Brick (1,250+ Glitter & Sequin Particles!)
// ============================================================================
export function buildQuicksandMahjong(
  item: ShelfItem,
  maxAnisotropy: number,
  pixelRatio: number,
  initialFinishMode: number,
  initialLedColor: THREE.Color,
  particleCount = 1250
): BuiltGoodsHandle {
  const root = new THREE.Group()

  const brickW = 0.94
  const brickH = 1.32
  const brickD = 0.25 // Authentic chunky 18mm mahjong acrylic tile proportion!

  const shadow = createContactShadowMesh(1.06, 0.54)
  root.add(shadow)

  const body = new THREE.Group()
  body.position.set(0, brickH / 2 + 0.018, 0)
  root.add(body)

  // 1. Thick crystal-clear beveled acrylic chamber shell
  const brickShape = createRoundedRectShape(brickW, brickH, 0.068)
  const blockGeo = new THREE.ExtrudeGeometry(brickShape, {
    depth: brickD,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.018,
    bevelThickness: 0.018,
  })
  blockGeo.translate(0, 0, -brickD / 2)

  const acrylicShellMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#eef7ff'),
    transparent: true,
    opacity: 0.2,
    roughness: 0.035,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    envMapIntensity: 2.5,
    depthWrite: false,
  })
  const blockMesh = new THREE.Mesh(blockGeo, acrylicShellMat)
  blockMesh.renderOrder = 6
  body.add(blockMesh)

  // Prism optical rim edges
  const edgeGeo = new THREE.EdgesGeometry(blockGeo, 24)
  const edgeMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(item.accentColor),
    transparent: true,
    opacity: 0.56,
  })
  const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat)
  edgeLines.renderOrder = 7
  body.add(edgeLines)

  // 2. Laminated rear illustration seated behind fluid chamber
  const artTex = createArtTexture(item.art, maxAnisotropy)
  const artW = brickW - 0.08
  const artH = brickH - 0.08
  const artGeo = new THREE.PlaneGeometry(artW, artH)
  const artMat = new THREE.ShaderMaterial({
    vertexShader: FOIL_ART_VERT,
    fragmentShader: FOIL_ART_FRAG,
    uniforms: {
      uMap: { value: artTex },
      uTime: { value: 0 },
      uSweep: { value: 0 },
      uFinishMode: { value: initialFinishMode },
      uFoilAmount: { value: 0.34 },
      uAlphaCutoff: { value: 0.0 },
      uOpacity: { value: 1.0 },
      uImgAspect: { value: getSourceAspect(item.art) },
      uPlaneAspect: { value: artW / artH },
      uTilt: { value: new THREE.Vector2(0, 0) },
      uAccent: { value: new THREE.Color(item.accentColor) },
      uLedColor: { value: initialLedColor.clone() },
    },
  })
  const artMesh = new THREE.Mesh(artGeo, artMat)
  artMesh.position.z = -brickD * 0.32
  artMesh.renderOrder = 3
  body.add(artMesh)

  // Glossy pearl-white mahjong tile backing (visible when rotating 180°)
  const pearlBackMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f4efe5'),
    roughness: 0.16,
    metalness: 0.12,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.4,
  })
  const pearlBack = new THREE.Mesh(artGeo, pearlBackMat)
  pearlBack.position.z = -brickD * 0.34
  pearlBack.rotation.y = Math.PI
  pearlBack.renderOrder = 3
  body.add(pearlBack)

  // Etched gilded border overlay on front acrylic face
  const frameTex = createQuicksandFrameTexture(item)
  const frameMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(brickW - 0.03, brickH - 0.03),
    new THREE.MeshBasicMaterial({
      map: frameTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  )
  frameMesh.position.z = brickD / 2 + 0.019
  frameMesh.renderOrder = 7
  body.add(frameMesh)

  // 3. 1,250 Physical Fluid Quicksand Micro-Glitter & Sequin Particles
  const halfW = (brickW - 0.14) / 2
  const halfH = (brickH - 0.14) / 2
  const zMin = -brickD * 0.26
  const zMax = brickD * 0.38

  const positions = new Float32Array(particleCount * 3)
  const velocities = new Float32Array(particleCount * 3)
  const colors = new Float32Array(particleCount * 3)
  const sizes = new Float32Array(particleCount)
  const phases = new Float32Array(particleCount)
  const shapes = new Float32Array(particleCount)
  const masses = new Float32Array(particleCount)

  const paletteDef = QUICKSAND_PALETTE_MAP[item.quicksandPalette]
  const paletteColors = paletteDef.colors.map((hex) => new THREE.Color(hex))

  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3
    positions[i3] = (Math.random() * 2 - 1) * halfW
    positions[i3 + 1] = (Math.random() * 2 - 1) * halfH
    positions[i3 + 2] = zMin + Math.random() * (zMax - zMin)

    velocities[i3] = (Math.random() - 0.5) * 0.18
    velocities[i3 + 1] = -0.08 - Math.random() * 0.25
    velocities[i3 + 2] = (Math.random() - 0.5) * 0.05

    const c = paletteColors[i % paletteColors.length]
    colors[i3] = c.r
    colors[i3 + 1] = c.g
    colors[i3 + 2] = c.b

    const r = Math.random()
    if (r < 0.68) {
      // Fine liquid glitter dust
      shapes[i] = 0
      sizes[i] = 0.72 + Math.random() * 0.88
      masses[i] = 0.68 + Math.random() * 0.45
    } else if (r < 0.88) {
      // 4-point starlight diamond sparkle
      shapes[i] = 1
      sizes[i] = 1.45 + Math.random() * 1.1
      masses[i] = 0.85 + Math.random() * 0.45
    } else {
      // Chunkier holographic hexagonal sequin
      shapes[i] = 2
      sizes[i] = 1.75 + Math.random() * 1.2
      masses[i] = 1.05 + Math.random() * 0.45
    }
    phases[i] = Math.random() * Math.PI * 2
  }

  const ptsGeo = new THREE.BufferGeometry()
  ptsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  ptsGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
  ptsGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
  ptsGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
  ptsGeo.setAttribute('aShape', new THREE.BufferAttribute(shapes, 1))

  const ptsMat = new THREE.ShaderMaterial({
    vertexShader: QUICKSAND_VERT,
    fragmentShader: QUICKSAND_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uSparkleBoost: { value: 0 },
      uTilt: { value: new THREE.Vector2(0, 0) },
      uFinishMode: { value: initialFinishMode },
    },
  })

  const quicksandPoints = new THREE.Points(ptsGeo, ptsMat)
  quicksandPoints.renderOrder = 5
  body.add(quicksandPoints)

  let localShake = 0.55

  const triggerShake = (strength = 1.0) => {
    localShake = Math.min(1.5, localShake + strength)
    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3
      const angle = Math.random() * Math.PI * 2
      const speed = (0.45 + Math.random() * 1.45) * strength
      velocities[i3] += Math.cos(angle) * speed
      velocities[i3 + 1] += (0.62 + Math.random() * 1.55) * strength
      velocities[i3 + 2] += (Math.random() - 0.5) * 0.34 * strength
    }
  }

  // Kick off with a graceful initial suspension so the brick looks immediately alive on load
  triggerShake(0.65)

  return {
    group: root,
    type: 'quicksand',
    inspectCameraDistance: 2.75,
    setEaselVisible: (visible: boolean) => {
      shadow.visible = visible
      body.position.y = visible ? brickH / 2 + 0.018 : 0
    },
    triggerShake,
    update: (ctx) => {
      localShake *= Math.exp(-ctx.dt * 2.0)
      if (localShake < 0.002) localShake = 0
      const shakePower = Math.max(ctx.shakeEnergy, localShake)

      ptsMat.uniforms.uTime.value = ctx.elapsed
      ptsMat.uniforms.uSparkleBoost.value = shakePower
      ptsMat.uniforms.uTilt.value.set(ctx.tiltX, ctx.tiltY)
      ptsMat.uniforms.uFinishMode.value = ctx.finishMode

      artMat.uniforms.uTime.value = ctx.elapsed
      artMat.uniforms.uSweep.value = Math.max(ctx.sweepEnergy, shakePower * 0.7)
      artMat.uniforms.uFinishMode.value = ctx.finishMode
      artMat.uniforms.uTilt.value.set(ctx.tiltX, ctx.tiltY)
      artMat.uniforms.uLedColor.value.copy(ctx.ledColor)

      // Tactile physical rattle animation when shaken
      if (shakePower > 0.01) {
        body.position.x = Math.sin(ctx.elapsed * 34) * 0.042 * shakePower
        body.rotation.z = Math.sin(ctx.elapsed * 28) * 0.075 * shakePower
        edgeMat.opacity = 0.56 + shakePower * 0.36
      } else {
        body.position.x *= 0.84
        body.rotation.z *= 0.84
        edgeMat.opacity = 0.56
      }

      // Gravity vector smoothly tilts with mouse / phone gyroscope!
      const gravX = THREE.MathUtils.clamp(ctx.tiltX * 0.52, -0.58, 0.58)
      const gravY = THREE.MathUtils.clamp(-0.34 + ctx.tiltY * 0.24, -0.62, 0.28)
      const orbitSpeed = Math.hypot(ctx.camDirDeltaX, ctx.camDirDeltaY)

      const posAttr = ptsGeo.attributes.position as THREE.BufferAttribute
      const arr = posAttr.array as Float32Array
      const dt = ctx.dt

      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3
        const phase = phases[i]
        const mass = masses[i]

        // Viscous fluid convection swirl + gravity + orbit agitation
        const swirlX = Math.sin(ctx.elapsed * 1.35 + phase + arr[i3 + 1] * 3.1) * 0.095
        const swirlZ = Math.cos(ctx.elapsed * 1.1 + phase + arr[i3] * 3.4) * 0.045

        velocities[i3] += (gravX * mass + swirlX - ctx.camDirDeltaX * 9.5) * dt
        velocities[i3 + 1] += (gravY * mass - ctx.camDirDeltaY * 8.0) * dt
        velocities[i3 + 2] += swirlZ * dt

        // Wake settled particles when orbiting or tilting vigorously
        if (orbitSpeed > 0.012 && arr[i3 + 1] < -halfH + 0.22) {
          velocities[i3 + 1] += orbitSpeed * 7.8 * (0.45 + (i % 7) * 0.1)
          velocities[i3] += Math.sin(phase * 3.3) * orbitSpeed * 6.5
        }

        // Viscous mineral oil drag (lighter glitter drifts more slowly)
        const drag = Math.exp(-dt * (2.25 - mass * 0.35))
        velocities[i3] *= drag
        velocities[i3 + 1] *= drag
        velocities[i3 + 2] *= drag

        arr[i3] += velocities[i3] * dt
        arr[i3 + 1] += velocities[i3 + 1] * dt
        arr[i3 + 2] += velocities[i3 + 2] * dt

        // Sealed acrylic wall collisions
        if (arr[i3] < -halfW) {
          arr[i3] = -halfW
          velocities[i3] = Math.abs(velocities[i3]) * 0.42
        } else if (arr[i3] > halfW) {
          arr[i3] = halfW
          velocities[i3] = -Math.abs(velocities[i3]) * 0.42
        }

        if (arr[i3 + 1] < -halfH) {
          // Gentle hourglass shimmer trickle keeps top waterfall subtly alive while maintaining a shimmering sand bed
          if (Math.random() < 0.014 + orbitSpeed * 0.65) {
            arr[i3 + 1] = halfH - Math.random() * 0.05
            arr[i3] = (Math.random() * 2 - 1) * halfW
            velocities[i3 + 1] = -0.04 - Math.random() * 0.12
          } else {
            arr[i3 + 1] = -halfH + Math.random() * 0.015
            velocities[i3 + 1] = Math.abs(velocities[i3 + 1]) * 0.14
            velocities[i3] *= 0.82
          }
        } else if (arr[i3 + 1] > halfH) {
          arr[i3 + 1] = halfH
          velocities[i3 + 1] = -Math.abs(velocities[i3 + 1]) * 0.32
        }

        if (arr[i3 + 2] < zMin) {
          arr[i3 + 2] = zMin
          velocities[i3 + 2] = Math.abs(velocities[i3 + 2]) * 0.35
        } else if (arr[i3 + 2] > zMax) {
          arr[i3 + 2] = zMax
          velocities[i3 + 2] = -Math.abs(velocities[i3 + 2]) * 0.35
        }
      }

      posAttr.needsUpdate = true
    },
  }
}

// ============================================================================
// 3. Double-Layer Beveled Acrylic Standee (Transparent Edge Refraction + Engraved Base + Shadow)
// ============================================================================
export function buildAcrylicStandee(
  item: ShelfItem,
  maxAnisotropy: number,
  initialFinishMode: number,
  initialLedColor: THREE.Color
): BuiltGoodsHandle {
  const root = new THREE.Group()

  const baseH = 0.052
  const plateH = 1.44
  const srcAspect = getSourceAspect(item.art)
  const plateW = THREE.MathUtils.clamp(plateH * Math.min(0.86, Math.max(0.62, srcAspect * 0.8)), 0.86, 1.12)
  const plateD = 0.064 // Double-layer crystal acrylic thickness

  const shadow = createContactShadowMesh(plateW * 1.24, 0.82)
  root.add(shadow)

  const body = new THREE.Group()
  root.add(body)

  // 1. Extruded crystal-clear acrylic slab (Arch or Rounded) with crisp chamfered bevels
  const slabShape =
    item.standeeStyle === 'rounded'
      ? createRoundedRectShape(plateW, plateH, 0.09)
      : createArchPlateShape(plateW, plateH)

  const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
    depth: plateD,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  })
  slabGeo.translate(0, 0, -plateD / 2)
  if (item.standeeStyle === 'rounded') {
    slabGeo.translate(0, plateH / 2, 0)
  }

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#eef7ff'),
    transparent: true,
    opacity: 0.25,
    roughness: 0.05,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
    envMapIntensity: 2.4,
    depthWrite: false,
  })
  const plateMesh = new THREE.Mesh(slabGeo, crystalMat)
  plateMesh.position.y = baseH
  plateMesh.renderOrder = 6
  body.add(plateMesh)

  // Luminous optical edge refraction rim
  const edgeGeo = new THREE.EdgesGeometry(slabGeo, 22)
  const edgeMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(item.accentColor),
    transparent: true,
    opacity: 0.58,
  })
  const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat)
  edgeLines.position.copy(plateMesh.position)
  edgeLines.renderOrder = 7
  body.add(edgeLines)

  // 2. Double-layer art sandwich: Front crisp artwork + subtle Z-offset rear UV white-ink layer
  const artTex = createArtTexture(item.art, maxAnisotropy)
  const artW = plateW - 0.11
  const artH = plateH - 0.14
  const artGeo = new THREE.PlaneGeometry(artW, artH)

  const frontArtMat = new THREE.ShaderMaterial({
    vertexShader: FOIL_ART_VERT,
    fragmentShader: FOIL_ART_FRAG,
    transparent: true,
    uniforms: {
      uMap: { value: artTex },
      uTime: { value: 0 },
      uSweep: { value: 0 },
      uFinishMode: { value: initialFinishMode },
      uFoilAmount: { value: 0.36 * item.holoIntensity },
      uAlphaCutoff: { value: 0.06 },
      uOpacity: { value: 1.0 },
      uImgAspect: { value: srcAspect },
      uPlaneAspect: { value: artW / artH },
      uTilt: { value: new THREE.Vector2(0, 0) },
      uAccent: { value: new THREE.Color(item.accentColor) },
      uLedColor: { value: initialLedColor.clone() },
    },
  })
  const frontArt = new THREE.Mesh(artGeo, frontArtMat)
  frontArt.position.set(0, baseH + plateH / 2 - 0.01, plateD * 0.24)
  frontArt.renderOrder = 4
  body.add(frontArt)

  // Rear layer (slight Z parallax depth + white-ink UV backing visible from behind, pixel-aligned with front!)
  const backArtMat = new THREE.ShaderMaterial({
    vertexShader: FOIL_ART_VERT,
    fragmentShader: FOIL_ART_FRAG,
    transparent: true,
    uniforms: {
      uMap: { value: artTex },
      uTime: { value: 0 },
      uSweep: { value: 0 },
      uFinishMode: { value: 2 },
      uFoilAmount: { value: 0.08 },
      uAlphaCutoff: { value: 0.08 },
      uOpacity: { value: 0.88 },
      uImgAspect: { value: srcAspect },
      uPlaneAspect: { value: artW / artH },
      uTilt: { value: new THREE.Vector2(0, 0) },
      uAccent: { value: new THREE.Color('#f4efe6') },
      uLedColor: { value: new THREE.Color('#f4efe6') },
    },
  })
  const backArt = new THREE.Mesh(artGeo, backArtMat)
  backArt.position.set(0, baseH + plateH / 2 - 0.01, -plateD * 0.24)
  backArt.rotation.y = Math.PI
  backArt.renderOrder = 3
  body.add(backArt)

  // 3. Circular engraved crystal pedestal base resting at y = 0
  const baseRadius = Math.max(0.46, plateW * 0.52)
  const baseGeo = new THREE.CylinderGeometry(baseRadius, baseRadius * 1.03, baseH, 56)
  const baseMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e9f3ff'),
    transparent: true,
    opacity: 0.38,
    roughness: 0.07,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.1,
  })
  const baseMesh = new THREE.Mesh(baseGeo, baseMat)
  baseMesh.position.y = baseH / 2
  baseMesh.renderOrder = 3
  body.add(baseMesh)

  const engravedTex = createEngravedPedestalTexture(item)
  const topDisc = new THREE.Mesh(
    new THREE.CircleGeometry(baseRadius * 0.96, 56),
    new THREE.MeshBasicMaterial({
      map: engravedTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  )
  topDisc.rotation.x = -Math.PI / 2
  topDisc.position.y = baseH + 0.002
  topDisc.renderOrder = 4
  body.add(topDisc)

  // Metallic accent pedestal trim ring
  const ringMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(item.accentColor),
    metalness: 0.88,
    roughness: 0.2,
    emissive: new THREE.Color(item.accentColor),
    emissiveIntensity: 0.25,
  })
  const ring = new THREE.Mesh(new THREE.TorusGeometry(baseRadius * 1.01, 0.009, 14, 64), ringMat)
  ring.rotation.x = Math.PI / 2
  ring.position.y = baseH * 0.52
  ring.renderOrder = 4
  body.add(ring)

  let localSweep = 0

  return {
    group: root,
    type: 'standee',
    inspectCameraDistance: 3.05,
    setEaselVisible: (visible: boolean) => {
      shadow.visible = visible
      body.position.y = visible ? 0 : -(plateH + baseH) * 0.46
    },
    triggerShake: (strength = 1.0) => {
      localSweep = Math.min(1.4, localSweep + strength)
    },
    update: (ctx) => {
      localSweep *= Math.exp(-ctx.dt * 2.0)
      if (localSweep < 0.002) localSweep = 0
      const sweep = Math.max(ctx.sweepEnergy, localSweep)

      frontArtMat.uniforms.uTime.value = ctx.elapsed
      frontArtMat.uniforms.uSweep.value = sweep
      frontArtMat.uniforms.uFinishMode.value = ctx.finishMode
      frontArtMat.uniforms.uTilt.value.set(ctx.tiltX, ctx.tiltY)
      frontArtMat.uniforms.uLedColor.value.copy(ctx.ledColor)

      edgeMat.opacity = 0.56 + sweep * 0.4
      ringMat.emissiveIntensity = 0.25 + sweep * 0.85
      body.rotation.z = Math.sin(ctx.elapsed * 20) * 0.035 * sweep
    },
  }
}

// ============================================================================
// 4. 24K Gold-Foil Shikishi Board OR Translucent Holographic Polaroid Clear Card
// ============================================================================
export function buildShikishiOrPolaroid(
  item: ShelfItem,
  maxAnisotropy: number,
  initialFinishMode: number,
  initialLedColor: THREE.Color
): BuiltGoodsHandle {
  const root = new THREE.Group()
  const isPolaroid = item.shikishiVariant === 'polaroid'

  const boardW = isPolaroid ? 0.96 : 1.06
  const boardH = isPolaroid ? 1.2 : 1.18
  const boardD = isPolaroid ? 0.032 : 0.056

  const shadow = createContactShadowMesh(boardW * 1.1, 0.54)
  root.add(shadow)

  const easel = createMiniAcrylicEasel(boardW * 0.8, boardH * 0.78)
  root.add(easel)

  const cardBody = new THREE.Group()
  cardBody.position.set(0, boardH / 2 + 0.036, 0.02)
  cardBody.rotation.x = -0.18
  root.add(cardBody)

  const artTex = createArtTexture(item.art, maxAnisotropy)
  let artMat: THREE.ShaderMaterial
  let goldMat: THREE.MeshStandardMaterial | null = null

  if (isPolaroid) {
    // Crystal-clear frosted acetate Polaroid Clear Card
    const cardShape = createRoundedRectShape(boardW, boardH, 0.04)
    const cardGeo = new THREE.ExtrudeGeometry(cardShape, {
      depth: boardD,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.008,
      bevelThickness: 0.008,
    })
    cardGeo.translate(0, 0, -boardD / 2)

    const clearMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#eef6ff'),
      transparent: true,
      opacity: 0.28,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.3,
      depthWrite: false,
    })
    const cardMesh = new THREE.Mesh(cardGeo, clearMat)
    cardMesh.renderOrder = 6
    cardBody.add(cardMesh)

    // Aperture artwork seated inside Polaroid frame
    const artW = boardW * 0.85
    const artH = boardH * 0.7
    artMat = new THREE.ShaderMaterial({
      vertexShader: FOIL_ART_VERT,
      fragmentShader: FOIL_ART_FRAG,
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: artTex },
        uTime: { value: 0 },
        uSweep: { value: 0 },
        uFinishMode: { value: initialFinishMode },
        uFoilAmount: { value: 0.62 * item.holoIntensity },
        uAlphaCutoff: { value: 0.0 },
        uOpacity: { value: 0.94 },
        uImgAspect: { value: getSourceAspect(item.art) },
        uPlaneAspect: { value: artW / artH },
        uTilt: { value: new THREE.Vector2(0, 0) },
        uAccent: { value: new THREE.Color(item.accentColor) },
        uLedColor: { value: initialLedColor.clone() },
      },
    })
    const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), artMat)
    artMesh.position.set(0, boardH * 0.08, 0.002)
    artMesh.renderOrder = 4
    cardBody.add(artMesh)

    // Frosted white Polaroid border + stamped caption & gold star overlay
    const polaroidTex = createPolaroidOverlayTexture(item)
    const overlayMat = new THREE.MeshBasicMaterial({
      map: polaroidTex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const frontOverlay = new THREE.Mesh(new THREE.PlaneGeometry(boardW, boardH), overlayMat)
    frontOverlay.position.z = boardD / 2 + 0.009
    frontOverlay.renderOrder = 7
    cardBody.add(frontOverlay)

    const edgeGeo = new THREE.EdgesGeometry(cardGeo, 20)
    const edgeLines = new THREE.LineSegments(
      edgeGeo,
      new THREE.LineBasicMaterial({ color: '#e2f0ff', transparent: true, opacity: 0.55 })
    )
    edgeLines.renderOrder = 7
    cardBody.add(edgeLines)
  } else {
    // 24K Gilded Washi Shikishi Board
    const creamPaperMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f7f0e2'),
      roughness: 0.72,
      metalness: 0.04,
    })
    const backPaperMat = new THREE.MeshStandardMaterial({
      map: createShikishiBackTexture(item),
      roughness: 0.76,
      metalness: 0.04,
    })
    goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#eed384'),
      metalness: 0.96,
      roughness: 0.16,
      envMapIntensity: 2.35,
    })

    const bodyGeo = new THREE.BoxGeometry(boardW, boardH, boardD)
    const boardMesh = new THREE.Mesh(bodyGeo, [
      goldMat,
      goldMat,
      goldMat,
      goldMat,
      creamPaperMat,
      backPaperMat,
    ])
    boardMesh.renderOrder = 3
    cardBody.add(boardMesh)

    // Raised 24K beveled gold-foil wrap strips along all 4 sides
    const trimW = 0.032
    const trimD = boardD + 0.012
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.012, trimW, trimD), goldMat)
    topTrim.position.y = boardH / 2 - trimW / 2 + 0.003
    const botTrim = topTrim.clone()
    botTrim.position.y = -boardH / 2 + trimW / 2 - 0.003
    const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(trimW, boardH + 0.012, trimD), goldMat)
    leftTrim.position.x = -boardW / 2 + trimW / 2 - 0.003
    const rightTrim = leftTrim.clone()
    rightTrim.position.x = boardW / 2 - trimW / 2 + 0.003
    cardBody.add(topTrim, botTrim, leftTrim, rightTrim)

    // Artwork mounted inside cream washi border with gilded sheen shader
    const innerW = boardW - 0.15
    const innerH = boardH - 0.15
    artMat = new THREE.ShaderMaterial({
      vertexShader: FOIL_ART_VERT,
      fragmentShader: FOIL_ART_FRAG,
      uniforms: {
        uMap: { value: artTex },
        uTime: { value: 0 },
        uSweep: { value: 0 },
        uFinishMode: { value: initialFinishMode },
        uFoilAmount: { value: 0.56 * item.holoIntensity },
        uAlphaCutoff: { value: 0.0 },
        uOpacity: { value: 1.0 },
        uImgAspect: { value: getSourceAspect(item.art) },
        uPlaneAspect: { value: innerW / innerH },
        uTilt: { value: new THREE.Vector2(0, 0) },
        uAccent: { value: new THREE.Color(item.accentColor) },
        uLedColor: { value: initialLedColor.clone() },
      },
    })
    const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(innerW, innerH), artMat)
    artMesh.position.z = boardD / 2 + 0.004
    artMesh.renderOrder = 4
    cardBody.add(artMesh)

    // Hairline gold-stamped inner accent frame
    const hairline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(innerW + 0.028, innerH + 0.028)),
      new THREE.LineBasicMaterial({ color: '#f2d686' })
    )
    hairline.position.z = boardD / 2 + 0.007
    hairline.renderOrder = 5
    cardBody.add(hairline)
  }

  let localSweep = 0

  return {
    group: root,
    type: 'shikishi',
    inspectCameraDistance: 2.65,
    setEaselVisible: (visible: boolean) => {
      easel.visible = visible
      shadow.visible = visible
      cardBody.rotation.x = visible ? -0.18 : 0
      cardBody.position.y = visible ? boardH / 2 + 0.036 : 0
    },
    triggerShake: (strength = 1.0) => {
      localSweep = Math.min(1.4, localSweep + strength)
    },
    update: (ctx) => {
      localSweep *= Math.exp(-ctx.dt * 2.0)
      if (localSweep < 0.002) localSweep = 0
      const sweep = Math.max(ctx.sweepEnergy, localSweep)

      artMat.uniforms.uTime.value = ctx.elapsed
      artMat.uniforms.uSweep.value = sweep
      artMat.uniforms.uFinishMode.value = ctx.finishMode
      artMat.uniforms.uTilt.value.set(ctx.tiltX, ctx.tiltY)
      artMat.uniforms.uLedColor.value.copy(ctx.ledColor)

      if (goldMat) {
        goldMat.emissive.set('#8f6e24')
        goldMat.emissiveIntensity = sweep * 0.45
      }
      cardBody.rotation.y = Math.sin(ctx.elapsed * 11) * 0.14 * sweep + ctx.tiltX * 0.05
    },
  }
}

export function buildGoodsModel(
  item: ShelfItem,
  maxAnisotropy: number,
  pixelRatio: number,
  finishMode: number,
  ledColor: THREE.Color,
  isHeroInspect = false
): BuiltGoodsHandle {
  switch (item.type) {
    case 'badge':
      return buildHoloBadge(item, maxAnisotropy, finishMode, ledColor)
    case 'quicksand':
      return buildQuicksandMahjong(
        item,
        maxAnisotropy,
        pixelRatio,
        finishMode,
        ledColor,
        isHeroInspect ? 1500 : 1200
      )
    case 'standee':
      return buildAcrylicStandee(item, maxAnisotropy, finishMode, ledColor)
    case 'shikishi':
      return buildShikishiOrPolaroid(item, maxAnisotropy, finishMode, ledColor)
  }
}

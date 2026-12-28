import * as THREE from 'three'
import type { LedMoodPreset } from '../types/shelf'

export interface SlotCoord {
  index: number
  tier: number
  col: number
  x: number
  y: number
  z: number
}

export const CABINET_WIDTH = 6.08
export const CABINET_HEIGHT = 7.26
export const CABINET_DEPTH = 1.56
export const TIER_DECK_Y = [1.34, -0.96, -3.26] as const
export const TIER_CEIL_Y = [3.48, 1.24, -1.06] as const
export const SLOT_COL_X = [-2.01, -0.67, 0.67, 2.01] as const
export const SLOT_Z = 0.08

export const SLOT_COORDS: SlotCoord[] = (() => {
  const list: SlotCoord[] = []
  for (let tier = 0; tier < 3; tier++) {
    for (let col = 0; col < 4; col++) {
      list.push({
        index: tier * 4 + col,
        tier,
        col,
        x: SLOT_COL_X[col],
        y: TIER_DECK_Y[tier] + 0.025, // Rests flush on top surface of 0.05-thick tempered glass deck
        z: SLOT_Z,
      })
    }
  }
  return list
})()

export interface BuiltCabinetHandle {
  group: THREE.Group
  slotHitMeshes: THREE.Mesh[]
  setMood: (mood: LedMoodPreset) => void
  setSlotVisualState: (
    selectedIndex: number | null,
    hoveredIndex: number | null,
    dropTargetIndex: number | null,
    occupiedMask: boolean[]
  ) => void
  update: (elapsed: number) => void
}

function createWashGradientTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, 'rgba(255, 255, 255, 0.72)')
    g.addColorStop(0.28, 'rgba(255, 255, 255, 0.24)')
    g.addColorStop(0.75, 'rgba(255, 255, 255, 0.04)')
    g.addColorStop(1, 'rgba(255, 255, 255, 0.0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  }
  const tex = new THREE.CanvasTexture(c)
  return tex
}

function createBackWallTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')
  if (ctx) {
    // Tactile matte obsidian museum velvet with micro architectural flutes
    ctx.fillStyle = '#0d1018'
    ctx.fillRect(0, 0, 512, 512)
    for (let x = 0; x < 512; x += 8) {
      ctx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.12)'
      ctx.fillRect(x, 0, 4, 512)
    }
    // Subtle center radial depth vignette
    const v = ctx.createRadialGradient(256, 256, 40, 256, 256, 360)
    v.addColorStop(0, 'rgba(255,255,255,0.035)')
    v.addColorStop(1, 'rgba(0,0,0,0.34)')
    ctx.fillStyle = v
    ctx.fillRect(0, 0, 512, 512)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function buildCabinet(initialMood: LedMoodPreset): BuiltCabinetHandle {
  const group = new THREE.Group()

  const innerW = CABINET_WIDTH - 0.24
  const innerH = CABINET_HEIGHT - 0.3
  const halfW = CABINET_WIDTH / 2
  const halfH = CABINET_HEIGHT / 2
  const halfD = CABINET_DEPTH / 2

  // 1. Anodized Brushed-Obsidian Aluminum Architectural Frame
  const frameMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#191d26'),
    metalness: 0.78,
    roughness: 0.34,
    envMapIntensity: 1.25,
  })

  const brassAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c8ae79'),
    metalness: 0.9,
    roughness: 0.24,
    envMapIntensity: 1.5,
  })

  // Top Crown Cap & Heavy Museum Base Plinth
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(CABINET_WIDTH + 0.14, 0.22, CABINET_DEPTH + 0.12), frameMat)
  topCap.position.set(0, halfH, 0)
  group.add(topCap)

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(CABINET_WIDTH + 0.16, 0.025, CABINET_DEPTH + 0.14), brassAccentMat)
  topTrim.position.set(0, halfH - 0.115, 0)
  group.add(topTrim)

  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(CABINET_WIDTH + 0.18, 0.34, CABINET_DEPTH + 0.16), frameMat)
  basePlinth.position.set(0, -halfH + 0.02, 0)
  group.add(basePlinth)

  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(CABINET_WIDTH + 0.16, 0.024, CABINET_DEPTH + 0.14), brassAccentMat)
  baseTrim.position.set(0, -halfH + 0.195, 0)
  group.add(baseTrim)

  // 4 Vertical Corner Aluminum Pillars
  const pillarGeo = new THREE.BoxGeometry(0.11, CABINET_HEIGHT, 0.11)
  const pillarOffsets: Array<[number, number]> = [
    [-halfW + 0.055, halfD - 0.055],
    [halfW - 0.055, halfD - 0.055],
    [-halfW + 0.055, -halfD + 0.055],
    [halfW - 0.055, -halfD + 0.055],
  ]
  for (const [px, pz] of pillarOffsets) {
    const pillar = new THREE.Mesh(pillarGeo, frameMat)
    pillar.position.set(px, 0.05, pz)
    group.add(pillar)
  }

  // 2. Matte Fluted Obsidian Back Panel
  const backMat = new THREE.MeshStandardMaterial({
    map: createBackWallTexture(),
    roughness: 0.82,
    metalness: 0.12,
    envMapIntensity: 0.45,
  })
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(innerW + 0.1, innerH + 0.16, 0.08), backMat)
  backPanel.position.set(0, 0.05, -halfD + 0.04)
  group.add(backPanel)

  // 3. Left & Right Tempered Glass Side Walls
  const sideGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialMood.glassTint),
    transparent: true,
    opacity: 0.14,
    roughness: 0.05,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.9,
    envMapIntensity: 1.8,
    depthWrite: false,
  })
  const sideGlassGeo = new THREE.PlaneGeometry(CABINET_DEPTH - 0.16, innerH)
  const leftGlass = new THREE.Mesh(sideGlassGeo, sideGlassMat)
  leftGlass.position.set(-halfW + 0.06, 0.05, 0)
  leftGlass.rotation.y = Math.PI / 2
  leftGlass.renderOrder = 8
  group.add(leftGlass)

  const rightGlass = new THREE.Mesh(sideGlassGeo, sideGlassMat)
  rightGlass.position.set(halfW - 0.06, 0.05, 0)
  rightGlass.rotation.y = -Math.PI / 2
  rightGlass.renderOrder = 8
  group.add(rightGlass)

  // 4. Three Edge-Lit Tempered Glass Shelves + Overhead LED Strips + Volumetric Light Washes
  const shelfGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialMood.glassTint),
    transparent: true,
    opacity: 0.28,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    envMapIntensity: 2.0,
    depthWrite: false,
  })

  const shelfEdgeGlowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialMood.ledColor),
    transparent: true,
    opacity: 0.78,
  })

  const ledTubeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialMood.ledColor),
  })

  const washTex = createWashGradientTexture()
  const washMat = new THREE.MeshBasicMaterial({
    map: washTex,
    color: new THREE.Color(initialMood.ledColor),
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })

  const tierLights: THREE.PointLight[] = []
  const ledStripMeshes: THREE.Mesh[] = []

  for (let t = 0; t < 3; t++) {
    const deckY = TIER_DECK_Y[t]
    const ceilY = TIER_CEIL_Y[t]

    // Thick tempered glass shelf slab
    const deckMesh = new THREE.Mesh(
      new THREE.BoxGeometry(innerW, 0.05, CABINET_DEPTH - 0.14),
      shelfGlassMat
    )
    deckMesh.position.set(0, deckY, 0.02)
    deckMesh.renderOrder = 2
    group.add(deckMesh)

    // Polished optical edge-lit glass lip along front of each shelf
    const frontEdgeLip = new THREE.Mesh(
      new THREE.BoxGeometry(innerW, 0.022, 0.014),
      shelfEdgeGlowMat
    )
    frontEdgeLip.position.set(0, deckY, halfD - 0.052)
    frontEdgeLip.renderOrder = 3
    group.add(frontEdgeLip)

    // Subtle metallic side shelf brackets
    const bracketGeo = new THREE.BoxGeometry(0.06, 0.07, CABINET_DEPTH - 0.34)
    const bracketL = new THREE.Mesh(bracketGeo, frameMat)
    bracketL.position.set(-innerW / 2 + 0.03, deckY - 0.03, 0)
    const bracketR = new THREE.Mesh(bracketGeo, frameMat)
    bracketR.position.set(innerW / 2 - 0.03, deckY - 0.03, 0)
    group.add(bracketL, bracketR)

    // Recessed overhead LED diffuser bar housing + glowing LED strip
    const housing = new THREE.Mesh(new THREE.BoxGeometry(innerW - 0.28, 0.042, 0.095), frameMat)
    housing.position.set(0, ceilY + 0.015, 0.16)
    group.add(housing)

    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(innerW - 0.34, 0.024, 0.052), ledTubeMat)
    ledBar.position.set(0, ceilY - 0.008, 0.16)
    ledStripMeshes.push(ledBar)
    group.add(ledBar)

    // Soft additive volumetric LED wash down the rear matte wall
    const washPlane = new THREE.Mesh(new THREE.PlaneGeometry(innerW - 0.12, 2.02), washMat)
    washPlane.position.set(0, ceilY - 1.03, -halfD + 0.095)
    washPlane.renderOrder = 1
    group.add(washPlane)

    // Real PointLight illuminating this tier's collectibles & acrylic bevels
    const tierLight = new THREE.PointLight(new THREE.Color(initialMood.ledColor), 2.1, 7.6, 1.55)
    tierLight.position.set(0, ceilY - 0.28, 0.72)
    tierLights.push(tierLight)
    group.add(tierLight)
  }

  // 5. 12 Interactive Slot Floor Rings & Invisible Raycast Hitboxes
  const slotHitMeshes: THREE.Mesh[] = []
  const slotRingMats: THREE.MeshBasicMaterial[] = []
  const slotDotMats: THREE.MeshBasicMaterial[] = []

  const ringGeo = new THREE.RingGeometry(0.41, 0.445, 48)
  const dotGeo = new THREE.CircleGeometry(0.055, 24)
  const hitGeo = new THREE.BoxGeometry(1.24, 1.82, 0.96)
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  })

  let currentAccentColor = new THREE.Color(initialMood.ledColor)

  for (const coord of SLOT_COORDS) {
    // Glowing minimalist slot placement ring on glass shelf
    const rMat = new THREE.MeshBasicMaterial({
      color: currentAccentColor.clone(),
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const ring = new THREE.Mesh(ringGeo, rMat)
    ring.rotation.x = -Math.PI / 2
    ring.position.set(coord.x, coord.y + 0.004, coord.z)
    ring.renderOrder = 3
    group.add(ring)
    slotRingMats.push(rMat)

    // Center subtle empty-slot indicator dot
    const dMat = new THREE.MeshBasicMaterial({
      color: currentAccentColor.clone(),
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const dot = new THREE.Mesh(dotGeo, dMat)
    dot.rotation.x = -Math.PI / 2
    dot.position.set(coord.x, coord.y + 0.005, coord.z)
    dot.renderOrder = 3
    group.add(dot)
    slotDotMats.push(dMat)

    // Generous invisible hitbox for effortless click, double-click, and 3D drag-to-swap
    const hitMesh = new THREE.Mesh(hitGeo, hitMat)
    hitMesh.position.set(coord.x, coord.y + 0.88, coord.z + 0.04)
    hitMesh.userData = { slotIndex: coord.index }
    group.add(hitMesh)
    slotHitMeshes.push(hitMesh)
  }

  let selectedIdx: number | null = null
  let hoveredIdx: number | null = null
  let dropIdx: number | null = null
  let occupiedState: boolean[] = Array(12).fill(false)

  const refreshSlotRings = (pulse = 0) => {
    for (let i = 0; i < 12; i++) {
      const rMat = slotRingMats[i]
      const dMat = slotDotMats[i]
      const isDrop = dropIdx === i
      const isSelected = selectedIdx === i
      const isHovered = hoveredIdx === i
      const isOccupied = occupiedState[i]

      if (isDrop) {
        rMat.color.set('#ffffff')
        rMat.opacity = 0.88 + pulse * 0.12
      } else if (isSelected) {
        rMat.color.copy(currentAccentColor)
        rMat.opacity = 0.72 + pulse * 0.16
      } else if (isHovered) {
        rMat.color.copy(currentAccentColor)
        rMat.opacity = 0.42
      } else {
        rMat.color.copy(currentAccentColor)
        rMat.opacity = isOccupied ? 0.06 : 0.16
      }

      dMat.color.copy(currentAccentColor)
      dMat.opacity = isOccupied ? 0 : isDrop ? 0.85 : isHovered ? 0.55 : 0.22
    }
  }

  return {
    group,
    slotHitMeshes,
    setMood: (mood: LedMoodPreset) => {
      currentAccentColor = new THREE.Color(mood.ledColor)
      sideGlassMat.color.set(mood.glassTint)
      shelfGlassMat.color.set(mood.glassTint)
      shelfEdgeGlowMat.color.set(mood.ledColor)
      ledTubeMat.color.set(mood.ledColor)
      washMat.color.set(mood.ledColor)
      for (const light of tierLights) {
        light.color.set(mood.ledColor)
      }
      refreshSlotRings(0)
    },
    setSlotVisualState: (sel, hov, drop, occupiedMask) => {
      selectedIdx = sel
      hoveredIdx = hov
      dropIdx = drop
      occupiedState = occupiedMask
      refreshSlotRings(0)
    },
    update: (elapsed: number) => {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5)
      if (selectedIdx !== null || dropIdx !== null) {
        refreshSlotRings(pulse)
      }
      // Subtle living breathing shimmer on LED strips
      const ledBreath = 0.96 + 0.04 * Math.sin(elapsed * 1.6)
      for (const l of tierLights) {
        l.intensity = 2.15 * ledBreath
      }
    },
  }
}

import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { LED_MOOD_MAP, MATERIAL_FILTER_MAP } from '../data/presets'
import type {
  ExportVideoFormat,
  LedMoodId,
  MaterialFilterId,
  ShelfItem,
  ViewMode,
} from '../types/shelf'
import { buildCabinet, SLOT_COORDS, type BuiltCabinetHandle } from './cabinetBuilder'
import { disposeObject3D } from './dispose'
import { buildGoodsModel, type BuiltGoodsHandle } from './goodsBuilders'
import { createStudioEnvironment } from './studioEnv'

export interface ItaShelfEngineCallbacks {
  onSelectSlot: (slotIndex: number) => void
  onInspectSlot: (slotIndex: number) => void
  onSwapSlots: (fromIndex: number, toIndex: number) => void
  onHoverSlot?: (slotIndex: number | null) => void
}

interface SlotMountRecord {
  signature: string
  handle: BuiltGoodsHandle
  slotIndex: number
  basePos: THREE.Vector3
}

interface RecordingSession {
  startTime: number
  durationSec: number
  format: ExportVideoFormat
  includePlaque: boolean
  title: string
  moodLabel: string
  recorder: MediaRecorder
  chunks: Blob[]
  compCanvas: HTMLCanvasElement
  compCtx: CanvasRenderingContext2D
  burst1Fired: boolean
  burst2Fired: boolean
  savedCamPos: THREE.Vector3
  savedTarget: THREE.Vector3
  savedAutoRotate: boolean
  onProgress: (ratio: number) => void
  resolve: (blob: Blob) => void
  reject: (err: Error) => void
}

function computeItemSignature(item: ShelfItem | null): string {
  if (!item) return 'EMPTY'
  const artKey = item.art.kind === 'preset' ? item.art.presetId : `upload:${item.art.dataUrl.slice(0, 64)}:${item.art.dataUrl.length}`
  return [
    item.id,
    item.type,
    item.title,
    item.accentColor,
    item.holoIntensity,
    item.quicksandPalette,
    item.shikishiVariant,
    item.standeeStyle,
    item.serialCode,
    artKey,
  ].join('|')
}

export class ItaShelfEngine {
  private container: HTMLElement
  private renderer: THREE.WebGLRenderer
  private cabinetScene: THREE.Scene
  private inspectScene: THREE.Scene
  private cabinetCamera: THREE.PerspectiveCamera
  private inspectCamera: THREE.PerspectiveCamera
  private cabinetControls: OrbitControls
  private inspectControls: OrbitControls

  private envRT: THREE.WebGLRenderTarget
  private cabinetHandle: BuiltCabinetHandle
  private cabinetLights: {
    hemi: THREE.HemisphereLight
    key: THREE.DirectionalLight
    rim: THREE.DirectionalLight
  }
  private inspectLights: {
    hemi: THREE.HemisphereLight
    key: THREE.DirectionalLight
    rim: THREE.DirectionalLight
    fill: THREE.PointLight
    stageHalo: THREE.Mesh
  }

  private slotMounts: Array<SlotMountRecord | null> = Array(12).fill(null)
  private currentItems: Array<ShelfItem | null> = Array(12).fill(null)
  private inspectHandle: BuiltGoodsHandle | null = null
  private inspectItemSig = ''

  private mode: ViewMode = 'cabinet'
  private ledMoodId: LedMoodId = 'warm-white'
  private ledColor = new THREE.Color('#ffe7c4')
  private finishMode = 0
  private selectedSlotIndex: number | null = 1
  private hoveredSlotIndex: number | null = null
  private inspectSlotIndex: number | null = null

  // Interactive Tilt, Gyroscope & Mouse Rapid-Shake Gesture Tracking
  private pointerTiltTarget = { x: 0, y: 0 }
  private gyroTiltTarget = { x: 0, y: 0 }
  private useGyro = false
  private smoothTilt = { x: 0, y: 0 }
  private shakeEnergy = 0
  private sweepEnergy = 0.45

  private lastPointerSample = { x: 0, y: 0, t: 0, vx: 0 }
  private shakeAccum = 0

  // Direct 3D Drag-and-Drop Slot Swapping
  private raycaster = new THREE.Raycaster()
  private pointerNdc = new THREE.Vector2()
  private dragCandidateSlot: number | null = null
  private dragStartClient = { x: 0, y: 0 }
  private draggingSlot: number | null = null
  private dropTargetSlot: number | null = null
  private lastClickInfo = { slot: -1, time: 0 }

  // Orbit delta tracking for quicksand agitation
  private prevCamDir = new THREE.Vector3(0, 0, 1)
  private currCamDir = new THREE.Vector3()
  private hasPrevCamDir = false

  // Recording state
  private recording: RecordingSession | null = null

  private callbacks: ItaShelfEngineCallbacks
  private resizeObserver: ResizeObserver
  private rafId = 0
  private lastFrameTime = performance.now()
  private startTime = performance.now()
  private disposed = false

  constructor(container: HTMLElement, callbacks: ItaShelfEngineCallbacks) {
    this.container = container
    this.callbacks = callbacks

    const width = Math.max(320, container.clientWidth)
    const height = Math.max(320, container.clientHeight)
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(width, height)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.12
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.domElement.style.display = 'block'
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'
    this.renderer.domElement.style.touchAction = 'none'

    container.innerHTML = ''
    container.appendChild(this.renderer.domElement)

    const initialMood = LED_MOOD_MAP[this.ledMoodId]
    this.ledColor.set(initialMood.ledColor)
    this.envRT = createStudioEnvironment(this.renderer, initialMood)

    // ---- Cabinet Scene ----
    this.cabinetScene = new THREE.Scene()
    this.cabinetScene.background = new THREE.Color(initialMood.backdropBottom)
    this.cabinetScene.environment = this.envRT.texture

    this.cabinetCamera = new THREE.PerspectiveCamera(34, width / height, 0.1, 80)
    this.cabinetCamera.position.set(0.35, 0.25, 13.4)

    const cabHemi = new THREE.HemisphereLight('#f8f2e6', initialMood.ambientColor, 0.85)
    const cabKey = new THREE.DirectionalLight('#fff8ee', 1.45)
    cabKey.position.set(5.5, 8.5, 9.5)
    const cabRim = new THREE.DirectionalLight(initialMood.secondaryColor, 1.05)
    cabRim.position.set(-6.5, 3.5, -5.5)
    this.cabinetScene.add(cabHemi, cabKey, cabRim)
    this.cabinetLights = { hemi: cabHemi, key: cabKey, rim: cabRim }

    this.cabinetHandle = buildCabinet(initialMood)
    this.cabinetScene.add(this.cabinetHandle.group)

    // Subtle dark gallery studio floor disc underneath cabinet
    const floorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0c0e14'),
      roughness: 0.35,
      metalness: 0.45,
      envMapIntensity: 0.9,
    })
    const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(14, 64), floorMat)
    floorMesh.rotation.x = -Math.PI / 2
    floorMesh.position.y = -3.79
    this.cabinetScene.add(floorMesh)

    this.cabinetControls = new OrbitControls(this.cabinetCamera, this.renderer.domElement)
    this.cabinetControls.enableDamping = true
    this.cabinetControls.dampingFactor = 0.07
    this.cabinetControls.enablePan = false
    this.cabinetControls.target.set(0, 0.05, 0)
    this.cabinetControls.minDistance = 6.2
    this.cabinetControls.maxDistance = 19.0
    this.cabinetControls.minAzimuthAngle = -Math.PI * 0.36
    this.cabinetControls.maxAzimuthAngle = Math.PI * 0.36
    this.cabinetControls.minPolarAngle = Math.PI * 0.32
    this.cabinetControls.maxPolarAngle = Math.PI * 0.65
    this.cabinetControls.update()

    // ---- Hero 360° Inspect Scene ----
    this.inspectScene = new THREE.Scene()
    this.inspectScene.background = new THREE.Color(initialMood.backdropBottom)
    this.inspectScene.environment = this.envRT.texture

    this.inspectCamera = new THREE.PerspectiveCamera(35, width / height, 0.1, 40)
    this.inspectCamera.position.set(0.35, 0.22, 2.75)

    const insHemi = new THREE.HemisphereLight('#fff7eb', initialMood.ambientColor, 1.0)
    const insKey = new THREE.DirectionalLight('#fff7ec', 1.85)
    insKey.position.set(4.2, 5.8, 6.0)
    const insRim = new THREE.DirectionalLight(initialMood.ledColor, 1.35)
    insRim.position.set(-4.8, 2.4, -4.5)
    const insFill = new THREE.PointLight(initialMood.secondaryColor, 1.0, 16)
    insFill.position.set(3.4, -2.0, 3.2)

    const haloMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialMood.ledColor),
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const stageHalo = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.96, 64), haloMat)
    stageHalo.rotation.x = -Math.PI / 2
    stageHalo.position.y = -0.94

    this.inspectScene.add(insHemi, insKey, insRim, insFill, stageHalo)
    this.inspectLights = { hemi: insHemi, key: insKey, rim: insRim, fill: insFill, stageHalo }

    this.inspectControls = new OrbitControls(this.inspectCamera, this.renderer.domElement)
    this.inspectControls.enableDamping = true
    this.inspectControls.dampingFactor = 0.065
    this.inspectControls.enablePan = false
    this.inspectControls.minDistance = 1.45
    this.inspectControls.maxDistance = 5.4
    this.inspectControls.autoRotate = false
    this.inspectControls.autoRotateSpeed = 1.45
    this.inspectControls.enabled = false
    this.inspectControls.update()

    // Bind DOM Pointer Events
    const el = this.renderer.domElement
    el.addEventListener('pointerdown', this.handlePointerDown)
    el.addEventListener('pointermove', this.handlePointerMove)
    window.addEventListener('pointerup', this.handlePointerUp)

    this.resizeObserver = new ResizeObserver((entries) => {
      if (this.disposed) return
      const rect = entries[0]?.contentRect
      if (!rect || rect.width < 10 || rect.height < 10) return
      this.handleResize(rect.width, rect.height)
    })
    this.resizeObserver.observe(container)

    this.rafId = window.requestAnimationFrame(this.animate)
  }

  private handleResize(width: number, height: number): void {
    const aspect = width / height
    this.cabinetCamera.aspect = aspect
    this.cabinetCamera.updateProjectionMatrix()
    this.inspectCamera.aspect = aspect
    this.inspectCamera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
  }

  // ============================================================================
  // Public State Sync API
  // ============================================================================

  public syncSlots(items: Array<ShelfItem | null>): void {
    this.currentItems = items
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
    const dpr = this.renderer.getPixelRatio()

    for (let i = 0; i < 12; i++) {
      const item = items[i]
      const sig = computeItemSignature(item)
      const existing = this.slotMounts[i]

      if (existing && existing.signature === sig) {
        continue
      }

      if (existing) {
        this.cabinetScene.remove(existing.handle.group)
        disposeObject3D(existing.handle.group)
        this.slotMounts[i] = null
      }

      if (item) {
        const handle = buildGoodsModel(item, maxAniso, dpr, this.finishMode, this.ledColor, false)
        const coord = SLOT_COORDS[i]
        const basePos = new THREE.Vector3(coord.x, coord.y, coord.z)
        handle.group.position.copy(basePos)
        this.cabinetScene.add(handle.group)
        this.slotMounts[i] = {
          signature: sig,
          handle,
          slotIndex: i,
          basePos,
        }
      }
    }

    this.updateCabinetSlotVisuals()

    // Keep inspect hero synced if currently inspecting a slot
    if (this.mode === 'inspect' && this.inspectSlotIndex !== null) {
      this.syncInspectHero(items[this.inspectSlotIndex] ?? null)
    }
  }

  private syncInspectHero(item: ShelfItem | null): void {
    const sig = computeItemSignature(item)
    if (sig === this.inspectItemSig) return
    this.inspectItemSig = sig

    if (this.inspectHandle) {
      this.inspectScene.remove(this.inspectHandle.group)
      disposeObject3D(this.inspectHandle.group)
      this.inspectHandle = null
    }

    if (!item) return

    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
    const dpr = this.renderer.getPixelRatio()
    const handle = buildGoodsModel(item, maxAniso, dpr, this.finishMode, this.ledColor, true)
    handle.setEaselVisible?.(false)
    this.inspectScene.add(handle.group)
    this.inspectHandle = handle

    this.inspectCamera.position.set(0.32, 0.16, handle.inspectCameraDistance)
    this.inspectControls.target.set(0, 0, 0)
    this.inspectControls.update()

    const haloMat = this.inspectLights.stageHalo.material as THREE.MeshBasicMaterial
    haloMat.color.set(item.accentColor)
  }

  public setMood(moodId: LedMoodId): void {
    if (this.ledMoodId === moodId) return
    this.ledMoodId = moodId
    const mood = LED_MOOD_MAP[moodId]
    this.ledColor.set(mood.ledColor)

    // Rebuild PMREM studio softbox reflections for the new LED palette
    const nextEnv = createStudioEnvironment(this.renderer, mood)
    this.cabinetScene.environment = nextEnv.texture
    this.inspectScene.environment = nextEnv.texture
    this.envRT.dispose()
    this.envRT = nextEnv

    this.cabinetScene.background = new THREE.Color(mood.backdropBottom)
    this.inspectScene.background = new THREE.Color(mood.backdropBottom)

    this.cabinetLights.hemi.groundColor.set(mood.ambientColor)
    this.cabinetLights.rim.color.set(mood.secondaryColor)
    this.inspectLights.hemi.groundColor.set(mood.ambientColor)
    this.inspectLights.rim.color.set(mood.ledColor)
    this.inspectLights.fill.color.set(mood.secondaryColor)

    this.cabinetHandle.setMood(mood)
    this.sweepEnergy = Math.max(this.sweepEnergy, 0.65)
  }

  public setMaterialFilter(filterId: MaterialFilterId): void {
    const preset = MATERIAL_FILTER_MAP[filterId]
    this.finishMode = preset.shaderIndex
    this.sweepEnergy = Math.max(this.sweepEnergy, 0.9)
  }

  public setSelectedSlot(slotIndex: number | null): void {
    this.selectedSlotIndex = slotIndex
    this.updateCabinetSlotVisuals()
  }

  public setViewMode(mode: ViewMode, slotIndex?: number | null): void {
    this.mode = mode
    this.cabinetControls.enabled = mode === 'cabinet'
    this.inspectControls.enabled = mode === 'inspect'
    this.hasPrevCamDir = false

    if (mode === 'inspect') {
      const targetIdx = slotIndex ?? this.selectedSlotIndex ?? this.currentItems.findIndex(Boolean)
      this.inspectSlotIndex = targetIdx >= 0 ? targetIdx : null
      const item = this.inspectSlotIndex !== null ? this.currentItems[this.inspectSlotIndex] : null
      this.syncInspectHero(item)
      this.triggerShakeAll(0.85)
    } else {
      this.inspectSlotIndex = null
    }
  }

  public setInspectAutoRotate(enabled: boolean): void {
    this.inspectControls.autoRotate = enabled
  }

  public resetCamera(): void {
    if (this.mode === 'cabinet') {
      this.cabinetCamera.position.set(0.35, 0.25, 13.4)
      this.cabinetControls.target.set(0, 0.05, 0)
      this.cabinetControls.update()
    } else {
      const dist = this.inspectHandle?.inspectCameraDistance ?? 2.75
      this.inspectCamera.position.set(0.32, 0.16, dist)
      this.inspectControls.target.set(0, 0, 0)
      this.inspectControls.update()
    }
  }

  public setGyroTilt(gx: number, gy: number, active: boolean): void {
    this.useGyro = active
    this.gyroTiltTarget.x = THREE.MathUtils.clamp(gx, -1, 1)
    this.gyroTiltTarget.y = THREE.MathUtils.clamp(gy, -1, 1)
  }

  public triggerShakeAll(strength = 1.0): void {
    this.shakeEnergy = Math.min(1.5, Math.max(this.shakeEnergy, strength))
    this.sweepEnergy = Math.min(1.5, Math.max(this.sweepEnergy, strength))
    for (const mount of this.slotMounts) {
      mount?.handle.triggerShake(strength)
    }
    this.inspectHandle?.triggerShake(strength)
  }

  private updateCabinetSlotVisuals(): void {
    const occupiedMask = this.currentItems.map(Boolean)
    this.cabinetHandle.setSlotVisualState(
      this.selectedSlotIndex,
      this.hoveredSlotIndex,
      this.dropTargetSlot,
      occupiedMask
    )
  }

  // ============================================================================
  // Pointer Interaction: Raycasting, Hover, Click, Double-Click, 3D Drag-Swap, Rapid Mouse Shake
  // ============================================================================

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect()
    this.pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1
    this.pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
  }

  private raycastCabinetSlot(e: PointerEvent): number | null {
    this.updatePointerNdc(e)
    this.raycaster.setFromCamera(this.pointerNdc, this.cabinetCamera)
    const hits = this.raycaster.intersectObjects(this.cabinetHandle.slotHitMeshes, false)
    if (hits.length === 0) return null
    const idx = hits[0].object.userData.slotIndex
    return typeof idx === 'number' ? idx : null
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.recording || e.button !== 0) return
    if (this.mode !== 'cabinet') return

    const hitSlot = this.raycastCabinetSlot(e)
    if (hitSlot !== null) {
      this.dragCandidateSlot = hitSlot
      this.dragStartClient = { x: e.clientX, y: e.clientY }

      // Pause camera orbit only when grabbing an occupied collectible so user can drag-swap freely
      if (this.currentItems[hitSlot]) {
        this.cabinetControls.enabled = false
      }
    }
  }

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect()
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1
    this.pointerTiltTarget.x = THREE.MathUtils.clamp(nx, -1, 1)
    this.pointerTiltTarget.y = THREE.MathUtils.clamp(ny, -1, 1)

    // Detect vigorous left-right mouse shaking to physically agitate quicksand!
    const now = performance.now()
    const dtMs = now - this.lastPointerSample.t
    if (dtMs > 8 && dtMs < 120) {
      const vx = (e.clientX - this.lastPointerSample.x) / dtMs
      const flippedDir =
        Math.sign(vx) !== 0 &&
        Math.sign(this.lastPointerSample.vx) !== 0 &&
        Math.sign(vx) !== Math.sign(this.lastPointerSample.vx)
      if (flippedDir && Math.abs(vx) > 1.35) {
        this.shakeAccum += Math.min(1.0, Math.abs(vx) * 0.28)
        if (this.shakeAccum > 0.72) {
          this.triggerShakeAll(Math.min(1.25, 0.7 + this.shakeAccum * 0.35))
          this.shakeAccum = 0
        }
      } else {
        this.shakeAccum *= 0.92
      }
      this.lastPointerSample = { x: e.clientX, y: e.clientY, t: now, vx }
    } else {
      this.lastPointerSample = { x: e.clientX, y: e.clientY, t: now, vx: 0 }
    }

    if (this.mode !== 'cabinet' || this.recording) return

    // Active 3D drag-to-swap tracking
    if (this.dragCandidateSlot !== null && this.currentItems[this.dragCandidateSlot]) {
      const moved = Math.hypot(
        e.clientX - this.dragStartClient.x,
        e.clientY - this.dragStartClient.y
      )
      if (moved > 8) {
        this.draggingSlot = this.dragCandidateSlot
      }
    }

    const hitSlot = this.raycastCabinetSlot(e)

    if (this.draggingSlot !== null) {
      this.dropTargetSlot = hitSlot
      this.renderer.domElement.style.cursor = 'grabbing'
      this.updateCabinetSlotVisuals()
      return
    }

    if (hitSlot !== this.hoveredSlotIndex) {
      this.hoveredSlotIndex = hitSlot
      this.callbacks.onHoverSlot?.(hitSlot)
      this.updateCabinetSlotVisuals()
    }

    this.renderer.domElement.style.cursor =
      hitSlot !== null ? (this.currentItems[hitSlot] ? 'grab' : 'pointer') : 'default'
  }

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.mode !== 'cabinet') return

    const wasDragging = this.draggingSlot
    const targetDrop = this.dropTargetSlot
    const candidate = this.dragCandidateSlot

    this.draggingSlot = null
    this.dropTargetSlot = null
    this.dragCandidateSlot = null
    this.cabinetControls.enabled = !this.recording

    if (wasDragging !== null) {
      this.renderer.domElement.style.cursor = 'default'
      if (targetDrop !== null && targetDrop !== wasDragging) {
        this.callbacks.onSwapSlots(wasDragging, targetDrop)
      }
      this.updateCabinetSlotVisuals()
      return
    }

    if (candidate !== null) {
      const moved = Math.hypot(
        e.clientX - this.dragStartClient.x,
        e.clientY - this.dragStartClient.y
      )
      if (moved <= 8) {
        const now = performance.now()
        if (
          this.lastClickInfo.slot === candidate &&
          now - this.lastClickInfo.time < 340 &&
          this.currentItems[candidate]
        ) {
          // Double-click occupied collectible -> Enter 360° Inspect Mode!
          this.callbacks.onInspectSlot(candidate)
          this.lastClickInfo = { slot: -1, time: 0 }
        } else {
          this.callbacks.onSelectSlot(candidate)
          this.lastClickInfo = { slot: candidate, time: now }
        }
      }
    }
  }

  // ============================================================================
  // Xiaohongshu / Bilibili Export 1: Crisp 3:4 HD 1080×1440 Studio Poster PNG
  // ============================================================================
  public renderPosterPng(options: {
    includePlaque: boolean
    cabinetTitle: string
    moodLabel: string
    filterLabel: string
    itemCount: number
  }): string {
    const W = 1080
    const H = 1440

    const prevSize = new THREE.Vector2()
    this.renderer.getSize(prevSize)
    const prevDpr = this.renderer.getPixelRatio()
    const activeScene = this.mode === 'cabinet' ? this.cabinetScene : this.inspectScene
    const activeCamera = this.mode === 'cabinet' ? this.cabinetCamera : this.inspectCamera
    const prevAspect = activeCamera.aspect
    const prevPos = activeCamera.position.clone()
    const prevQuat = activeCamera.quaternion.clone()

    // Hide selection rings cleanly for studio photograph
    this.cabinetHandle.setSlotVisualState(null, null, null, this.currentItems.map(Boolean))

    try {
      this.renderer.setPixelRatio(1)
      this.renderer.setSize(W, H, false)
      activeCamera.aspect = W / H
      activeCamera.updateProjectionMatrix()

      if (this.mode === 'cabinet') {
        // Editorial 3:4 vitrine composition showing all 3 tiers heroically with clean gallery margins
        activeCamera.position.set(0.42, 0.12, 15.2)
        activeCamera.lookAt(0, 0.05, 0)
      } else {
        const dist = (this.inspectHandle?.inspectCameraDistance ?? 2.7) * 1.18
        activeCamera.position.set(0.32, 0.14, dist)
        activeCamera.lookAt(0, 0, 0)
      }

      // Boost holo sweep for crisp shimmering highlight in the captured studio frame
      const captureCtx = {
        dt: 0.001,
        elapsed: (performance.now() - this.startTime) / 1000,
        tiltX: 0.38,
        tiltY: -0.22,
        shakeEnergy: this.shakeEnergy,
        sweepEnergy: Math.max(this.sweepEnergy, 0.62),
        camDirDeltaX: 0,
        camDirDeltaY: 0,
        finishMode: this.finishMode,
        ledColor: this.ledColor,
      }
      if (this.mode === 'cabinet') {
        for (const mount of this.slotMounts) {
          mount?.handle.update(captureCtx)
        }
      } else {
        this.inspectHandle?.update(captureCtx)
      }
      this.renderer.render(activeScene, activeCamera)

      const outCanvas = document.createElement('canvas')
      outCanvas.width = W
      outCanvas.height = H
      const ctx = outCanvas.getContext('2d')!
      ctx.drawImage(this.renderer.domElement, 0, 0, W, H)

      if (options.includePlaque) {
        this.drawEditorialPlaque(ctx, W, H, options)
      }

      return outCanvas.toDataURL('image/png')
    } finally {
      activeCamera.position.copy(prevPos)
      activeCamera.quaternion.copy(prevQuat)
      activeCamera.aspect = prevAspect
      activeCamera.updateProjectionMatrix()
      this.renderer.setPixelRatio(prevDpr)
      this.renderer.setSize(prevSize.x, prevSize.y, false)
      this.updateCabinetSlotVisuals()
      this.renderer.render(activeScene, activeCamera)
    }
  }

  private drawEditorialPlaque(
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    options: {
      cabinetTitle: string
      moodLabel: string
      filterLabel?: string
      itemCount?: number
    }
  ): void {
    const mood = LED_MOOD_MAP[this.ledMoodId]

    // Subtle top/bottom vignette for legible editorial lettering
    const topFade = ctx.createLinearGradient(0, 0, 0, 170)
    topFade.addColorStop(0, 'rgba(6, 8, 14, 0.72)')
    topFade.addColorStop(1, 'rgba(6, 8, 14, 0)')
    ctx.fillStyle = topFade
    ctx.fillRect(0, 0, W, 170)

    const botFade = ctx.createLinearGradient(0, H - 170, 0, H)
    botFade.addColorStop(0, 'rgba(6, 8, 14, 0)')
    botFade.addColorStop(1, 'rgba(6, 8, 14, 0.78)')
    ctx.fillStyle = botFade
    ctx.fillRect(0, H - 170, W, 170)

    // Hairline museum gallery border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)'
    ctx.lineWidth = 2
    ctx.strokeRect(32, 32, W - 64, H - 64)

    // Top left brand & title
    ctx.fillStyle = mood.ledColor
    ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.textAlign = 'left'
    ctx.fillText('ITASHELF-3D  //  WEBGL COLLECTOR VITRINE', 58, 76)

    ctx.fillStyle = '#f8f4ec'
    ctx.font = '600 30px system-ui, -apple-system, sans-serif'
    ctx.fillText(options.cabinetTitle, 58, 118)

    // Top right lighting pill text
    ctx.textAlign = 'right'
    ctx.fillStyle = 'rgba(244, 238, 228, 0.76)'
    ctx.font = '500 17px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(options.moodLabel.toUpperCase(), W - 58, 76)
    if (options.filterLabel) {
      ctx.fillStyle = mood.secondaryColor
      ctx.fillText(options.filterLabel.toUpperCase(), W - 58, 108)
    }

    // Bottom minimalist collector stamp
    ctx.textAlign = 'left'
    ctx.fillStyle = 'rgba(235, 229, 218, 0.7)'
    ctx.font = '500 16px ui-monospace, SFMono-Regular, Menlo, monospace'
    const countPart =
      typeof options.itemCount === 'number' ? `  ·  ${options.itemCount}/12 EXHIBITS` : ''
    ctx.fillText(`OPEN-SOURCE 3D GOODS STUDIO${countPart}`, 58, H - 56)

    ctx.textAlign = 'right'
    ctx.fillStyle = 'rgba(235, 229, 218, 0.62)'
    ctx.fillText(new Date().toISOString().slice(0, 10), W - 58, H - 56)
    ctx.textAlign = 'left'
  }

  // ============================================================================
  // Xiaohongshu / Bilibili Export 2: 10-Second 60fps Choreographed `.webm` Showcase Reel
  // ============================================================================
  public startShowcaseRecording(options: {
    format: ExportVideoFormat
    includePlaque: boolean
    cabinetTitle: string
    moodLabel: string
    onProgress: (ratio: number) => void
  }): Promise<Blob> {
    if (this.recording) {
      return Promise.reject(new Error('Recording already in progress'))
    }
    if (typeof MediaRecorder === 'undefined') {
      return Promise.reject(new Error('MediaRecorder unavailable'))
    }

    const width = options.format === 'portrait-3x4' ? 900 : 1280
    const height = options.format === 'portrait-3x4' ? 1200 : 720
    const compCanvas = document.createElement('canvas')
    compCanvas.width = width
    compCanvas.height = height
    const compCtx = compCanvas.getContext('2d')
    if (!compCtx) {
      return Promise.reject(new Error('2D compositor unavailable'))
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ]
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? ''

    const stream = compCanvas.captureStream(60)
    const recorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: 8_000_000,
    })

    const activeCam = this.mode === 'cabinet' ? this.cabinetCamera : this.inspectCamera
    const activeCtrl = this.mode === 'cabinet' ? this.cabinetControls : this.inspectControls

    return new Promise<Blob>((resolve, reject) => {
      const chunks: Blob[] = []
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data)
      }
      recorder.onerror = () => {
        this.finishRecordingCleanup()
        reject(new Error('MediaRecorder error'))
      }
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType || 'video/webm' })
        this.finishRecordingCleanup()
        resolve(blob)
      }

      const savedCamPos = activeCam.position.clone()
      const savedTarget = activeCtrl.target.clone()
      const savedAutoRotate = activeCtrl.autoRotate
      activeCtrl.enabled = false
      activeCtrl.autoRotate = false

      // Hide UI selection rings while filming
      this.cabinetHandle.setSlotVisualState(null, null, null, this.currentItems.map(Boolean))

      this.recording = {
        startTime: performance.now(),
        durationSec: 10.0,
        format: options.format,
        includePlaque: options.includePlaque,
        title: options.cabinetTitle,
        moodLabel: options.moodLabel,
        recorder,
        chunks,
        compCanvas,
        compCtx,
        burst1Fired: false,
        burst2Fired: false,
        savedCamPos,
        savedTarget,
        savedAutoRotate,
        onProgress: options.onProgress,
        resolve,
        reject,
      }

      recorder.start(250)
    })
  }

  public cancelRecording(): void {
    if (!this.recording) return
    const rec = this.recording
    this.recording = null
    try {
      if (rec.recorder.state !== 'inactive') rec.recorder.stop()
    } catch {
      // ignore
    }
    this.restoreAfterRecording(rec)
  }

  private finishRecordingCleanup(): void {
    const rec = this.recording
    this.recording = null
    if (rec) {
      this.restoreAfterRecording(rec)
    }
  }

  private restoreAfterRecording(rec: RecordingSession): void {
    const activeCam = this.mode === 'cabinet' ? this.cabinetCamera : this.inspectCamera
    const activeCtrl = this.mode === 'cabinet' ? this.cabinetControls : this.inspectControls
    activeCam.position.copy(rec.savedCamPos)
    activeCtrl.target.copy(rec.savedTarget)
    activeCtrl.autoRotate = rec.savedAutoRotate
    activeCtrl.enabled = true
    activeCtrl.update()
    this.updateCabinetSlotVisuals()
  }

  // ============================================================================
  // Main 60fps Animation Loop
  // ============================================================================
  private animate = (now: number): void => {
    if (this.disposed) return
    this.rafId = window.requestAnimationFrame(this.animate)

    const dt = Math.min(0.033, Math.max(0.001, (now - this.lastFrameTime) / 1000))
    this.lastFrameTime = now
    const elapsed = (now - this.startTime) / 1000

    // Decay kinetic impulses smoothly
    this.shakeEnergy *= Math.exp(-dt * 2.05)
    this.sweepEnergy *= Math.exp(-dt * 1.85)
    if (this.shakeEnergy < 0.002) this.shakeEnergy = 0
    if (this.sweepEnergy < 0.002) this.sweepEnergy = 0

    // Smooth tilt vector (pointer or mobile gyroscope, or choreographed sweep during recording)
    let targetTx = this.useGyro ? this.gyroTiltTarget.x : this.pointerTiltTarget.x
    let targetTy = this.useGyro ? this.gyroTiltTarget.y : this.pointerTiltTarget.y

    const activeScene = this.mode === 'cabinet' ? this.cabinetScene : this.inspectScene
    const activeCamera = this.mode === 'cabinet' ? this.cabinetCamera : this.inspectCamera
    const activeControls = this.mode === 'cabinet' ? this.cabinetControls : this.inspectControls

    // Choreographed 10s Showcase Camera + Quicksand Bursts during Video Recording!
    if (this.recording) {
      const rec = this.recording
      const recSec = (now - rec.startTime) / 1000
      const ratio = Math.min(1, recSec / rec.durationSec)
      rec.onProgress(ratio)

      // Trigger two dramatic physical quicksand shake + holo flash bursts!
      if (!rec.burst1Fired && recSec >= 0.9) {
        rec.burst1Fired = true
        this.triggerShakeAll(1.25)
      }
      if (!rec.burst2Fired && recSec >= 5.3) {
        rec.burst2Fired = true
        this.triggerShakeAll(1.35)
      }

      // Smooth sinusoidal holo tilt sweep so rainbow bands glide across all badges
      targetTx = Math.sin(ratio * Math.PI * 4) * 0.95
      targetTy = Math.cos(ratio * Math.PI * 2) * 0.55

      if (this.mode === 'cabinet') {
        const az = Math.sin(ratio * Math.PI * 2) * 0.38
        const elev = 0.2 + Math.sin(ratio * Math.PI * 2 - 0.5) * 0.65
        const baseD = rec.format === 'portrait-3x4' ? 15.1 : 13.6
        const dist = baseD - Math.sin(ratio * Math.PI) * 0.75
        activeCamera.position.set(Math.sin(az) * dist, elev, Math.cos(az) * dist)
        activeCamera.lookAt(0, 0.05, 0)
      } else {
        const baseDist = this.inspectHandle?.inspectCameraDistance ?? 2.7
        const angle = ratio * Math.PI * 2
        const elev = Math.sin(ratio * Math.PI * 2) * 0.45
        activeCamera.position.set(
          Math.sin(angle) * baseDist,
          elev,
          Math.cos(angle) * baseDist
        )
        activeCamera.lookAt(0, 0, 0)
      }

      if (recSec >= rec.durationSec && rec.recorder.state === 'recording') {
        rec.recorder.stop()
      }
    } else {
      activeControls.update()
    }

    const lerpK = Math.min(1, dt * 8.5)
    this.smoothTilt.x += (targetTx - this.smoothTilt.x) * lerpK
    this.smoothTilt.y += (targetTy - this.smoothTilt.y) * lerpK

    // Measure camera orbit velocity for physical quicksand agitation
    this.currCamDir.copy(activeCamera.position).normalize()
    let camDeltaX = 0
    let camDeltaY = 0
    if (this.hasPrevCamDir) {
      camDeltaX = this.currCamDir.x - this.prevCamDir.x
      camDeltaY = this.currCamDir.y - this.prevCamDir.y
    }
    this.prevCamDir.copy(this.currCamDir)
    this.hasPrevCamDir = true

    const updateCtx = {
      dt,
      elapsed,
      tiltX: this.smoothTilt.x,
      tiltY: this.smoothTilt.y,
      shakeEnergy: this.shakeEnergy,
      sweepEnergy: this.sweepEnergy,
      camDirDeltaX: camDeltaX,
      camDirDeltaY: camDeltaY,
      finishMode: this.finishMode,
      ledColor: this.ledColor,
    }

    if (this.mode === 'cabinet') {
      this.cabinetHandle.update(elapsed)
      for (const mount of this.slotMounts) {
        if (!mount) continue
        mount.handle.update(updateCtx)

        // Smooth lift & hover preview when dragging a collectible to swap slots!
        const isBeingDragged = this.draggingSlot === mount.slotIndex
        const targetPos = mount.basePos.clone()
        if (isBeingDragged) {
          if (this.dropTargetSlot !== null) {
            const dest = SLOT_COORDS[this.dropTargetSlot]
            targetPos.set(dest.x, dest.y + 0.16, dest.z + 0.36)
          } else {
            targetPos.y += 0.16
            targetPos.z += 0.36
          }
        }
        mount.handle.group.position.lerp(targetPos, Math.min(1, dt * 14))
      }
    } else {
      if (this.inspectHandle) {
        this.inspectHandle.update(updateCtx)
        this.inspectHandle.group.position.y = Math.sin(elapsed * 1.45) * 0.032
      }
      this.inspectLights.stageHalo.rotation.z = elapsed * 0.25
    }

    this.renderer.render(activeScene, activeCamera)

    // Blit WebGL output cleanly onto recording compositor canvas at exact 3:4 or 16:9 ratio
    if (this.recording && this.recording.recorder.state === 'recording') {
      const rec = this.recording
      const cw = rec.compCanvas.width
      const ch = rec.compCanvas.height
      const src = this.renderer.domElement
      const srcAspect = src.width / Math.max(1, src.height)
      const dstAspect = cw / ch

      rec.compCtx.fillStyle = LED_MOOD_MAP[this.ledMoodId].backdropBottom
      rec.compCtx.fillRect(0, 0, cw, ch)

      // Smart center-cover crop keeping vitrine framed crisply
      let sx = 0
      let sy = 0
      let sw = src.width
      let sh = src.height
      if (srcAspect > dstAspect) {
        sw = src.height * dstAspect
        sx = (src.width - sw) / 2
      } else {
        sh = src.width / dstAspect
        sy = (src.height - sh) / 2
      }
      rec.compCtx.drawImage(src, sx, sy, sw, sh, 0, 0, cw, ch)

      if (rec.includePlaque) {
        this.drawEditorialPlaque(rec.compCtx, cw, ch, {
          cabinetTitle: rec.title,
          moodLabel: rec.moodLabel,
        })
      }
    }
  }

  public dispose(): void {
    this.disposed = true
    window.cancelAnimationFrame(this.rafId)
    this.cancelRecording()
    this.resizeObserver.disconnect()

    const el = this.renderer.domElement
    el.removeEventListener('pointerdown', this.handlePointerDown)
    el.removeEventListener('pointermove', this.handlePointerMove)
    window.removeEventListener('pointerup', this.handlePointerUp)

    this.cabinetControls.dispose()
    this.inspectControls.dispose()

    disposeObject3D(this.cabinetScene)
    disposeObject3D(this.inspectScene)
    this.envRT.dispose()
    this.renderer.dispose()

    if (el.parentNode === this.container) {
      this.container.removeChild(el)
    }
  }
}

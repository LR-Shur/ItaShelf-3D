import {
  LED_MOOD_MAP,
  MATERIAL_FILTER_MAP,
  PROCEDURAL_ART_MAP,
  QUICKSAND_PALETTE_MAP,
  TOTAL_SLOTS,
  createDefaultShelfState,
} from '../data/presets'
import type {
  ArtSource,
  GoodsType,
  LedMoodId,
  MaterialFilterId,
  ProceduralArtId,
  QuicksandPaletteId,
  ShelfItem,
  ShelfState,
  ShikishiVariant,
  StandeeStyle,
} from '../types/shelf'

const STORAGE_KEY = 'itashelf-3d-state-v1'
const VALID_GOODS_TYPES = new Set<GoodsType>(['badge', 'quicksand', 'standee', 'shikishi'])

function sanitizeArt(raw: unknown): ArtSource {
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    if (
      obj.kind === 'preset' &&
      typeof obj.presetId === 'string' &&
      obj.presetId in PROCEDURAL_ART_MAP
    ) {
      return { kind: 'preset', presetId: obj.presetId as ProceduralArtId }
    }
    if (
      obj.kind === 'upload' &&
      typeof obj.dataUrl === 'string' &&
      obj.dataUrl.startsWith('data:image/')
    ) {
      const aspect =
        typeof obj.aspectRatio === 'number' && Number.isFinite(obj.aspectRatio)
          ? Math.max(0.35, Math.min(2.8, obj.aspectRatio))
          : 1
      return {
        kind: 'upload',
        dataUrl: obj.dataUrl,
        aspectRatio: aspect,
        fileName: typeof obj.fileName === 'string' ? obj.fileName.slice(0, 80) : undefined,
      }
    }
  }
  return { kind: 'preset', presetId: 'celestial-emblem' }
}

function sanitizeItem(raw: unknown, idx: number): ShelfItem | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  const type =
    typeof obj.type === 'string' && VALID_GOODS_TYPES.has(obj.type as GoodsType)
      ? (obj.type as GoodsType)
      : 'badge'

  const quicksandPalette: QuicksandPaletteId =
    typeof obj.quicksandPalette === 'string' && obj.quicksandPalette in QUICKSAND_PALETTE_MAP
      ? (obj.quicksandPalette as QuicksandPaletteId)
      : 'starlight-gold'

  const shikishiVariant: ShikishiVariant =
    obj.shikishiVariant === 'polaroid' ? 'polaroid' : 'shikishi'

  const standeeStyle: StandeeStyle = obj.standeeStyle === 'rounded' ? 'rounded' : 'arch'

  const holoIntensity =
    typeof obj.holoIntensity === 'number' && Number.isFinite(obj.holoIntensity)
      ? Math.max(0.3, Math.min(1.8, obj.holoIntensity))
      : 1.0

  const accentColor =
    typeof obj.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(obj.accentColor)
      ? obj.accentColor
      : '#f0c874'

  return {
    id: typeof obj.id === 'string' && obj.id.length > 0 ? obj.id : `slot-${idx}-${Date.now()}`,
    title:
      typeof obj.title === 'string' && obj.title.trim().length > 0
        ? obj.title.trim().slice(0, 48)
        : `Item #${idx + 1}`,
    type,
    art: sanitizeArt(obj.art),
    accentColor,
    holoIntensity,
    quicksandPalette,
    shikishiVariant,
    standeeStyle,
    serialCode:
      typeof obj.serialCode === 'string' && obj.serialCode.length > 0
        ? obj.serialCode.slice(0, 16)
        : `IS-0${Math.floor(idx / 4) + 1}0${(idx % 4) + 1}`,
  }
}

export function validateShelfRecipe(parsed: unknown): ShelfState | null {
  if (!parsed || typeof parsed !== 'object') return null
  const obj = parsed as Record<string, unknown>
  if (!Array.isArray(obj.slots)) return null

  const ledMood: LedMoodId =
    typeof obj.ledMood === 'string' && obj.ledMood in LED_MOOD_MAP
      ? (obj.ledMood as LedMoodId)
      : 'warm-white'

  const materialFilter: MaterialFilterId =
    typeof obj.materialFilter === 'string' && obj.materialFilter in MATERIAL_FILTER_MAP
      ? (obj.materialFilter as MaterialFilterId)
      : 'double-flash'

  const slots: Array<ShelfItem | null> = Array.from({ length: TOTAL_SLOTS }, (_, i) =>
    sanitizeItem(obj.slots ? (obj.slots as unknown[])[i] : null, i)
  )

  return {
    version: 1,
    cabinetTitle:
      typeof obj.cabinetTitle === 'string' && obj.cabinetTitle.trim().length > 0
        ? obj.cabinetTitle.trim().slice(0, 60)
        : 'ATELIER NO.01 · COLLECTOR VITRINE',
    ledMood,
    materialFilter,
    slots,
  }
}

export function loadPersistedShelfState(): ShelfState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultShelfState()
    const validated = validateShelfRecipe(JSON.parse(raw))
    return validated ?? createDefaultShelfState()
  } catch {
    return createDefaultShelfState()
  }
}

export function persistShelfState(state: ShelfState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Gracefully skip if user embedded very large base64 textures exceeding localStorage quota
  }
}

export function exportRecipeJsonFile(state: ShelfState): void {
  const payload = {
    schema: 'itashelf-3d-recipe-v1',
    exportedAt: new Date().toISOString(),
    ...state,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `itashelf-3d-recipe-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

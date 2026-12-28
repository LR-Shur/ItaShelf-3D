export type GoodsType = 'badge' | 'quicksand' | 'standee' | 'shikishi'

export type ShikishiVariant = 'shikishi' | 'polaroid'

export type StandeeStyle = 'arch' | 'rounded'

export type LedMoodId =
  | 'warm-white'
  | 'sakura-neon'
  | 'deep-starlight'
  | 'vintage-amber'
  | 'aurora-cool'

export type MaterialFilterId =
  | 'double-flash'
  | 'crushed-glass'
  | 'velvet-pearl'
  | 'gilded-holo'

export type QuicksandPaletteId =
  | 'starlight-gold'
  | 'sakura-opal'
  | 'deep-amethyst'
  | 'sunset-amber'
  | 'aurora-mint'

export type ProceduralArtId =
  | 'celestial-emblem'
  | 'lunar-fluid'
  | 'retro-cassette'
  | 'solar-sundial'
  | 'botanical-glass'
  | 'nocturne-vinyl'

export type Locale = 'zh' | 'en'

export type ArtSource =
  | {
      kind: 'preset'
      presetId: ProceduralArtId
    }
  | {
      kind: 'upload'
      dataUrl: string
      aspectRatio: number
      fileName?: string
    }

export interface ShelfItem {
  id: string
  title: string
  type: GoodsType
  art: ArtSource
  accentColor: string
  holoIntensity: number
  quicksandPalette: QuicksandPaletteId
  shikishiVariant: ShikishiVariant
  standeeStyle: StandeeStyle
  serialCode: string
}

export interface ShelfState {
  version: 1
  cabinetTitle: string
  ledMood: LedMoodId
  materialFilter: MaterialFilterId
  slots: Array<ShelfItem | null>
}

export interface LedMoodPreset {
  id: LedMoodId
  nameZh: string
  nameEn: string
  ledColor: string
  secondaryColor: string
  ambientColor: string
  glassTint: string
  backdropTop: string
  backdropBottom: string
  swatchGradient: string
}

export interface MaterialFilterPreset {
  id: MaterialFilterId
  shaderIndex: number
  nameZh: string
  nameEn: string
  descZh: string
  descEn: string
  accentHex: string
}

export interface QuicksandPalettePreset {
  id: QuicksandPaletteId
  nameZh: string
  nameEn: string
  colors: [string, string, string, string]
}

export interface ProceduralArtMeta {
  id: ProceduralArtId
  nameZh: string
  nameEn: string
  accentColor: string
  recommendedType: GoodsType
  hasAlpha: boolean
}

export type ViewMode = 'cabinet' | 'inspect'

export type ExportVideoFormat = 'portrait-3x4' | 'landscape-16x9'

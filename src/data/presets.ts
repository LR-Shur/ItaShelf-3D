import type {
  GoodsType,
  LedMoodId,
  LedMoodPreset,
  MaterialFilterId,
  MaterialFilterPreset,
  ProceduralArtId,
  ProceduralArtMeta,
  QuicksandPaletteId,
  QuicksandPalettePreset,
  ShelfState,
} from '../types/shelf'

export const TOTAL_SLOTS = 12
export const TIERS_COUNT = 3
export const SLOTS_PER_TIER = 4

export const LED_MOODS: LedMoodPreset[] = [
  {
    id: 'warm-white',
    nameZh: '暖白展示灯',
    nameEn: 'Warm Gallery',
    ledColor: '#ffe7c4',
    secondaryColor: '#f3cf98',
    ambientColor: '#251e18',
    glassTint: '#fff5e4',
    backdropTop: '#141210',
    backdropBottom: '#090808',
    swatchGradient: 'linear-gradient(135deg, #fff3dc, #e5be82)',
  },
  {
    id: 'sakura-neon',
    nameZh: '樱粉霓虹',
    nameEn: 'Sakura Neon',
    ledColor: '#ff89ba',
    secondaryColor: '#ffd2e4',
    ambientColor: '#271422',
    glassTint: '#ffdce9',
    backdropTop: '#160d15',
    backdropBottom: '#0a070c',
    swatchGradient: 'linear-gradient(135deg, #ffb6d5, #f05a9a)',
  },
  {
    id: 'deep-starlight',
    nameZh: '深海星蓝',
    nameEn: 'Deep Starlight',
    ledColor: '#58ceff',
    secondaryColor: '#98b9ff',
    ambientColor: '#0e1d30',
    glassTint: '#c8f0ff',
    backdropTop: '#0b1322',
    backdropBottom: '#060911',
    swatchGradient: 'linear-gradient(135deg, #7be2ff, #3b7be8)',
  },
  {
    id: 'vintage-amber',
    nameZh: '复古琥珀',
    nameEn: 'Vintage Amber',
    ledColor: '#f5a54a',
    secondaryColor: '#e26e45',
    ambientColor: '#2a180d',
    glassTint: '#ffdfb8',
    backdropTop: '#17100b',
    backdropBottom: '#0a0706',
    swatchGradient: 'linear-gradient(135deg, #ffca78, #d4692c)',
  },
  {
    id: 'aurora-cool',
    nameZh: '极光冷白',
    nameEn: 'Aurora Frost',
    ledColor: '#c4f6ff',
    secondaryColor: '#82efc8',
    ambientColor: '#102427',
    glassTint: '#dcfff9',
    backdropTop: '#0c171b',
    backdropBottom: '#060a0d',
    swatchGradient: 'linear-gradient(135deg, #e0fbff, #6fe6c0)',
  },
]

export const LED_MOOD_MAP: Record<LedMoodId, LedMoodPreset> = Object.fromEntries(
  LED_MOODS.map((m) => [m.id, m])
) as Record<LedMoodId, LedMoodPreset>

export const MATERIAL_FILTERS: MaterialFilterPreset[] = [
  {
    id: 'double-flash',
    shaderIndex: 0,
    nameZh: '双闪彩虹',
    nameEn: 'Double-Flash Prism',
    descZh: '双轴菲涅尔彩虹衍射 + 高密微闪星砂',
    descEn: 'Dual-axis Fresnel rainbow diffraction & starlight glitter',
    accentHex: '#7be0ff',
  },
  {
    id: 'crushed-glass',
    shaderIndex: 1,
    nameZh: '碎玻璃星钻',
    nameEn: 'Crushed Glass',
    descZh: '几何碎钻棱镜切面，强对比折光闪烁',
    descEn: 'Faceted Voronoi crystal prism shards with sharp glints',
    accentHex: '#d9ecff',
  },
  {
    id: 'velvet-pearl',
    shaderIndex: 2,
    nameZh: '珠光哑膜',
    nameEn: 'Velvet Pearl',
    descZh: '细腻缎面柔光珠贝质感，边缘虹彩晕染',
    descEn: 'Silky satin opalescent sheen with soft iridescent bloom',
    accentHex: '#f5d2df',
  },
  {
    id: 'gilded-holo',
    shaderIndex: 3,
    nameZh: '鎏金幻彩',
    nameEn: 'Gilded Holo',
    descZh: '24K 液态鎏金反射叠加香槟星箔闪点',
    descEn: 'Liquid 24K gold shimmer layered with champagne foil dust',
    accentHex: '#f2ca76',
  },
]

export const MATERIAL_FILTER_MAP: Record<MaterialFilterId, MaterialFilterPreset> =
  Object.fromEntries(MATERIAL_FILTERS.map((f) => [f.id, f])) as Record<
    MaterialFilterId,
    MaterialFilterPreset
  >

export const QUICKSAND_PALETTES: QuicksandPalettePreset[] = [
  {
    id: 'starlight-gold',
    nameZh: '星辉流金',
    nameEn: 'Starlight Gold',
    colors: ['#ffe08a', '#7ce0ff', '#fff8e3', '#f4b552'],
  },
  {
    id: 'sakura-opal',
    nameZh: '樱粉欧泊',
    nameEn: 'Sakura Opal',
    colors: ['#ff9bc7', '#fff2f8', '#ffd79b', '#d9a4ff'],
  },
  {
    id: 'deep-amethyst',
    nameZh: '星云紫晶',
    nameEn: 'Nebula Amethyst',
    colors: ['#b995ff', '#74d6ff', '#f7ecff', '#ff9ad6'],
  },
  {
    id: 'sunset-amber',
    nameZh: '落日琥珀',
    nameEn: 'Sunset Amber',
    colors: ['#ffb866', '#ff7b6b', '#fff1d1', '#f7d378'],
  },
  {
    id: 'aurora-mint',
    nameZh: '极光薄荷',
    nameEn: 'Aurora Mint',
    colors: ['#7cf2d4', '#8fd8ff', '#f0fffc', '#c8b8ff'],
  },
]

export const QUICKSAND_PALETTE_MAP: Record<QuicksandPaletteId, QuicksandPalettePreset> =
  Object.fromEntries(QUICKSAND_PALETTES.map((p) => [p.id, p])) as Record<
    QuicksandPaletteId,
    QuicksandPalettePreset
  >

export const PROCEDURAL_ARTS: ProceduralArtMeta[] = [
  {
    id: 'celestial-emblem',
    nameZh: '星辰几何徽章',
    nameEn: 'Celestial Geometry',
    accentColor: '#f0c874',
    recommendedType: 'badge',
    hasAlpha: false,
  },
  {
    id: 'lunar-fluid',
    nameZh: '月相流体艺术',
    nameEn: 'Lunar Phase Fluid',
    accentColor: '#76d4ff',
    recommendedType: 'quicksand',
    hasAlpha: false,
  },
  {
    id: 'retro-cassette',
    nameZh: '复古磁带插画',
    nameEn: 'Retro C-60 Cassette',
    accentColor: '#f49a66',
    recommendedType: 'shikishi',
    hasAlpha: false,
  },
  {
    id: 'solar-sundial',
    nameZh: '日晷棱镜纹章',
    nameEn: 'Solar Prism Arch',
    accentColor: '#f3cb7c',
    recommendedType: 'standee',
    hasAlpha: true,
  },
  {
    id: 'botanical-glass',
    nameZh: '琉璃银杏标本',
    nameEn: 'Botanical Glass Crest',
    accentColor: '#72e3c0',
    recommendedType: 'standee',
    hasAlpha: true,
  },
  {
    id: 'nocturne-vinyl',
    nameZh: '夜航黑胶票根',
    nameEn: 'Nocturne Vinyl Print',
    accentColor: '#ff8cb8',
    recommendedType: 'badge',
    hasAlpha: false,
  },
]

export const PROCEDURAL_ART_MAP: Record<ProceduralArtId, ProceduralArtMeta> = Object.fromEntries(
  PROCEDURAL_ARTS.map((a) => [a.id, a])
) as Record<ProceduralArtId, ProceduralArtMeta>

export const GOODS_TYPE_META: Record<
  GoodsType,
  {
    nameZh: string
    nameEn: string
    shortZh: string
    shortEn: string
    spec: string
  }
> = {
  badge: {
    nameZh: '58mm 双闪彩虹吧唧',
    nameEn: '58mm Double-Flash Holo Badge',
    shortZh: '双闪吧唧',
    shortEn: 'Holo Badge',
    spec: 'Ø58mm · Tinplate + Dual-Axis Holo',
  },
  quicksand: {
    nameZh: '物理流沙麻将亚克力砖',
    nameEn: 'Physics Quicksand Mahjong Brick',
    shortZh: '流沙麻将',
    shortEn: 'Quicksand',
    spec: '60×90×18mm · 1,200+ Glitter Particles',
  },
  standee: {
    nameZh: '双层倒角亚克力立牌',
    nameEn: 'Double-Layer Acrylic Standee',
    shortZh: '双层立牌',
    shortEn: 'Standee',
    spec: '150mm · 5mm Beveled Double-Layer',
  },
  shikishi: {
    nameZh: '烫金色纸 / 拍立得透卡',
    nameEn: 'Gold-Foil Shikishi / Clear Polaroid',
    shortZh: '色纸/透卡',
    shortEn: 'Shikishi/Card',
    spec: '120×135mm · 24K Foil / Frosted Acetate',
  },
}

export function createDefaultShelfState(): ShelfState {
  return {
    version: 1,
    cabinetTitle: 'ATELIER NO.01 · COLLECTOR VITRINE',
    ledMood: 'warm-white',
    materialFilter: 'double-flash',
    slots: [
      // Tier 1 (Top Shelf): Standees & Centerpiece Quicksand
      {
        id: 'slot-demo-0',
        title: 'Solar Prism Arch',
        type: 'standee',
        art: { kind: 'preset', presetId: 'solar-sundial' },
        accentColor: '#f3cb7c',
        holoIntensity: 1.0,
        quicksandPalette: 'starlight-gold',
        shikishiVariant: 'shikishi',
        standeeStyle: 'arch',
        serialCode: 'IS-0101',
      },
      {
        id: 'slot-demo-1',
        title: 'Lunar Phase Quicksand',
        type: 'quicksand',
        art: { kind: 'preset', presetId: 'lunar-fluid' },
        accentColor: '#76d4ff',
        holoIntensity: 1.1,
        quicksandPalette: 'starlight-gold',
        shikishiVariant: 'shikishi',
        standeeStyle: 'arch',
        serialCode: 'IS-0102',
      },
      {
        id: 'slot-demo-2',
        title: 'Botanical Glass Crest',
        type: 'standee',
        art: { kind: 'preset', presetId: 'botanical-glass' },
        accentColor: '#72e3c0',
        holoIntensity: 1.0,
        quicksandPalette: 'aurora-mint',
        shikishiVariant: 'shikishi',
        standeeStyle: 'arch',
        serialCode: 'IS-0103',
      },
      {
        id: 'slot-demo-3',
        title: 'Sakura Lunar Block',
        type: 'quicksand',
        art: { kind: 'preset', presetId: 'celestial-emblem' },
        accentColor: '#ff9bc7',
        holoIntensity: 1.05,
        quicksandPalette: 'sakura-opal',
        shikishiVariant: 'shikishi',
        standeeStyle: 'rounded',
        serialCode: 'IS-0104',
      },

      // Tier 2 (Middle Shelf): 58mm Double-Flash Holo Badge Row
      {
        id: 'slot-demo-4',
        title: 'Celestial Geometry 58mm',
        type: 'badge',
        art: { kind: 'preset', presetId: 'celestial-emblem' },
        accentColor: '#f0c874',
        holoIntensity: 1.2,
        quicksandPalette: 'starlight-gold',
        shikishiVariant: 'shikishi',
        standeeStyle: 'arch',
        serialCode: 'IS-0201',
      },
      {
        id: 'slot-demo-5',
        title: 'Lunar Fluid Holo Badge',
        type: 'badge',
        art: { kind: 'preset', presetId: 'lunar-fluid' },
        accentColor: '#76d4ff',
        holoIntensity: 1.15,
        quicksandPalette: 'starlight-gold',
        shikishiVariant: 'shikishi',
        standeeStyle: 'arch',
        serialCode: 'IS-0202',
      },
      {
        id: 'slot-demo-6',
        title: 'Nocturne Vinyl Badge',
        type: 'badge',
        art: { kind: 'preset', presetId: 'nocturne-vinyl' },
        accentColor: '#ff8cb8',
        holoIntensity: 1.2,
        quicksandPalette: 'sakura-opal',
        shikishiVariant: 'shikishi',
        standeeStyle: 'arch',
        serialCode: 'IS-0203',
      },
      {
        id: 'slot-demo-7',
        title: 'Retro C-60 Badge',
        type: 'badge',
        art: { kind: 'preset', presetId: 'retro-cassette' },
        accentColor: '#f49a66',
        holoIntensity: 1.1,
        quicksandPalette: 'sunset-amber',
        shikishiVariant: 'shikishi',
        standeeStyle: 'arch',
        serialCode: 'IS-0204',
      },

      // Tier 3 (Bottom Shelf): Gold-Foil Shikishi, Clear Polaroid & Quicksand
      {
        id: 'slot-demo-8',
        title: 'C-60 Cassette Shikishi',
        type: 'shikishi',
        art: { kind: 'preset', presetId: 'retro-cassette' },
        accentColor: '#f49a66',
        holoIntensity: 1.0,
        quicksandPalette: 'sunset-amber',
        shikishiVariant: 'shikishi',
        standeeStyle: 'rounded',
        serialCode: 'IS-0301',
      },
      {
        id: 'slot-demo-9',
        title: 'Celestial Gilded Board',
        type: 'shikishi',
        art: { kind: 'preset', presetId: 'celestial-emblem' },
        accentColor: '#f0c874',
        holoIntensity: 1.05,
        quicksandPalette: 'starlight-gold',
        shikishiVariant: 'shikishi',
        standeeStyle: 'rounded',
        serialCode: 'IS-0302',
      },
      {
        id: 'slot-demo-10',
        title: 'Nocturne Clear Polaroid',
        type: 'shikishi',
        art: { kind: 'preset', presetId: 'nocturne-vinyl' },
        accentColor: '#b995ff',
        holoIntensity: 1.1,
        quicksandPalette: 'deep-amethyst',
        shikishiVariant: 'polaroid',
        standeeStyle: 'rounded',
        serialCode: 'IS-0303',
      },
      null, // Leave 1 inviting empty slot ready for user's first custom upload!
    ],
  }
}

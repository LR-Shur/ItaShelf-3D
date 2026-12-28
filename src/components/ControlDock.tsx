import React, { useMemo, useState } from 'react'
import {
  Disc3,
  Download,
  Eye,
  FolderUp,
  Frame,
  Gem,
  GripVertical,
  ImagePlus,
  Lightbulb,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react'
import { getArtThumbnailUrl, getProceduralArtThumbnail } from '../art/proceduralArt'
import {
  GOODS_TYPE_META,
  LED_MOODS,
  MATERIAL_FILTERS,
  PROCEDURAL_ARTS,
  QUICKSAND_PALETTES,
} from '../data/presets'
import type {
  GoodsType,
  LedMoodId,
  Locale,
  MaterialFilterId,
  ProceduralArtId,
  QuicksandPaletteId,
  ShelfItem,
  ShelfState,
} from '../types/shelf'
import type { CopyMap } from '../utils/i18n'

interface ControlDockProps {
  openMobile: boolean
  locale: Locale
  copy: CopyMap
  state: ShelfState
  selectedSlot: number
  onCloseMobile: () => void
  onSelectSlot: (slotIndex: number) => void
  onInspectSlot: (slotIndex: number) => void
  onSwapSlots: (fromIndex: number, toIndex: number) => void
  onUpdateSlotItem: (slotIndex: number, patch: Partial<ShelfItem>) => void
  onRemoveSlotItem: (slotIndex: number) => void
  onApplyPresetToSlot: (slotIndex: number, presetId: ProceduralArtId, type?: GoodsType) => void
  onTriggerUploadForSlot: (slotIndex: number, defaultType?: GoodsType) => void
  onChangeLedMood: (moodId: LedMoodId) => void
  onChangeMaterialFilter: (filterId: MaterialFilterId) => void
  onChangeCabinetTitle: (title: string) => void
  onResetShowcase: () => void
  onExportJson: () => void
  onTriggerImportJson: () => void
}

const GOODS_BUTTONS: Array<{
  type: GoodsType
  icon: React.FC<{ className?: string }>
}> = [
  { type: 'badge', icon: Disc3 },
  { type: 'quicksand', icon: Sparkles },
  { type: 'standee', icon: Gem },
  { type: 'shikishi', icon: Frame },
]

export const ControlDock: React.FC<ControlDockProps> = ({
  openMobile,
  locale,
  copy,
  state,
  selectedSlot,
  onCloseMobile,
  onSelectSlot,
  onInspectSlot,
  onSwapSlots,
  onUpdateSlotItem,
  onRemoveSlotItem,
  onApplyPresetToSlot,
  onTriggerUploadForSlot,
  onChangeLedMood,
  onChangeMaterialFilter,
  onChangeCabinetTitle,
  onResetShowcase,
  onExportJson,
  onTriggerImportJson,
}) => {
  const [dragFromSlot, setDragFromSlot] = useState<number | null>(null)
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null)
  const [createType, setCreateType] = useState<GoodsType>('badge')

  const selectedItem = state.slots[selectedSlot] ?? null

  const presetThumbs = useMemo(
    () =>
      PROCEDURAL_ARTS.map((meta) => ({
        ...meta,
        thumb: getProceduralArtThumbnail(meta.id),
      })),
    []
  )

  const tierLabels = [copy.tier1, copy.tier2, copy.tier3]

  const content = (
    <div className="flex h-full flex-col bg-[#0d1018] text-[#ece8df]">
      {/* Mobile Drawer Close Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 lg:hidden">
        <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#e8cf90]">
          Studio Controls
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-white/12 text-[#c8c4bc]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="studio-scroll flex-1 space-y-5 overflow-y-auto p-4">
        {/* 1. Quick Upload / Goods-ify CTA */}
        <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#f5f1e8]">{copy.uploadTitle}</span>
            <span className="font-mono text-[10px] text-[#8f8c84]">SLOT #{selectedSlot + 1}</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#928f87]">{copy.uploadHint}</p>

          {/* Choose Goods Type when uploading to empty slot */}
          {!selectedItem && (
            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {GOODS_BUTTONS.map(({ type, icon: Icon }) => {
                const active = createType === type
                const meta = GOODS_TYPE_META[type]
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setCreateType(type)}
                    className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border py-2 text-[10px] transition ${
                      active
                        ? 'border-[#ecd18d]/60 bg-[#ecd18d]/14 text-white'
                        : 'border-white/10 bg-white/[0.02] text-[#9e9b93] hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="truncate px-1">
                      {locale === 'zh' ? meta.shortZh : meta.shortEn}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              onTriggerUploadForSlot(selectedSlot, selectedItem ? selectedItem.type : createType)
            }
            className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ecd18d]/45 bg-[#ecd18d]/12 py-2.5 text-xs font-semibold text-[#fdf6e6] transition hover:border-[#ecd18d] hover:bg-[#ecd18d]/20"
          >
            <Upload className="h-3.5 w-3.5 text-[#f0d38c]" />
            <span>{selectedItem ? copy.replaceArt : copy.uploadBtn}</span>
          </button>

          {/* Original Procedural Canvas Sample Art Strip */}
          <div className="mt-3">
            <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#8c8981]">
              {copy.orPreset}
            </span>
            <div className="mt-2 grid grid-cols-6 gap-1.5">
              {presetThumbs.map((art) => {
                const isActive =
                  selectedItem?.art.kind === 'preset' && selectedItem.art.presetId === art.id
                return (
                  <button
                    key={art.id}
                    type="button"
                    title={locale === 'zh' ? art.nameZh : art.nameEn}
                    onClick={() =>
                      onApplyPresetToSlot(
                        selectedSlot,
                        art.id,
                        selectedItem ? undefined : createType
                      )
                    }
                    className={`group relative aspect-square cursor-pointer overflow-hidden rounded-lg border transition ${
                      isActive
                        ? 'border-[#f0d38c] ring-1 ring-[#f0d38c]/60'
                        : 'border-white/12 hover:border-white/35'
                    }`}
                  >
                    <img
                      src={art.thumb}
                      alt={art.nameEn}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* 2. Selected Slot Collectible Inspector */}
        <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-3.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b4b0a6]">
              {copy.selectedSlot} · #{selectedSlot + 1}
            </span>
            {selectedItem && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onInspectSlot(selectedSlot)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-white/14 bg-white/[0.05] px-2 py-1 text-[11px] font-medium text-[#f2ece0] hover:border-white/30"
                >
                  <Eye className="h-3 w-3 text-[#8ad8ff]" />
                  <span>{copy.inspectItem}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveSlotItem(selectedSlot)}
                  title={copy.removeItem}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-white/10 text-[#9c9890] hover:border-rose-400/50 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {selectedItem ? (
            <div className="mt-3 space-y-3.5">
              {/* Item Title */}
              <input
                type="text"
                value={selectedItem.title}
                maxLength={42}
                placeholder={copy.itemTitlePlaceholder}
                onChange={(e) => onUpdateSlotItem(selectedSlot, { title: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-[#090b12] px-3 py-1.5 text-xs text-white outline-none focus:border-[#ecd18d]/50"
              />

              {/* 4 Collectible Forms */}
              <div>
                <span className="text-[11px] text-[#9b9890]">{copy.goodsType}</span>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {GOODS_BUTTONS.map(({ type, icon: Icon }) => {
                    const active = selectedItem.type === type
                    const meta = GOODS_TYPE_META[type]
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => onUpdateSlotItem(selectedSlot, { type })}
                        className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border py-2 text-[10px] transition ${
                          active
                            ? 'border-[#f0d38c]/70 bg-[#f0d38c]/15 font-medium text-white'
                            : 'border-white/10 bg-[#0a0d15] text-[#9f9c94] hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span className="truncate px-1">
                          {locale === 'zh' ? meta.shortZh : meta.shortEn}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Type-Specific Craft Options */}
              {selectedItem.type === 'quicksand' && (
                <div>
                  <span className="text-[11px] text-[#9b9890]">{copy.quicksandColor}</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {QUICKSAND_PALETTES.map((pal) => {
                      const active = selectedItem.quicksandPalette === pal.id
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() =>
                            onUpdateSlotItem(selectedSlot, {
                              quicksandPalette: pal.id as QuicksandPaletteId,
                            })
                          }
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] transition ${
                            active
                              ? 'border-white/40 bg-white/12 text-white'
                              : 'border-white/10 bg-[#0a0d15] text-[#a6a29a] hover:border-white/25'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              background: `linear-gradient(135deg, ${pal.colors[0]}, ${pal.colors[1]})`,
                            }}
                          />
                          <span>{locale === 'zh' ? pal.nameZh : pal.nameEn}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {selectedItem.type === 'shikishi' && (
                <div>
                  <span className="text-[11px] text-[#9b9890]">{copy.cardStyle}</span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['shikishi', copy.shikishiLabel],
                        ['polaroid', copy.polaroidLabel],
                      ] as const
                    ).map(([variant, label]) => (
                      <button
                        key={variant}
                        type="button"
                        onClick={() =>
                          onUpdateSlotItem(selectedSlot, { shikishiVariant: variant })
                        }
                        className={`cursor-pointer rounded-lg border py-1.5 text-[11px] transition ${
                          selectedItem.shikishiVariant === variant
                            ? 'border-[#f0d38c]/65 bg-[#f0d38c]/15 text-white'
                            : 'border-white/10 bg-[#0a0d15] text-[#a39f97] hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedItem.type === 'standee' && (
                <div>
                  <span className="text-[11px] text-[#9b9890]">{copy.standeeFrame}</span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['arch', copy.archLabel],
                        ['rounded', copy.roundedLabel],
                      ] as const
                    ).map(([style, label]) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => onUpdateSlotItem(selectedSlot, { standeeStyle: style })}
                        className={`cursor-pointer rounded-lg border py-1.5 text-[11px] transition ${
                          selectedItem.standeeStyle === style
                            ? 'border-[#f0d38c]/65 bg-[#f0d38c]/15 text-white'
                            : 'border-white/10 bg-[#0a0d15] text-[#a39f97] hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Holo Intensity Slider */}
              <div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#9b9890]">{copy.holoStrength}</span>
                  <span className="font-mono text-[#dfd8c9]">
                    {Math.round(selectedItem.holoIntensity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={1.6}
                  step={0.05}
                  value={selectedItem.holoIntensity}
                  onChange={(e) =>
                    onUpdateSlotItem(selectedSlot, { holoIntensity: Number(e.target.value) })
                  }
                  className="studio-slider mt-1.5 w-full"
                />
              </div>
            </div>
          ) : (
            <div className="mt-3 flex flex-col items-center justify-center rounded-xl border border-dashed border-white/12 py-5 text-center">
              <ImagePlus className="h-5 w-5 text-[#8f8c84]" />
              <p className="mt-2 text-xs text-[#9c9890]">{copy.emptySlot}</p>
              <button
                type="button"
                onClick={() => onTriggerUploadForSlot(selectedSlot, createType)}
                className="mt-2.5 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[11px] font-medium text-white hover:border-white/30"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{copy.addToEmpty}</span>
              </button>
            </div>
          )}
        </section>

        {/* 3. 5 LED Ambient Strip Lighting Moods */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b4b0a6]">
            <Lightbulb className="h-3.5 w-3.5 text-[#f0d38c]" />
            <span>{copy.ledLighting}</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {LED_MOODS.map((mood) => {
              const active = state.ledMood === mood.id
              return (
                <button
                  key={mood.id}
                  type="button"
                  title={locale === 'zh' ? mood.nameZh : mood.nameEn}
                  onClick={() => onChangeLedMood(mood.id as LedMoodId)}
                  className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border px-1 py-2 transition ${
                    active
                      ? 'border-white/45 bg-white/10 text-white'
                      : 'border-white/8 bg-white/[0.02] text-[#9b9890] hover:border-white/20 hover:text-white'
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full border border-white/25"
                    style={{
                      background: mood.swatchGradient,
                      boxShadow: active ? `0 0 12px ${mood.ledColor}` : undefined,
                    }}
                  />
                  <span className="max-w-full truncate text-[9px] leading-none">
                    {locale === 'zh' ? mood.nameZh.slice(0, 4) : mood.nameEn.split(' ')[0]}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* 4. 4 Material Finish Filters */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b4b0a6]">
            <Wand2 className="h-3.5 w-3.5 text-[#88dcff]" />
            <span>{copy.materialFilter}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {MATERIAL_FILTERS.map((filter) => {
              const active = state.materialFilter === filter.id
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => onChangeMaterialFilter(filter.id as MaterialFilterId)}
                  className={`flex cursor-pointer flex-col items-start rounded-xl border px-2.5 py-2 text-left transition ${
                    active
                      ? 'border-white/40 bg-white/10 text-white'
                      : 'border-white/8 bg-white/[0.02] text-[#a29f97] hover:border-white/20 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: filter.accentHex }}
                    />
                    <span className="text-[11px] font-semibold">
                      {locale === 'zh' ? filter.nameZh : filter.nameEn}
                    </span>
                  </div>
                  <span className="mt-0.5 line-clamp-1 text-[10px] text-[#8d8a82]">
                    {locale === 'zh' ? filter.descZh : filter.descEn}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* 5. 3-Tier Drag-to-Reorder Slot Matrix */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b4b0a6]">
              {copy.shelfSlots}
            </span>
          </div>

          <div className="space-y-2">
            {[0, 1, 2].map((tierIdx) => (
              <div key={tierIdx} className="rounded-xl border border-white/8 bg-[#090b12] p-2">
                <span className="mb-1.5 block font-mono text-[9px] tracking-[0.16em] text-[#7c7972]">
                  {tierLabels[tierIdx]}
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((colIdx) => {
                    const slotIdx = tierIdx * 4 + colIdx
                    const item = state.slots[slotIdx]
                    const isSel = selectedSlot === slotIdx
                    const isOver = dragOverSlot === slotIdx && dragFromSlot !== slotIdx

                    return (
                      <button
                        key={slotIdx}
                        type="button"
                        draggable={Boolean(item)}
                        onDragStart={() => setDragFromSlot(slotIdx)}
                        onDragEnd={() => {
                          setDragFromSlot(null)
                          setDragOverSlot(null)
                        }}
                        onDragOver={(e) => {
                          e.preventDefault()
                          if (dragFromSlot !== null) setDragOverSlot(slotIdx)
                        }}
                        onDrop={(e) => {
                          e.preventDefault()
                          if (dragFromSlot !== null && dragFromSlot !== slotIdx) {
                            onSwapSlots(dragFromSlot, slotIdx)
                          }
                          setDragFromSlot(null)
                          setDragOverSlot(null)
                        }}
                        onClick={() => onSelectSlot(slotIdx)}
                        onDoubleClick={() => {
                          if (item) onInspectSlot(slotIdx)
                        }}
                        className={`group relative flex aspect-square cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border transition ${
                          isOver
                            ? 'scale-105 border-white bg-white/15'
                            : isSel
                              ? 'border-[#f0d38c] bg-[#f0d38c]/10 ring-1 ring-[#f0d38c]/40'
                              : 'border-white/10 bg-white/[0.02] hover:border-white/28'
                        }`}
                      >
                        {item ? (
                          <>
                            <img
                              src={getArtThumbnailUrl(item.art)}
                              alt={item.title}
                              className="h-full w-full object-cover opacity-85 transition group-hover:opacity-100"
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-1 py-0.5 text-center font-mono text-[8px] uppercase text-white/90">
                              {item.type === 'quicksand'
                                ? 'SAND'
                                : item.type === 'shikishi' && item.shikishiVariant === 'polaroid'
                                  ? 'CARD'
                                  : item.type}
                            </div>
                            <GripVertical className="absolute right-0.5 top-0.5 h-3 w-3 text-white/55 opacity-0 transition group-hover:opacity-100" />
                          </>
                        ) : (
                          <span className="font-mono text-[9px] text-[#6d6a63]">+{slotIdx + 1}</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Plaque Title & Recipe Footer Actions */}
        <section className="space-y-2.5 border-t border-white/8 pt-3.5">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#8d8a82]">
              {copy.cabinetTitleLabel}
            </label>
            <input
              type="text"
              value={state.cabinetTitle}
              maxLength={56}
              onChange={(e) => onChangeCabinetTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-[#090b12] px-3 py-1.5 font-mono text-[11px] text-[#ebe6dc] outline-none focus:border-[#ecd18d]/50"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 md:hidden">
            <button
              type="button"
              onClick={onTriggerImportJson}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] py-2 text-xs text-[#cfcabe]"
            >
              <FolderUp className="h-3.5 w-3.5" />
              <span>{copy.importJson}</span>
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] py-2 text-xs text-[#cfcabe]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{copy.exportJson}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onResetShowcase}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.02] py-2 text-[11px] text-[#9b9890] transition hover:border-white/25 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{copy.resetDemo}</span>
          </button>
        </section>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Permanent Side Dock */}
      <aside className="hidden h-full w-[356px] shrink-0 border-l border-white/10 lg:block">
        {content}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {openMobile && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/65 backdrop-blur-sm lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile()
          }}
        >
          <aside className="h-full w-[88vw] max-w-[360px] border-l border-white/12 shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  )
}

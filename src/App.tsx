import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Compass,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Wand2,
} from 'lucide-react'
import { processUploadedImageFile } from './art/proceduralArt'
import { ControlDock } from './components/ControlDock'
import { DropOverlay } from './components/DropOverlay'
import { ExportStudioModal } from './components/ExportStudioModal'
import { TopBar } from './components/TopBar'
import {
  GOODS_TYPE_META,
  LED_MOOD_MAP,
  MATERIAL_FILTER_MAP,
  PROCEDURAL_ART_MAP,
  createDefaultShelfState,
} from './data/presets'
import { ItaShelfEngine } from './engine/ItaShelfEngine'
import { useGyroscope } from './hooks/useGyroscope'
import type {
  ExportVideoFormat,
  GoodsType,
  LedMoodId,
  Locale,
  MaterialFilterId,
  ProceduralArtId,
  ShelfItem,
  ShelfState,
  ViewMode,
} from './types/shelf'
import { getCopy } from './utils/i18n'
import {
  exportRecipeJsonFile,
  loadPersistedShelfState,
  persistShelfState,
  validateShelfRecipe,
} from './utils/recipeIO'

export const App: React.FC = () => {
  const [locale, setLocale] = useState<Locale>(() => {
    const lang = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : 'zh'
    return lang.startsWith('zh') ? 'zh' : 'en'
  })
  const copy = useMemo(() => getCopy(locale), [locale])

  const [state, setState] = useState<ShelfState>(() => loadPersistedShelfState())
  const [selectedSlot, setSelectedSlot] = useState<number>(1)
  const [viewMode, setViewMode] = useState<ViewMode>('cabinet')
  const [autoSpin, setAutoSpin] = useState<boolean>(false)
  const [mobileDockOpen, setMobileDockOpen] = useState<boolean>(false)
  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false)
  const [fileDropOverlay, setFileDropOverlay] = useState<boolean>(false)
  const [toast, setToast] = useState<string | null>(null)

  const stageMountRef = useRef<HTMLDivElement | null>(null)
  const engineRef = useRef<ItaShelfEngine | null>(null)
  const uploadInputRef = useRef<HTMLInputElement | null>(null)
  const jsonInputRef = useRef<HTMLInputElement | null>(null)
  const pendingUploadTargetRef = useRef<{ slotIndex: number; defaultType: GoodsType }>({
    slotIndex: 0,
    defaultType: 'badge',
  })
  const dragDepthRef = useRef<number>(0)
  const toastTimerRef = useRef<number | null>(null)

  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  // Persist user shelf cleanly to localStorage
  useEffect(() => {
    persistShelfState(state)
  }, [state])

  // Gyroscope tilt bridge for mobile holo reflection & gravity quicksand
  const handleGyroTilt = useCallback((tilt: { x: number; y: number }, active: boolean) => {
    engineRef.current?.setGyroTilt(tilt.x, tilt.y, active)
  }, [])
  const gyro = useGyroscope(handleGyroTilt)

  // Stable refs for callbacks called inside WebGL engine pointer listeners
  const handleSwapSlots = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return
      setState((prev) => {
        const nextSlots = [...prev.slots]
        const tmp = nextSlots[fromIndex]
        nextSlots[fromIndex] = nextSlots[toIndex]
        nextSlots[toIndex] = tmp
        return { ...prev, slots: nextSlots }
      })
      setSelectedSlot(toIndex)
      showToast(copy.toastSwapped)
    },
    [copy.toastSwapped, showToast]
  )

  const handleInspectSlot = useCallback((slotIndex: number) => {
    setSelectedSlot(slotIndex)
    setViewMode('inspect')
    engineRef.current?.setViewMode('inspect', slotIndex)
  }, [])

  const swapRef = useRef(handleSwapSlots)
  swapRef.current = handleSwapSlots
  const inspectRef = useRef(handleInspectSlot)
  inspectRef.current = handleInspectSlot

  // Initialize Three.js WebGL Engine once
  useEffect(() => {
    const el = stageMountRef.current
    if (!el) return

    const engine = new ItaShelfEngine(el, {
      onSelectSlot: (slotIdx) => {
        setSelectedSlot(slotIdx)
      },
      onInspectSlot: (slotIdx) => {
        inspectRef.current(slotIdx)
      },
      onSwapSlots: (fromIdx, toIdx) => {
        swapRef.current(fromIdx, toIdx)
      },
    })
    engineRef.current = engine

    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  // Sync shelf slots, mood, material filter, selected slot, and autoSpin into engine
  useEffect(() => {
    engineRef.current?.syncSlots(state.slots)
  }, [state.slots])

  useEffect(() => {
    engineRef.current?.setMood(state.ledMood)
  }, [state.ledMood])

  useEffect(() => {
    engineRef.current?.setMaterialFilter(state.materialFilter)
  }, [state.materialFilter])

  useEffect(() => {
    engineRef.current?.setSelectedSlot(selectedSlot)
  }, [selectedSlot])

  useEffect(() => {
    engineRef.current?.setInspectAutoRotate(autoSpin)
  }, [autoSpin])

  // Keyboard Escape returns from Inspect Mode to Cabinet Mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (exportModalOpen) {
          setExportModalOpen(false)
        } else if (viewMode === 'inspect') {
          setViewMode('cabinet')
          engineRef.current?.setViewMode('cabinet')
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [viewMode, exportModalOpen])

  // Global external image drag-and-drop listeners (ignores internal HTML5 slot drag!)
  useEffect(() => {
    const hasFiles = (e: DragEvent) =>
      Boolean(e.dataTransfer?.types && Array.from(e.dataTransfer.types).includes('Files'))

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      dragDepthRef.current += 1
      setFileDropOverlay(true)
    }

    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
    }

    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
      if (dragDepthRef.current === 0) {
        setFileDropOverlay(false)
      }
    }

    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return
      dragDepthRef.current = 0
      setFileDropOverlay(false)
    }

    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [])

  // Handle uploading 1 or more images into goods slots
  const ingestImageFiles = useCallback(
    async (files: FileList, preferredType: GoodsType, startSlot?: number) => {
      const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'))
      if (imageFiles.length === 0) return

      const processed = await Promise.all(
        imageFiles.slice(0, 6).map((f) => processUploadedImageFile(f))
      )

      let lastAssignedSlot = startSlot ?? selectedSlot

      setState((prev) => {
        const nextSlots = [...prev.slots]

        processed.forEach((img, idx) => {
          let targetIdx: number
          if (idx === 0 && typeof startSlot === 'number') {
            targetIdx = startSlot
          } else {
            const emptyIdx = nextSlots.findIndex((s) => s === null)
            targetIdx = emptyIdx !== -1 ? emptyIdx : (selectedSlot + idx) % nextSlots.length
          }

          const existing = nextSlots[targetIdx]
          const serial = `IS-0${Math.floor(targetIdx / 4) + 1}0${(targetIdx % 4) + 1}`

          nextSlots[targetIdx] = {
            id: `upload-${Date.now()}-${idx}`,
            title: img.fileName,
            type: idx === 0 && existing && startSlot !== undefined ? existing.type : preferredType,
            art: {
              kind: 'upload',
              dataUrl: img.dataUrl,
              aspectRatio: img.aspectRatio,
              fileName: img.fileName,
            },
            accentColor: img.accentColor,
            holoIntensity: existing?.holoIntensity ?? 1.15,
            quicksandPalette: existing?.quicksandPalette ?? 'starlight-gold',
            shikishiVariant: existing?.shikishiVariant ?? 'shikishi',
            standeeStyle: existing?.standeeStyle ?? 'arch',
            serialCode: serial,
          }
          lastAssignedSlot = targetIdx
        })

        return { ...prev, slots: nextSlots }
      })

      setSelectedSlot(lastAssignedSlot)
      engineRef.current?.triggerShakeAll(1.0)
      showToast(copy.toastUploaded)
    },
    [copy.toastUploaded, selectedSlot, showToast]
  )

  const handleDropFilesWithType = useCallback(
    (files: FileList, type: GoodsType) => {
      dragDepthRef.current = 0
      setFileDropOverlay(false)
      // If selected slot is empty, place there; otherwise pick first empty slot or replace selected
      const emptyIdx = state.slots.findIndex((s) => s === null)
      const target = state.slots[selectedSlot] === null ? selectedSlot : emptyIdx !== -1 ? emptyIdx : selectedSlot
      void ingestImageFiles(files, type, target)
    },
    [ingestImageFiles, selectedSlot, state.slots]
  )

  const handleTriggerUploadForSlot = useCallback((slotIndex: number, defaultType: GoodsType = 'badge') => {
    pendingUploadTargetRef.current = { slotIndex, defaultType }
    uploadInputRef.current?.click()
  }, [])

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files
      if (files && files.length > 0) {
        const { slotIndex, defaultType } = pendingUploadTargetRef.current
        void ingestImageFiles(files, defaultType, slotIndex)
      }
      e.target.value = ''
    },
    [ingestImageFiles]
  )

  const handleUpdateSlotItem = useCallback((slotIndex: number, patch: Partial<ShelfItem>) => {
    setState((prev) => {
      const existing = prev.slots[slotIndex]
      if (!existing) return prev
      const nextSlots = [...prev.slots]
      nextSlots[slotIndex] = { ...existing, ...patch }
      return { ...prev, slots: nextSlots }
    })
  }, [])

  const handleRemoveSlotItem = useCallback(
    (slotIndex: number) => {
      setState((prev) => {
        const nextSlots = [...prev.slots]
        nextSlots[slotIndex] = null
        return { ...prev, slots: nextSlots }
      })
      if (viewMode === 'inspect' && selectedSlot === slotIndex) {
        setViewMode('cabinet')
        engineRef.current?.setViewMode('cabinet')
      }
    },
    [selectedSlot, viewMode]
  )

  const handleApplyPresetToSlot = useCallback(
    (slotIndex: number, presetId: ProceduralArtId, forceType?: GoodsType) => {
      const meta = PROCEDURAL_ART_MAP[presetId]
      setState((prev) => {
        const existing = prev.slots[slotIndex]
        const nextSlots = [...prev.slots]
        const serial = `IS-0${Math.floor(slotIndex / 4) + 1}0${(slotIndex % 4) + 1}`
        nextSlots[slotIndex] = {
          id: existing?.id ?? `preset-${Date.now()}`,
          title: locale === 'zh' ? meta.nameZh : meta.nameEn,
          type: forceType ?? existing?.type ?? meta.recommendedType,
          art: { kind: 'preset', presetId },
          accentColor: meta.accentColor,
          holoIntensity: existing?.holoIntensity ?? 1.1,
          quicksandPalette: existing?.quicksandPalette ?? 'starlight-gold',
          shikishiVariant: existing?.shikishiVariant ?? 'shikishi',
          standeeStyle: existing?.standeeStyle ?? 'arch',
          serialCode: existing?.serialCode ?? serial,
        }
        return { ...prev, slots: nextSlots }
      })
      engineRef.current?.triggerShakeAll(0.75)
    },
    [locale]
  )

  const handleChangeViewMode = useCallback(
    (nextMode: ViewMode) => {
      if (nextMode === 'inspect') {
        const target = state.slots[selectedSlot]
          ? selectedSlot
          : state.slots.findIndex((s) => s !== null)
        if (target < 0) return
        setSelectedSlot(target)
        setViewMode('inspect')
        engineRef.current?.setViewMode('inspect', target)
      } else {
        setViewMode('cabinet')
        engineRef.current?.setViewMode('cabinet')
      }
    },
    [selectedSlot, state.slots]
  )

  const handleExportJson = useCallback(() => {
    exportRecipeJsonFile(state)
    showToast(copy.toastExportedJson)
  }, [copy.toastExportedJson, showToast, state])

  const handleImportJsonChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      e.target.value = ''
      if (!file) return
      try {
        const text = await file.text()
        const validated = validateShelfRecipe(JSON.parse(text))
        if (!validated) {
          showToast(copy.toastImportFailed)
          return
        }
        setState(validated)
        setViewMode('cabinet')
        engineRef.current?.setViewMode('cabinet')
        engineRef.current?.triggerShakeAll(1.1)
        showToast(copy.toastImportedJson)
      } catch {
        showToast(copy.toastImportFailed)
      }
    },
    [copy.toastImportFailed, copy.toastImportedJson, showToast]
  )

  const handleRenderPosterPng = useCallback(
    (includePlaque: boolean) => {
      const engine = engineRef.current
      if (!engine) return null
      const mood = LED_MOOD_MAP[state.ledMood]
      const filter = MATERIAL_FILTER_MAP[state.materialFilter]
      const count = state.slots.filter(Boolean).length
      const url = engine.renderPosterPng({
        includePlaque,
        cabinetTitle: state.cabinetTitle,
        moodLabel: locale === 'zh' ? mood.nameZh : mood.nameEn,
        filterLabel: locale === 'zh' ? filter.nameZh : filter.nameEn,
        itemCount: count,
      })
      return url
    },
    [locale, state.cabinetTitle, state.ledMood, state.materialFilter, state.slots]
  )

  const handleStartVideoRecord = useCallback(
    async (
      format: ExportVideoFormat,
      includePlaque: boolean,
      onProgress: (ratio: number) => void
    ) => {
      const engine = engineRef.current
      if (!engine) throw new Error('WebGL engine not ready')
      const mood = LED_MOOD_MAP[state.ledMood]
      const blob = await engine.startShowcaseRecording({
        format,
        includePlaque,
        cabinetTitle: state.cabinetTitle,
        moodLabel: locale === 'zh' ? mood.nameZh : mood.nameEn,
        onProgress,
      })
      showToast(copy.toastVideoDone)
      return blob
    },
    [copy.toastVideoDone, locale, showToast, state.cabinetTitle, state.ledMood]
  )

  const activeMood = LED_MOOD_MAP[state.ledMood]
  const selectedItem = state.slots[selectedSlot] ?? null
  const hasAnyItem = state.slots.some(Boolean)

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#090b10]">
      {/* Hidden File Inputs */}
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        className="hidden"
        onChange={handleFileInputChange}
      />
      <input
        ref={jsonInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleImportJsonChange}
      />

      {/* Minimalist Top Studio Header */}
      <TopBar
        locale={locale}
        copy={copy}
        viewMode={viewMode}
        canInspect={hasAnyItem}
        ledAccentHex={activeMood.ledColor}
        onToggleLocale={() => setLocale((l) => (l === 'zh' ? 'en' : 'zh'))}
        onChangeViewMode={handleChangeViewMode}
        onOpenExport={() => setExportModalOpen(true)}
        onExportJson={handleExportJson}
        onTriggerImportJson={() => jsonInputRef.current?.click()}
        onToggleMobileDock={() => setMobileDockOpen((v) => !v)}
      />

      {/* Main Split Workspace: Full-Bleed 3D WebGL Stage + Tactile Studio Control Dock */}
      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Interactive 3D WebGL Canvas Viewport */}
        <section className="relative min-w-0 flex-1 overflow-hidden">
          <div ref={stageMountRef} className="h-full w-full" />

          {/* Top-Left Subtle Guidance & Active Item Pill */}
          <div className="pointer-events-none absolute left-3.5 top-3.5 z-20 flex max-w-[calc(100%-28px)] flex-wrap items-center gap-2">
            {viewMode === 'inspect' && (
              <button
                type="button"
                onClick={() => handleChangeViewMode('cabinet')}
                className="pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/18 bg-[#0c101b]/88 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition hover:border-white/40"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{copy.backToCabinet}</span>
              </button>
            )}

            <div className="rounded-full border border-white/10 bg-[#0b0e17]/75 px-3 py-1 text-[11px] text-[#bbb7ae] backdrop-blur-md">
              {viewMode === 'inspect' && selectedItem
                ? `${selectedItem.title} · ${
                    locale === 'zh'
                      ? GOODS_TYPE_META[selectedItem.type].nameZh
                      : GOODS_TYPE_META[selectedItem.type].nameEn
                  }`
                : copy.stageTipCabinet}
            </div>
          </div>

          {/* Bottom Floating Physical Action Bar */}
          <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/14 bg-[#0c0f18]/88 px-2.5 py-1.5 shadow-[0_14px_42px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:gap-2">
            <button
              type="button"
              onClick={() => {
                engineRef.current?.triggerShakeAll(1.3)
                showToast(copy.toastShake)
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[#fff7e8] transition hover:brightness-115"
              style={{
                borderColor: `${activeMood.ledColor}66`,
                background: `linear-gradient(135deg, ${activeMood.ledColor}2e, ${activeMood.secondaryColor}24)`,
              }}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: activeMood.ledColor }} />
              <span>{copy.shakeAll}</span>
            </button>

            {viewMode === 'inspect' && (
              <button
                type="button"
                onClick={() => setAutoSpin((s) => !s)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs whitespace-nowrap transition ${
                  autoSpin
                    ? 'border-white/40 bg-white/14 text-white'
                    : 'border-white/12 bg-white/[0.04] text-[#c7c3ba] hover:text-white'
                }`}
              >
                {autoSpin ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{autoSpin ? 'Spin On' : 'Auto-Spin'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={async () => {
                const ok = await gyro.toggleGyro()
                if (!ok) showToast(copy.toastGyroUnsupported)
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs whitespace-nowrap transition ${
                gyro.enabled
                  ? 'border-emerald-400/55 bg-emerald-500/18 text-emerald-100'
                  : 'border-white/12 bg-white/[0.04] text-[#c7c3ba] hover:border-white/25 hover:text-white'
              }`}
              title="Mobile Gyroscope Tilt"
            >
              <Compass className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{gyro.enabled ? copy.gyroOn : copy.gyroEnable}</span>
            </button>

            <button
              type="button"
              onClick={() => engineRef.current?.resetCamera()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs whitespace-nowrap text-[#c7c3ba] transition hover:border-white/25 hover:text-white"
              title="Reset Camera"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Crisp Floating Toast Notification */}
          {toast && (
            <div className="pointer-events-none absolute bottom-16 left-1/2 z-30 -translate-x-1/2 rounded-full border border-white/18 bg-[#121624]/95 px-4 py-1.5 text-xs font-medium text-[#f8f3e9] shadow-xl backdrop-blur-md">
              <span className="inline-flex items-center gap-1.5">
                <Wand2 className="h-3.5 w-3.5" style={{ color: activeMood.ledColor }} />
                {toast}
              </span>
            </div>
          )}
        </section>

        {/* Right Collector Studio Panel (Desktop Permanent / Mobile Slide-Over) */}
        <ControlDock
          openMobile={mobileDockOpen}
          locale={locale}
          copy={copy}
          state={state}
          selectedSlot={selectedSlot}
          onCloseMobile={() => setMobileDockOpen(false)}
          onSelectSlot={(idx) => setSelectedSlot(idx)}
          onInspectSlot={handleInspectSlot}
          onSwapSlots={handleSwapSlots}
          onUpdateSlotItem={handleUpdateSlotItem}
          onRemoveSlotItem={handleRemoveSlotItem}
          onApplyPresetToSlot={handleApplyPresetToSlot}
          onTriggerUploadForSlot={handleTriggerUploadForSlot}
          onChangeLedMood={(ledMood: LedMoodId) => setState((prev) => ({ ...prev, ledMood }))}
          onChangeMaterialFilter={(materialFilter: MaterialFilterId) =>
            setState((prev) => ({ ...prev, materialFilter }))
          }
          onChangeCabinetTitle={(cabinetTitle: string) =>
            setState((prev) => ({ ...prev, cabinetTitle }))
          }
          onResetShowcase={() => {
            setState(createDefaultShelfState())
            setViewMode('cabinet')
            engineRef.current?.setViewMode('cabinet')
            engineRef.current?.triggerShakeAll(1.0)
            showToast(copy.toastReset)
          }}
          onExportJson={handleExportJson}
          onTriggerImportJson={() => jsonInputRef.current?.click()}
        />
      </main>

      {/* Full-Screen Drag-and-Drop "Goods-ify" Overlay */}
      <DropOverlay
        visible={fileDropOverlay}
        locale={locale}
        copy={copy}
        onDropFilesWithType={handleDropFilesWithType}
        onCancel={() => {
          dragDepthRef.current = 0
          setFileDropOverlay(false)
        }}
      />

      {/* Xiaohongshu / Bilibili 3:4 PNG & 10s 60fps Video Studio Modal */}
      <ExportStudioModal
        open={exportModalOpen}
        copy={copy}
        ledAccentHex={activeMood.ledColor}
        onClose={() => setExportModalOpen(false)}
        onRenderPosterPng={handleRenderPosterPng}
        onStartVideoRecord={handleStartVideoRecord}
        onCancelVideoRecord={() => engineRef.current?.cancelRecording()}
      />
    </div>
  )
}

export default App

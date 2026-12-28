import React from 'react'
import {
  Camera,
  Download,
  Eye,
  FolderUp,
  Globe,
  Layers,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import type { Locale, ViewMode } from '../types/shelf'
import type { CopyMap } from '../utils/i18n'

interface TopBarProps {
  locale: Locale
  copy: CopyMap
  viewMode: ViewMode
  canInspect: boolean
  ledAccentHex: string
  onToggleLocale: () => void
  onChangeViewMode: (mode: ViewMode) => void
  onOpenExport: () => void
  onExportJson: () => void
  onTriggerImportJson: () => void
  onToggleMobileDock: () => void
}

export const TopBar: React.FC<TopBarProps> = ({
  locale,
  copy,
  viewMode,
  canInspect,
  ledAccentHex,
  onToggleLocale,
  onChangeViewMode,
  onOpenExport,
  onExportJson,
  onTriggerImportJson,
  onToggleMobileDock,
}) => {
  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#0b0d14]/92 px-3.5 backdrop-blur-xl sm:px-5">
      {/* Left Brand Mark */}
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04]"
          style={{ boxShadow: `0 0 18px ${ledAccentHex}28` }}
        >
          <Sparkles className="h-4 w-4" style={{ color: ledAccentHex }} />
        </div>
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-2">
            <h1 className="truncate font-mono text-sm font-semibold tracking-[0.12em] text-[#f7f3eb]">
              ItaShelf-3D
            </h1>
            <span className="hidden rounded border border-white/12 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] tracking-[0.08em] text-[#b4b0a6] sm:inline">
              MIT · WebGL
            </span>
          </div>
          <p className="hidden truncate text-[11px] text-[#8f8c84] sm:block">{copy.brandSub}</p>
        </div>
      </div>

      {/* Center Segmented View Mode Switcher */}
      <div className="flex items-center rounded-full border border-white/10 bg-[#121621]/90 p-0.5">
        <button
          type="button"
          onClick={() => onChangeViewMode('cabinet')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
            viewMode === 'cabinet'
              ? 'bg-white/14 text-white shadow-sm'
              : 'text-[#9d9a92] hover:text-white'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>{copy.cabinetMode}</span>
        </button>
        <button
          type="button"
          disabled={!canInspect}
          onClick={() => onChangeViewMode('inspect')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
            viewMode === 'inspect'
              ? 'bg-white/14 text-white shadow-sm'
              : 'text-[#9d9a92] hover:text-white'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>{copy.inspectMode}</span>
        </button>
      </div>

      {/* Right Action Cluster */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onTriggerImportJson}
          title={copy.importJson}
          className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs text-[#ccc8be] transition hover:border-white/25 hover:text-white md:inline-flex"
        >
          <FolderUp className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">{copy.importJson}</span>
        </button>

        <button
          type="button"
          onClick={onExportJson}
          title={copy.exportJson}
          className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs text-[#ccc8be] transition hover:border-white/25 hover:text-white md:inline-flex"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">{copy.exportJson}</span>
        </button>

        <button
          type="button"
          onClick={onToggleLocale}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] text-[#ccc8be] transition hover:border-white/25 hover:text-white"
          title="Switch Language"
        >
          <Globe className="h-3.5 w-3.5" />
          <span>{locale === 'zh' ? 'EN' : '中'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#0b0d14] transition hover:brightness-110"
          style={{
            background: `linear-gradient(135deg, #f5e5c0, ${ledAccentHex})`,
          }}
        >
          <Camera className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{copy.exportStudio}</span>
        </button>

        <button
          type="button"
          onClick={onToggleMobileDock}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-[#dfd9ce] lg:hidden"
          aria-label="Toggle Studio Controls"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>
    </header>
  )
}

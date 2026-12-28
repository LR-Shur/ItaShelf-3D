import React, { useState } from 'react'
import { Disc3, Frame, Gem, Sparkles, Upload } from 'lucide-react'
import { GOODS_TYPE_META } from '../data/presets'
import type { GoodsType, Locale } from '../types/shelf'
import type { CopyMap } from '../utils/i18n'

interface DropOverlayProps {
  visible: boolean
  locale: Locale
  copy: CopyMap
  onDropFilesWithType: (files: FileList, type: GoodsType) => void
  onCancel: () => void
}

const GOODS_OPTIONS: Array<{
  type: GoodsType
  icon: React.FC<{ className?: string }>
  accent: string
}> = [
  { type: 'badge', icon: Disc3, accent: '#7be0ff' },
  { type: 'quicksand', icon: Sparkles, accent: '#f6d482' },
  { type: 'standee', icon: Gem, accent: '#76e8c4' },
  { type: 'shikishi', icon: Frame, accent: '#ff9ec6' },
]

export const DropOverlay: React.FC<DropOverlayProps> = ({
  visible,
  locale,
  copy,
  onDropFilesWithType,
  onCancel,
}) => {
  const [hoverType, setHoverType] = useState<GoodsType>('badge')

  if (!visible) return null

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'copy'
      }}
      onDrop={(e) => {
        e.preventDefault()
        if (e.dataTransfer.files?.length) {
          onDropFilesWithType(e.dataTransfer.files, hoverType)
        } else {
          onCancel()
        }
      }}
      onClick={onCancel}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080a10]/88 p-6 backdrop-blur-xl"
    >
      <div className="w-full max-w-3xl rounded-3xl border border-dashed border-white/25 bg-[#10141f]/92 p-7 text-center shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#f2d48f]/40 bg-[#f2d48f]/12 text-[#f2d48f]">
          <Upload className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-semibold tracking-wide text-[#f9f5ee]">
          {copy.dropModalTitle}
        </h2>
        <p className="mt-1.5 text-sm text-[#a6a29a]">{copy.dropModalSub}</p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {GOODS_OPTIONS.map((opt) => {
            const Icon = opt.icon
            const meta = GOODS_TYPE_META[opt.type]
            const active = hoverType === opt.type
            return (
              <div
                key={opt.type}
                onDragEnter={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  setHoverType(opt.type)
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  setHoverType(opt.type)
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  if (e.dataTransfer.files?.length) {
                    onDropFilesWithType(e.dataTransfer.files, opt.type)
                  }
                }}
                className={`flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 transition-all ${
                  active
                    ? 'scale-[1.03] border-white/50 bg-white/12 shadow-lg'
                    : 'border-white/12 bg-white/[0.03]'
                }`}
              >
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15"
                  style={{ backgroundColor: `${opt.accent}1f`, color: opt.accent }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-semibold text-white">
                  {locale === 'zh' ? meta.shortZh : meta.shortEn}
                </span>
                <span className="font-mono text-[10px] text-[#9b9890]">{meta.spec.split('·')[0]}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

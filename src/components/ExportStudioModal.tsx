import React, { useEffect, useState } from 'react'
import { Camera, Check, Download, Film, Loader2, Square, X } from 'lucide-react'
import type { ExportVideoFormat } from '../types/shelf'
import type { CopyMap } from '../utils/i18n'

interface ExportStudioModalProps {
  open: boolean
  copy: CopyMap
  ledAccentHex: string
  onClose: () => void
  onRenderPosterPng: (includePlaque: boolean) => string | null
  onStartVideoRecord: (
    format: ExportVideoFormat,
    includePlaque: boolean,
    onProgress: (ratio: number) => void
  ) => Promise<Blob>
  onCancelVideoRecord: () => void
}

export const ExportStudioModal: React.FC<ExportStudioModalProps> = ({
  open,
  copy,
  ledAccentHex,
  onClose,
  onRenderPosterPng,
  onStartVideoRecord,
  onCancelVideoRecord,
}) => {
  const [tab, setTab] = useState<'png' | 'video'>('png')
  const [includePlaque, setIncludePlaque] = useState(true)
  const [posterUrl, setPosterUrl] = useState<string | null>(null)

  const [videoFormat, setVideoFormat] = useState<ExportVideoFormat>('portrait-3x4')
  const [isRecording, setIsRecording] = useState(false)
  const [recordProgress, setRecordProgress] = useState(0)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Auto-generate crisp 1080×1440 PNG preview whenever modal opens or plaque toggle changes
  useEffect(() => {
    if (!open || tab !== 'png') return
    const timer = window.setTimeout(() => {
      const url = onRenderPosterPng(includePlaque)
      if (url) setPosterUrl(url)
    }, 60)
    return () => window.clearTimeout(timer)
  }, [open, tab, includePlaque, onRenderPosterPng])

  // Revoke previous video object URL cleanly
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl)
    }
  }, [videoUrl])

  if (!open) return null

  const handleDownloadPng = () => {
    const url = posterUrl ?? onRenderPosterPng(includePlaque)
    if (!url) return
    const link = document.createElement('a')
    link.href = url
    link.download = `itashelf-3d-1080x1440-${new Date().toISOString().slice(0, 10)}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleRecordVideo = async () => {
    setErrorMsg(null)
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl)
      setVideoUrl(null)
    }
    setIsRecording(true)
    setRecordProgress(0)
    try {
      const blob = await onStartVideoRecord(videoFormat, includePlaque, (r) => {
        setRecordProgress(r)
      })
      const nextUrl = URL.createObjectURL(blob)
      setVideoUrl(nextUrl)
      setRecordProgress(1)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : copy.toastVideoUnsupported)
    } finally {
      setIsRecording(false)
    }
  }

  const handleDownloadVideo = () => {
    if (!videoUrl) return
    const link = document.createElement('a')
    link.href = videoUrl
    link.download = `itashelf-3d-showcase-10s-60fps-${videoFormat}.webm`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleSafeClose = () => {
    if (isRecording) {
      onCancelVideoRecord()
      setIsRecording(false)
    }
    onClose()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080d]/82 p-3 backdrop-blur-lg sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isRecording) handleSafeClose()
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0e111a] shadow-[0_28px_90px_rgba(0,0,0,0.75)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#f7f3eb]">{copy.exportModalTitle}</h2>
            <p className="mt-0.5 text-xs text-[#9b9890]">{copy.exportModalSub}</p>
          </div>
          <button
            type="button"
            onClick={handleSafeClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#cbc6bc] hover:border-white/25 hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center gap-2 border-b border-white/10 bg-[#0b0e16] px-5 py-2.5">
          <button
            type="button"
            disabled={isRecording}
            onClick={() => setTab('png')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
              tab === 'png'
                ? 'bg-white/12 text-white'
                : 'text-[#9b9890] hover:text-white'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>{copy.pngTab}</span>
          </button>
          <button
            type="button"
            disabled={isRecording}
            onClick={() => setTab('video')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
              tab === 'video'
                ? 'bg-white/12 text-white'
                : 'text-[#9b9890] hover:text-white'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            <span>{copy.videoTab}</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="studio-scroll flex-1 overflow-y-auto p-5">
          {/* Shared Editorial Plaque Option */}
          <label className="mb-4 flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.025] px-3.5 py-2.5">
            <span className="text-xs text-[#dfd9ce]">{copy.includePlaque}</span>
            <input
              type="checkbox"
              checked={includePlaque}
              disabled={isRecording}
              onChange={(e) => setIncludePlaque(e.target.checked)}
              className="h-4 w-4 accent-[#ecd18d]"
            />
          </label>

          {tab === 'png' ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-[260px_1fr]">
              {/* Crisp 3:4 Preview */}
              <div className="mx-auto flex aspect-[3/4] w-full max-w-[260px] items-center justify-center overflow-hidden rounded-xl border border-white/12 bg-[#07090f]">
                {posterUrl ? (
                  <img
                    src={posterUrl}
                    alt="3:4 Showcase Poster Preview"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <Loader2 className="h-6 w-6 animate-spin text-[#b8b3a8]" />
                )}
              </div>

              <div className="flex flex-col justify-between gap-4">
                <div className="space-y-2.5 text-xs leading-relaxed text-[#b2aea6]">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-[#e9d094]">
                    1080 × 1440 PX · 3:4 EDITORIAL RATIO
                  </p>
                  <p>
                    Direct supersampled WebGL snapshot framed specifically for Xiaohongshu /
                    Instagram portrait feeds — captures live Fresnel holo shimmer, glass shelf edge
                    lighting, and floating quicksand particles cleanly.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = onRenderPosterPng(includePlaque)
                      if (next) setPosterUrl(next)
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs font-medium text-[#e8e3d9] hover:border-white/30"
                  >
                    <Camera className="h-4 w-4" />
                    <span>{copy.renderPng}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#0b0d14] transition hover:brightness-110"
                    style={{ background: `linear-gradient(135deg, #f5e5c0, ${ledAccentHex})` }}
                  >
                    <Download className="h-4 w-4" />
                    <span>{copy.downloadPng}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Format Selector */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(['portrait-3x4', 'landscape-16x9'] as const).map((fmt) => {
                  const active = videoFormat === fmt
                  return (
                    <button
                      key={fmt}
                      type="button"
                      disabled={isRecording}
                      onClick={() => setVideoFormat(fmt)}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs transition ${
                        active
                          ? 'border-white/35 bg-white/10 text-white'
                          : 'border-white/10 bg-white/[0.02] text-[#a7a39b] hover:border-white/20'
                      }`}
                    >
                      <span>{fmt === 'portrait-3x4' ? copy.videoFormat34 : copy.videoFormat169}</span>
                      {active && <Check className="h-3.5 w-3.5 text-[#f0d38c]" />}
                    </button>
                  )
                })}
              </div>

              {/* Recording Status Bar / Video Player */}
              {isRecording && (
                <div className="rounded-xl border border-white/15 bg-[#121725] p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-[#f9f4ea]">
                      <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
                      {copy.recordingProgress}
                    </span>
                    <span className="font-mono text-[#e8cf90]">
                      {(recordProgress * 10).toFixed(1)}s / 10.0s
                    </span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-100"
                      style={{
                        width: `${Math.round(recordProgress * 100)}%`,
                        background: `linear-gradient(90deg, #f5e5c0, ${ledAccentHex})`,
                      }}
                    />
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
                  {errorMsg}
                </div>
              )}

              {videoUrl && !isRecording && (
                <div className="overflow-hidden rounded-xl border border-white/12 bg-black">
                  <video
                    src={videoUrl}
                    controls
                    autoPlay
                    loop
                    playsInline
                    className="mx-auto max-h-[300px] w-auto"
                  />
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {isRecording ? (
                  <button
                    type="button"
                    onClick={() => {
                      onCancelVideoRecord()
                      setIsRecording(false)
                    }}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/18 px-4 py-2.5 text-xs font-medium text-rose-100 hover:bg-rose-500/28"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRecordVideo}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#0b0d14] transition hover:brightness-110"
                    style={{ background: `linear-gradient(135deg, #f5e5c0, ${ledAccentHex})` }}
                  >
                    <Film className="h-4 w-4" />
                    <span>{copy.startRecord}</span>
                  </button>
                )}

                {videoUrl && !isRecording && (
                  <button
                    type="button"
                    onClick={handleDownloadVideo}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/16"
                  >
                    <Download className="h-4 w-4" />
                    <span>{copy.downloadVideo}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

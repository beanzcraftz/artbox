import React, { useMemo, useState } from 'react'
import { Check, Copy, Download, Film, Share, X } from 'lucide-react'
import type {
  ArrowAnnotation,
  CellState,
  CollageSettings,
  ExportFormat,
  ExportScale,
  ImportedImage,
  ScrapbookItem,
  TextAnnotation,
} from '../types/artbox'
import {
  computeCanvasDimensions,
  getMaxExportEdgePx,
  isMobileOrIosDevice,
} from '../utils/layoutEngine'
import {
  recordSplitWipeVideo,
  renderCollageToBlob,
} from '../utils/exportRenderer'

interface ExportModalProps {
  open: boolean
  onClose: () => void
  settings: CollageSettings
  cells: CellState[]
  scrapbookItems: ScrapbookItem[]
  textAnnotations: TextAnnotation[]
  arrowAnnotations: ArrowAnnotation[]
  imagesById: Record<string, ImportedImage>
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  settings,
  cells,
  scrapbookItems,
  textAnnotations,
  arrowAnnotations,
  imagesById,
}) => {
  const [format, setFormat] = useState<ExportFormat>('png')
  const [scale, setScale] = useState<ExportScale>('2x')
  const [jpegQuality, setJpegQuality] = useState(0.92)
  const [isExporting, setIsExporting] = useState(false)
  const [videoProgress, setVideoProgress] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadedImages = useMemo(() => Object.values(imagesById), [imagesById])

  const outputDims = useMemo(
    () =>
      computeCanvasDimensions(settings.aspectRatio, scale, loadedImages, {
        settings,
        cells,
        imagesById,
      }),
    [settings, cells, imagesById, scale, loadedImages]
  )

  if (!open) return null

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
  }

  const isMobile = useMemo(() => isMobileOrIosDevice(), [])
  const maxEdgePx = useMemo(() => getMaxExportEdgePx(), [])

  const canWebShareFile = useMemo(() => {
    if (!isMobile || typeof navigator === 'undefined') return false
    return typeof navigator.share === 'function' && typeof navigator.canShare === 'function'
  }, [isMobile])

  const handleDownload = async () => {
    setError(null)
    setIsExporting(true)
    try {
      const { blob } = await renderCollageToBlob({
        settings,
        cells,
        scrapbookItems,
        textAnnotations,
        arrowAnnotations,
        imagesById,
        format,
        scale,
        jpegQuality,
      })
      const ext = format === 'jpeg' ? 'jpg' : 'png'
      const filename = `artbox-${settings.canvasMode === 'scrapbook' ? 'scrapbook' : settings.layout}-${outputDims.width}x${outputDims.height}.${ext}`

      if (canWebShareFile) {
        const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png'
        const file = new File([blob], filename, { type: mime })
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: 'Artbox Collage',
            })
            onClose()
            return
          } catch (shareErr) {
            if (shareErr instanceof Error && shareErr.name === 'AbortError') {
              return
            }
            // Fall through to standard download if share fails
          }
        }
      }

      triggerDownload(blob, filename)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed')
    } finally {
      setIsExporting(false)
    }
  }

  const handleCopyToClipboard = async () => {
    setError(null)
    setIsExporting(true)
    try {
      const { blob } = await renderCollageToBlob({
        settings,
        cells,
        scrapbookItems,
        textAnnotations,
        arrowAnnotations,
        imagesById,
        format: 'png',
        scale,
        jpegQuality: 1,
      })
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ])
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      setError(
        err instanceof Error
          ? `Clipboard copy failed: ${err.message}`
          : 'Clipboard copy failed'
      )
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportWipeVideo = async () => {
    setError(null)
    setIsExporting(true)
    setVideoProgress(0)
    try {
      const { blob, width, height } = await recordSplitWipeVideo({
        settings,
        cells,
        textAnnotations,
        arrowAnnotations,
        imagesById,
        onProgress: (p) => setVideoProgress(p),
      })
      triggerDownload(blob, `artbox-split-wipe-${width}x${height}.webm`)
      onClose()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Wipe video export is not supported in this browser'
      )
    } finally {
      setIsExporting(false)
      setVideoProgress(null)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Export Comparison Collage
            </h2>
            <p className="text-xs text-zinc-400">
              Output: {outputDims.width} × {outputDims.height} px (max {maxEdgePx}px)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          <div>
            <label className="mb-1.5 block font-medium text-zinc-300">
              Format
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['png', 'jpeg'] as ExportFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormat(fmt)}
                  className={`rounded-lg border py-2 font-semibold uppercase ${
                    format === fmt
                      ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {format === 'jpeg' && (
            <div>
              <div className="mb-1 flex justify-between text-zinc-300">
                <span>JPEG Quality</span>
                <span className="font-mono">
                  {Math.round(jpegQuality * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1}
                step={0.01}
                value={jpegQuality}
                onChange={(e) => setJpegQuality(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block font-medium text-zinc-300">
              Resolution Scale
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: '1x', label: '1x (1920px)' },
                  { id: '2x', label: '2x (3840px)' },
                  { id: 'max', label: 'Original Max' },
                ] as { id: ExportScale; label: string }[]
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setScale(s.id)}
                  className={`rounded-lg border px-2 py-2 text-[11px] font-medium ${
                    scale === s.id
                      ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={handleCopyToClipboard}
              disabled={isExporting}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 py-2.5 text-xs font-semibold text-zinc-100 hover:bg-zinc-700 disabled:opacity-50"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy to Clipboard
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={isExporting}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {canWebShareFile ? (
                <Share className="h-4 w-4" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {isExporting && videoProgress === null
                ? 'Rendering…'
                : canWebShareFile
                  ? `Save / Share ${format.toUpperCase()}`
                  : `Download ${format.toUpperCase()}`}
            </button>
          </div>

          {settings.canvasMode === 'grid' && settings.layout === 'split-overlay' && (
            <button
              type="button"
              onClick={handleExportWipeVideo}
              disabled={isExporting}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/15 py-2.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25 disabled:opacity-50"
            >
              <Film className="h-4 w-4" />
              {videoProgress !== null
                ? `Recording Wipe Video… ${Math.round(videoProgress * 100)}%`
                : 'Export Wipe Video (3s WebM)'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

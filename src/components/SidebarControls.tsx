import React, { useState } from 'react'
import {
  ArrowUpRight,
  Calendar,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Shuffle,
  Sliders,
  Trash2,
  Type,
} from 'lucide-react'
import type {
  ArrowAnnotation,
  AspectRatioPreset,
  BackgroundMode,
  CellState,
  CollageSettings,
  FitMode,
  ImportedImage,
  LabelPosition,
  LabelStyle,
  LayoutId,
  ScrapbookItem,
  TextAnnotation,
} from '../types/artbox'
import {
  clampCellTransform,
  LAYOUT_OPTIONS,
  type LayoutCategory,
} from '../utils/layoutEngine'
import type { SelectedAnnotation } from './CollageWorkspace'

export type LabelPresetId =
  | 'before-after'
  | 'past-middle-present'
  | 'exif-year'
  | 'exif-full'

interface SidebarControlsProps {
  settings: CollageSettings
  selectedCell: CellState
  selectedImage?: ImportedImage
  selectedScrapbookItem?: ScrapbookItem
  selectedAnnotationObj:
    | { kind: 'text'; item: TextAnnotation }
    | { kind: 'arrow'; item: ArrowAnnotation }
    | null
  selectedAnnotation: SelectedAnnotation
  onUpdateSettings: (patch: Partial<CollageSettings>) => void
  onShuffleLayout: () => void
  onBeginGesture: () => void
  onUpdateCellLive: (cellId: number, patch: Partial<CellState>) => void
  onUpdateCellCommit: (cellId: number, patch: Partial<CellState>) => void
  onUpdateScrapbookCommit: (id: string, patch: Partial<ScrapbookItem>) => void
  onRemoveScrapbookItem: (id: string) => void
  onAddTextAnnotation: () => void
  onAddArrowAnnotation: () => void
  onUpdateTextCommit: (id: string, patch: Partial<TextAnnotation>) => void
  onUpdateArrowCommit: (id: string, patch: Partial<ArrowAnnotation>) => void
  onDeleteAnnotation: (sel: SelectedAnnotation) => void
  onEndGesture: () => void
  onResetCell: (cellId: number) => void
  onResetTone: (cellId: number) => void
  onClearCell: (cellId: number) => void
  onApplyLabelPreset: (preset: LabelPresetId) => void
}

const ASPECT_OPTIONS: { id: AspectRatioPreset; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: '16:9', label: '16:9' },
  { id: '3:2', label: '3:2' },
  { id: '4:3', label: '4:3' },
  { id: '1:1', label: '1:1' },
  { id: '4:5', label: '4:5' },
  { id: '3:4', label: '3:4' },
  { id: '2:3', label: '2:3' },
  { id: '9:16', label: '9:16' },
  { id: '21:9', label: '21:9' },
  { id: '3:1', label: '3:1' },
]

const BG_OPTIONS: { id: BackgroundMode; label: string; swatchClass?: string }[] = [
  { id: 'black', label: 'Black', swatchClass: 'bg-zinc-950' },
  { id: 'white', label: 'White', swatchClass: 'bg-white' },
  { id: 'transparent', label: 'Alpha', swatchClass: 'bg-checkerboard' },
  { id: 'custom', label: 'Color' },
  { id: 'blurred', label: 'Blur' },
  { id: 'gradient', label: 'Gradient' },
]

const GRADIENT_PRESETS: { name: string; start: string; end: string; angle: number }[] = [
  { name: 'Midnight', start: '#1e1b4b', end: '#09090b', angle: 135 },
  { name: 'Slate', start: '#334155', end: '#0f172a', angle: 160 },
  { name: 'Sunset', start: '#7c2d12', end: '#3b0764', angle: 135 },
  { name: 'Forest', start: '#064e3b', end: '#09090b', angle: 145 },
  { name: 'Warm Sand', start: '#e7e5e4', end: '#a8a29e', angle: 135 },
]

const LABEL_POSITIONS: { id: LabelPosition; label: string }[] = [
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-center', label: 'Top Center' },
  { id: 'top-right', label: 'Top Right' },
  { id: 'bottom-left', label: 'Bottom Left' },
  { id: 'bottom-center', label: 'Bottom Center' },
  { id: 'bottom-right', label: 'Bottom Right' },
]

const LABEL_STYLES: { id: LabelStyle; label: string }[] = [
  { id: 'pill', label: 'Pill' },
  { id: 'bar', label: 'Bar' },
  { id: 'minimal', label: 'Minimal' },
]

function LayoutIcon({ id }: { id: LayoutId }) {
  switch (id) {
    case '2up-horizontal':
      return (
        <div className="grid h-5 w-7 grid-cols-2 gap-0.5">
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
        </div>
      )
    case '2up-vertical':
      return (
        <div className="grid h-5 w-7 grid-rows-2 gap-0.5">
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
        </div>
      )
    case '3up-columns':
      return (
        <div className="grid h-5 w-7 grid-cols-3 gap-0.5">
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
        </div>
      )
    case '3up-rows':
      return (
        <div className="grid h-5 w-7 grid-rows-3 gap-0.5">
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
        </div>
      )
    case '3up-top-hero':
      return (
        <div className="grid h-5 w-7 grid-rows-2 gap-0.5">
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="grid grid-cols-2 gap-0.5">
            <div className="rounded-[2px] bg-current opacity-80" />
            <div className="rounded-[2px] bg-current opacity-80" />
          </div>
        </div>
      )
    case '3up-bottom-hero':
      return (
        <div className="grid h-5 w-7 grid-rows-2 gap-0.5">
          <div className="grid grid-cols-2 gap-0.5">
            <div className="rounded-[2px] bg-current opacity-80" />
            <div className="rounded-[2px] bg-current opacity-80" />
          </div>
          <div className="rounded-[2px] bg-current opacity-80" />
        </div>
      )
    case '3up-featured':
      return (
        <div className="grid h-5 w-7 grid-cols-2 gap-0.5">
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="grid grid-rows-2 gap-0.5">
            <div className="rounded-[2px] bg-current opacity-80" />
            <div className="rounded-[2px] bg-current opacity-80" />
          </div>
        </div>
      )
    case '3up-featured-right':
      return (
        <div className="grid h-5 w-7 grid-cols-2 gap-0.5">
          <div className="grid grid-rows-2 gap-0.5">
            <div className="rounded-[2px] bg-current opacity-80" />
            <div className="rounded-[2px] bg-current opacity-80" />
          </div>
          <div className="rounded-[2px] bg-current opacity-80" />
        </div>
      )
    case '4up-grid':
      return (
        <div className="grid h-5 w-7 grid-cols-2 grid-rows-2 gap-0.5">
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
        </div>
      )
    case '4up-rows':
      return (
        <div className="grid h-5 w-7 grid-rows-4 gap-[1.5px]">
          <div className="rounded-[1px] bg-current opacity-80" />
          <div className="rounded-[1px] bg-current opacity-80" />
          <div className="rounded-[1px] bg-current opacity-80" />
          <div className="rounded-[1px] bg-current opacity-80" />
        </div>
      )
    case '4up-top-hero':
      return (
        <div className="grid h-5 w-7 grid-rows-2 gap-0.5">
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="grid grid-cols-3 gap-0.5">
            <div className="rounded-[2px] bg-current opacity-80" />
            <div className="rounded-[2px] bg-current opacity-80" />
            <div className="rounded-[2px] bg-current opacity-80" />
          </div>
        </div>
      )
    case '5up-masonry':
      return (
        <div className="grid h-5 w-7 grid-cols-2 gap-0.5">
          <div className="grid grid-rows-2 gap-0.5">
            <div className="rounded-[1px] bg-current opacity-80" />
            <div className="rounded-[1px] bg-current opacity-80" />
          </div>
          <div className="grid grid-rows-3 gap-0.5">
            <div className="rounded-[1px] bg-current opacity-80" />
            <div className="rounded-[1px] bg-current opacity-80" />
            <div className="rounded-[1px] bg-current opacity-80" />
          </div>
        </div>
      )
    case '6up-grid':
      return (
        <div className="grid h-5 w-7 grid-cols-3 grid-rows-2 gap-0.5">
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
          <div className="rounded-[2px] bg-current opacity-80" />
        </div>
      )
    case '6up-asym':
      return (
        <div className="grid h-5 w-7 grid-rows-2 gap-0.5">
          <div className="grid grid-cols-3 gap-0.5">
            <div className="col-span-2 rounded-[1px] bg-current opacity-80" />
            <div className="grid grid-rows-2 gap-0.5">
              <div className="rounded-[1px] bg-current opacity-80" />
              <div className="rounded-[1px] bg-current opacity-80" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-0.5">
            <div className="rounded-[1px] bg-current opacity-80" />
            <div className="rounded-[1px] bg-current opacity-80" />
            <div className="rounded-[1px] bg-current opacity-80" />
          </div>
        </div>
      )
    case '8up-grid':
      return (
        <div className="grid h-5 w-7 grid-cols-4 grid-rows-2 gap-0.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-[1px] bg-current opacity-80" />
          ))}
        </div>
      )
    case '9up-grid':
      return (
        <div className="grid h-5 w-7 grid-cols-3 grid-rows-3 gap-[1.5px]">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="rounded-[1px] bg-current opacity-80" />
          ))}
        </div>
      )
    case 'split-overlay':
      return (
        <div className="relative h-5 w-7 overflow-hidden rounded-[2px] border border-current/60">
          <div className="absolute inset-y-0 left-0 w-1/2 bg-current opacity-40" />
          <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-current" />
        </div>
      )
  }
}

export const SidebarControls: React.FC<SidebarControlsProps> = ({
  settings,
  selectedCell,
  selectedImage,
  selectedScrapbookItem,
  selectedAnnotationObj,
  selectedAnnotation,
  onUpdateSettings,
  onShuffleLayout,
  onBeginGesture,
  onUpdateCellLive,
  onUpdateCellCommit,
  onUpdateScrapbookCommit,
  onRemoveScrapbookItem,
  onAddTextAnnotation,
  onAddArrowAnnotation,
  onUpdateTextCommit,
  onUpdateArrowCommit,
  onDeleteAnnotation,
  onEndGesture,
  onResetCell,
  onResetTone,
  onClearCell,
  onApplyLabelPreset,
}) => {
  const [layoutFilter, setLayoutFilter] = useState<'all' | LayoutCategory>('all')
  const [toneOpen, setToneOpen] = useState<boolean>(false)
  const [mobileTab, setMobileTab] = useState<
    'layout' | 'cell' | 'style' | 'labels' | 'more' | null
  >(null)

  const sectionClass = (tab: 'layout' | 'cell' | 'style' | 'labels' | 'more') =>
    mobileTab === tab ? 'block' : 'hidden md:block'

  const visibleLayouts =
    layoutFilter === 'all'
      ? LAYOUT_OPTIONS
      : LAYOUT_OPTIONS.filter((opt) => opt.category === layoutFilter)

  const handleClampedCellSlider = (patch: { zoom?: number; rotateDeg?: number; fitMode?: FitMode }) => {
    if (!selectedImage) return
    const nextZoom = patch.zoom ?? selectedCell.zoom
    const nextRotate = patch.rotateDeg ?? selectedCell.rotateDeg
    const nextFit = patch.fitMode ?? selectedCell.fitMode
    const clamped = clampCellTransform({
      panX: selectedCell.panX,
      panY: selectedCell.panY,
      zoom: nextZoom,
      rotateDeg: nextRotate,
      fitMode: nextFit,
      imgWidth: selectedImage.width,
      imgHeight: selectedImage.height,
      cellWidth: 400,
      cellHeight: 300,
    })
    onUpdateCellLive(selectedCell.id, {
      fitMode: nextFit,
      rotateDeg: nextRotate,
      zoom: clamped.zoom,
      panX: clamped.panX,
      panY: clamped.panY,
    })
  }

  return (
    <aside className="flex flex-col border-t md:border-t-0 md:border-l border-zinc-800/90 bg-zinc-900/95 text-xs md:w-80 md:shrink-0 md:overflow-y-auto">
      <div
        className={`${
          mobileTab ? 'max-h-[42vh] overflow-y-auto p-3.5' : 'hidden md:block'
        } md:max-h-none md:overflow-visible md:p-4 space-y-6`}
      >
        {/* GRID MODE: Layout Selector */}
        {settings.canvasMode === 'grid' && (
          <section className={`space-y-2.5 ${sectionClass('layout')}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Layout
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onShuffleLayout}
                  title="Shuffle through layouts matching your imported photos"
                  className="flex items-center gap-1 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 hover:bg-zinc-700"
                >
                  <Shuffle className="h-2.5 w-2.5 text-indigo-400" />
                  Shuffle
                </button>
                <div className="flex items-center gap-0.5 rounded-md bg-zinc-950/80 p-0.5 ring-1 ring-zinc-800">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: '2-up', label: '2' },
                      { id: '3-up', label: '3' },
                      { id: '4+', label: '4+' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLayoutFilter(tab.id)}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                        layoutFilter === tab.id
                          ? 'bg-zinc-800 text-zinc-100'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid max-h-52 grid-cols-3 gap-1.5 overflow-y-auto pr-0.5">
              {visibleLayouts.map((opt) => {
                const active = settings.layout === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ layout: opt.id, gridSplits: {} })
                    }
                    title={opt.description}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-indigo-500/80 bg-indigo-500/15 text-indigo-300'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    <LayoutIcon id={opt.id} />
                    <span className="truncate">{opt.shortName}</span>
                  </button>
                )
              })}
            </div>

            {settings.layout === 'split-overlay' && (
              <div className="pt-1">
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>Split Divider</span>
                  <span className="font-mono text-zinc-300">
                    {Math.round(settings.splitPosition * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.01}
                  value={settings.splitPosition}
                  onPointerDown={onBeginGesture}
                  onChange={(e) =>
                    onUpdateSettings({ splitPosition: Number(e.target.value) })
                  }
                  onPointerUp={onEndGesture}
                  className="w-full accent-indigo-500"
                />
              </div>
            )}
          </section>
        )}

        {/* SCRAPBOOK MODE: Selected Card */}
        {settings.canvasMode === 'scrapbook' && (
          <section className={`space-y-3 ${sectionClass('layout')}`}>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Scrapbook Card
            </h2>
            {selectedScrapbookItem ? (
              <div className="space-y-2.5 rounded-lg border border-zinc-800 bg-zinc-950/50 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-zinc-300">Polaroid Frame</span>
                  <input
                    type="checkbox"
                    checked={selectedScrapbookItem.polaroid}
                    onChange={(e) =>
                      onUpdateScrapbookCommit(selectedScrapbookItem.id, {
                        polaroid: e.target.checked,
                      })
                    }
                    className="rounded accent-indigo-500"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-zinc-300">Drop Shadow</span>
                  <input
                    type="checkbox"
                    checked={selectedScrapbookItem.shadow}
                    onChange={(e) =>
                      onUpdateScrapbookCommit(selectedScrapbookItem.id, {
                        shadow: e.target.checked,
                      })
                    }
                    className="rounded accent-indigo-500"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateScrapbookCommit(selectedScrapbookItem.id, {
                        rotateDeg: 0,
                      })
                    }
                    className="flex-1 rounded-md border border-zinc-700 bg-zinc-800 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700"
                  >
                    Straighten (0°)
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveScrapbookItem(selectedScrapbookItem.id)}
                    className="rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-medium text-red-300 hover:bg-red-500/20"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <p className="rounded-md border border-dashed border-zinc-800 bg-zinc-950/40 p-3 text-center text-[11px] text-zinc-500">
                Click a photo in the tray to add it, or click any card on the canvas to style, resize, and rotate it.
              </p>
            )}
          </section>
        )}

        {/* GRID MODE: Selected Cell Alignment */}
        {settings.canvasMode === 'grid' && (
          <section className={`space-y-3 md:border-t md:border-zinc-800/80 md:pt-4 ${sectionClass('cell')}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {settings.layout === 'split-overlay'
                  ? selectedCell.id === 0
                    ? 'Before Frame (Left)'
                    : 'After Frame (Right)'
                  : `Cell ${selectedCell.id + 1} Alignment`}
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onResetCell(selectedCell.id)}
                  disabled={!selectedImage}
                  title="Reset pan, zoom, and rotation"
                  className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-zinc-300 hover:bg-zinc-800 disabled:opacity-35"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Cell
                </button>
                <button
                  type="button"
                  onClick={() => onClearCell(selectedCell.id)}
                  disabled={!selectedImage}
                  title="Clear cell (Delete)"
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-red-400 disabled:opacity-35"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {selectedImage ? (
              <div className="space-y-3">
                <div className="rounded-md bg-zinc-950/70 px-2.5 py-1.5 text-[11px] text-zinc-400">
                  <div className="truncate font-medium text-zinc-200">
                    {selectedImage.name}
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[10px] text-zinc-500">
                    <span>
                      {selectedImage.width} × {selectedImage.height}
                    </span>
                    {selectedImage.capturedAt && (
                      <span>{selectedImage.capturedAt}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-zinc-400">Framing</span>
                  <div className="flex rounded-md bg-zinc-950 p-0.5 ring-1 ring-zinc-800">
                    {(['cover', 'fit'] as FitMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          onBeginGesture()
                          handleClampedCellSlider({ fitMode: mode })
                          onEndGesture()
                        }}
                        className={`rounded px-2.5 py-0.5 text-[10px] font-medium capitalize ${
                          selectedCell.fitMode === mode
                            ? 'bg-indigo-600 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                    <span>Zoom</span>
                    <span className="font-mono text-zinc-300">
                      {selectedCell.zoom.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={0.02}
                    value={selectedCell.zoom}
                    onPointerDown={onBeginGesture}
                    onChange={(e) =>
                      handleClampedCellSlider({ zoom: Number(e.target.value) })
                    }
                    onPointerUp={onEndGesture}
                    className="w-full accent-indigo-500"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                    <span>Fine Rotate</span>
                    <span className="font-mono text-zinc-300">
                      {selectedCell.rotateDeg > 0 ? '+' : ''}
                      {selectedCell.rotateDeg.toFixed(1)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-15}
                    max={15}
                    step={0.1}
                    value={selectedCell.rotateDeg}
                    onPointerDown={onBeginGesture}
                    onChange={(e) =>
                      handleClampedCellSlider({
                        rotateDeg: Number(e.target.value),
                      })
                    }
                    onPointerUp={onEndGesture}
                    className="w-full accent-indigo-500"
                  />
                </div>

                <div className="rounded-lg border border-zinc-800/90 bg-zinc-950/45 p-2.5">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setToneOpen((v) => !v)}
                      className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-300 hover:text-white"
                    >
                      {toneOpen ? (
                        <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
                      )}
                      <Sliders className="h-3 w-3 text-indigo-400" />
                      <span>Tone</span>
                    </button>
                    {toneOpen && (
                      <button
                        type="button"
                        onClick={() => onResetTone(selectedCell.id)}
                        className="text-[10px] text-zinc-400 hover:text-zinc-200"
                      >
                        Reset Tone
                      </button>
                    )}
                  </div>

                  {toneOpen && (
                    <div className="mt-2.5 space-y-2.5">
                      <div>
                        <div className="mb-0.5 flex justify-between text-[10px] text-zinc-400">
                          <span>Brightness</span>
                          <span className="font-mono text-zinc-300">
                            {selectedCell.brightness}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={50}
                          max={150}
                          step={1}
                          value={selectedCell.brightness}
                          onPointerDown={onBeginGesture}
                          onChange={(e) =>
                            onUpdateCellLive(selectedCell.id, {
                              brightness: Number(e.target.value),
                            })
                          }
                          onPointerUp={onEndGesture}
                          className="w-full accent-indigo-500"
                        />
                      </div>

                      <div>
                        <div className="mb-0.5 flex justify-between text-[10px] text-zinc-400">
                          <span>Contrast</span>
                          <span className="font-mono text-zinc-300">
                            {selectedCell.contrast}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={50}
                          max={150}
                          step={1}
                          value={selectedCell.contrast}
                          onPointerDown={onBeginGesture}
                          onChange={(e) =>
                            onUpdateCellLive(selectedCell.id, {
                              contrast: Number(e.target.value),
                            })
                          }
                          onPointerUp={onEndGesture}
                          className="w-full accent-indigo-500"
                        />
                      </div>

                      <div>
                        <div className="mb-0.5 flex justify-between text-[10px] text-zinc-400">
                          <span>Saturation</span>
                          <span className="font-mono text-zinc-300">
                            {selectedCell.saturation}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={50}
                          max={150}
                          step={1}
                          value={selectedCell.saturation}
                          onPointerDown={onBeginGesture}
                          onChange={(e) =>
                            onUpdateCellLive(selectedCell.id, {
                              saturation: Number(e.target.value),
                            })
                          }
                          onPointerUp={onEndGesture}
                          className="w-full accent-indigo-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="rounded-md border border-dashed border-zinc-800 bg-zinc-950/40 p-3 text-center text-[11px] text-zinc-500">
                Click or drop a photo into this cell to pan, zoom, rotate, and adjust tone.
              </p>
            )}
          </section>
        )}

        {/* Canvas & Spacing */}
        <section className={`space-y-3 md:border-t md:border-zinc-800/80 md:pt-4 ${sectionClass('style')}`}>
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Canvas &amp; Spacing
          </h2>

          <div className="grid grid-cols-4 gap-1">
            {ASPECT_OPTIONS.map((ar) => {
              const active = settings.aspectRatio === ar.id
              return (
                <button
                  key={ar.id}
                  type="button"
                  onClick={() => onUpdateSettings({ aspectRatio: ar.id })}
                  className={`rounded-md border py-1.5 text-[11px] font-medium ${
                    active
                      ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                      : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-zinc-200'
                  } ${ar.id === 'auto' ? 'col-span-2' : ''}`}
                >
                  {ar.id === 'auto' ? 'Auto Fit' : ar.label}
                </button>
              )
            })}
          </div>

          <div>
            <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
              <span>Outer Margin</span>
              <span className="font-mono text-zinc-300">{settings.margin}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={120}
              step={2}
              value={settings.margin}
              onPointerDown={onBeginGesture}
              onChange={(e) =>
                onUpdateSettings({ margin: Number(e.target.value) })
              }
              onPointerUp={onEndGesture}
              className="w-full accent-indigo-500"
            />
          </div>

          {settings.canvasMode === 'grid' && (
            <>
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>Inner Gutter</span>
                  <span className="font-mono text-zinc-300">
                    {settings.seamlessBlend ? '0px (Blended)' : `${settings.gutter}px`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={2}
                  disabled={settings.seamlessBlend}
                  value={settings.seamlessBlend ? 0 : settings.gutter}
                  onPointerDown={onBeginGesture}
                  onChange={(e) =>
                    onUpdateSettings({ gutter: Number(e.target.value) })
                  }
                  onPointerUp={onEndGesture}
                  className="w-full accent-indigo-500 disabled:opacity-40"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>Corner Radius</span>
                  <span className="font-mono text-zinc-300">
                    {settings.seamlessBlend ? '0px' : `${settings.cornerRadius}px`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={64}
                  step={2}
                  disabled={settings.seamlessBlend}
                  value={settings.seamlessBlend ? 0 : settings.cornerRadius}
                  onPointerDown={onBeginGesture}
                  onChange={(e) =>
                    onUpdateSettings({ cornerRadius: Number(e.target.value) })
                  }
                  onPointerUp={onEndGesture}
                  className="w-full accent-indigo-500 disabled:opacity-40"
                />
              </div>

              {/* Seamless Blend Mode */}
              <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/50 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-zinc-300">
                    Seamless Blend
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.seamlessBlend}
                    onChange={(e) =>
                      onUpdateSettings({ seamlessBlend: e.target.checked })
                    }
                    className="rounded accent-indigo-500"
                  />
                </div>
                {settings.seamlessBlend && (
                  <div className="mt-2">
                    <div className="mb-1 flex justify-between text-[10px] text-zinc-400">
                      <span>Feather Width</span>
                      <span className="font-mono text-zinc-300">
                        {settings.seamlessFeather}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      step={2}
                      value={settings.seamlessFeather}
                      onPointerDown={onBeginGesture}
                      onChange={(e) =>
                        onUpdateSettings({
                          seamlessFeather: Number(e.target.value),
                        })
                      }
                      onPointerUp={onEndGesture}
                      className="w-full accent-indigo-500"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {/* Upgraded Background Picker */}
          <div className="space-y-2 pt-1">
            <span className="block text-[11px] text-zinc-400">Background</span>
            <div className="grid grid-cols-3 gap-1.5">
              {BG_OPTIONS.map((bg) => {
                const active = settings.backgroundMode === bg.id
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => onUpdateSettings({ backgroundMode: bg.id })}
                    className={`flex items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-[10px] font-medium ${
                      active
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-200'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {bg.id === 'custom' ? (
                      <span
                        className="h-3 w-3 rounded-full border border-white/25"
                        style={{ backgroundColor: settings.customBackgroundColor }}
                      />
                    ) : bg.id === 'gradient' ? (
                      <span
                        className="h-3 w-3 rounded-full border border-white/25"
                        style={{
                          backgroundImage: `linear-gradient(${settings.bgGradientAngle}deg, ${settings.bgGradientStart}, ${settings.bgGradientEnd})`,
                        }}
                      />
                    ) : bg.id === 'blurred' ? (
                      <span className="h-3 w-3 rounded-full border border-white/25 bg-zinc-500/60 blur-[1px]" />
                    ) : (
                      <span
                        className={`h-3 w-3 rounded-full border border-white/25 ${bg.swatchClass}`}
                      />
                    )}
                    <span>{bg.label}</span>
                  </button>
                )
              })}
            </div>

            {settings.backgroundMode === 'custom' && (
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="color"
                  value={settings.customBackgroundColor}
                  onChange={(e) =>
                    onUpdateSettings({ customBackgroundColor: e.target.value })
                  }
                  className="h-7 w-10 cursor-pointer rounded border border-zinc-700 bg-transparent"
                />
                <input
                  type="text"
                  value={settings.customBackgroundColor}
                  onChange={(e) =>
                    onUpdateSettings({ customBackgroundColor: e.target.value })
                  }
                  className="h-7 flex-1 rounded-md border border-zinc-700 bg-zinc-950 px-2 font-mono text-xs text-zinc-200 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            )}

            {settings.backgroundMode === 'blurred' && (
              <div className="space-y-2 rounded-md border border-zinc-800 bg-zinc-950/60 p-2.5">
                <div>
                  <div className="mb-0.5 flex justify-between text-[10px] text-zinc-400">
                    <span>Blur Intensity</span>
                    <span className="font-mono text-zinc-300">
                      {settings.bgBlurAmount}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={48}
                    step={2}
                    value={settings.bgBlurAmount}
                    onPointerDown={onBeginGesture}
                    onChange={(e) =>
                      onUpdateSettings({ bgBlurAmount: Number(e.target.value) })
                    }
                    onPointerUp={onEndGesture}
                    className="w-full accent-indigo-500"
                  />
                </div>
                <div>
                  <div className="mb-0.5 flex justify-between text-[10px] text-zinc-400">
                    <span>Tint (Darken / Lighten)</span>
                    <span className="font-mono text-zinc-300">
                      {settings.bgBlurTint > 0 ? `+${settings.bgBlurTint}` : settings.bgBlurTint}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-60}
                    max={60}
                    step={5}
                    value={settings.bgBlurTint}
                    onPointerDown={onBeginGesture}
                    onChange={(e) =>
                      onUpdateSettings({ bgBlurTint: Number(e.target.value) })
                    }
                    onPointerUp={onEndGesture}
                    className="w-full accent-indigo-500"
                  />
                </div>
              </div>
            )}

            {settings.backgroundMode === 'gradient' && (
              <div className="space-y-2 rounded-md border border-zinc-800 bg-zinc-950/60 p-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {GRADIENT_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      title={p.name}
                      onClick={() =>
                        onUpdateSettings({
                          bgGradientStart: p.start,
                          bgGradientEnd: p.end,
                          bgGradientAngle: p.angle,
                        })
                      }
                      style={{
                        backgroundImage: `linear-gradient(${p.angle}deg, ${p.start}, ${p.end})`,
                      }}
                      className="h-5 w-8 rounded border border-white/20 hover:scale-105 transition-transform"
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={settings.bgGradientStart}
                    onChange={(e) =>
                      onUpdateSettings({ bgGradientStart: e.target.value })
                    }
                    className="h-7 w-9 cursor-pointer rounded border border-zinc-700 bg-transparent"
                  />
                  <input
                    type="color"
                    value={settings.bgGradientEnd}
                    onChange={(e) =>
                      onUpdateSettings({ bgGradientEnd: e.target.value })
                    }
                    className="h-7 w-9 cursor-pointer rounded border border-zinc-700 bg-transparent"
                  />
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={5}
                    value={settings.bgGradientAngle}
                    onChange={(e) =>
                      onUpdateSettings({ bgGradientAngle: Number(e.target.value) })
                    }
                    title={`Angle: ${settings.bgGradientAngle}°`}
                    className="flex-1 accent-indigo-500"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Annotations (Floating Text & Callout Arrows) */}
        <section className={`space-y-3 md:border-t md:border-zinc-800/80 md:pt-4 ${sectionClass('more')}`}>
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Annotations
          </h2>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onAddTextAnnotation}
              className="flex items-center justify-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-950/70 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-indigo-500/60 hover:text-white"
            >
              <Type className="h-3.5 w-3.5 text-indigo-400" />
              + Text
            </button>
            <button
              type="button"
              onClick={onAddArrowAnnotation}
              className="flex items-center justify-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-950/70 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-indigo-500/60 hover:text-white"
            >
              <ArrowUpRight className="h-3.5 w-3.5 text-amber-400" />
              + Arrow
            </button>
          </div>

          {selectedAnnotationObj?.kind === 'text' && (
            <div className="space-y-2 rounded-lg border border-zinc-800 bg-zinc-950/60 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase text-zinc-400">
                  Selected Text
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteAnnotation(selectedAnnotation)}
                  className="text-red-400 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={selectedAnnotationObj.item.text}
                onChange={(e) =>
                  onUpdateTextCommit(selectedAnnotationObj.item.id, {
                    text: e.target.value,
                  })
                }
                className="h-7 w-full rounded border border-zinc-700 bg-zinc-900 px-2 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
              <div className="grid grid-cols-3 gap-1.5">
                <select
                  value={selectedAnnotationObj.item.fontFamily}
                  onChange={(e) =>
                    onUpdateTextCommit(selectedAnnotationObj.item.id, {
                      fontFamily: e.target.value as 'sans' | 'serif' | 'mono',
                    })
                  }
                  className="h-7 rounded border border-zinc-700 bg-zinc-900 px-1.5 text-[11px] text-zinc-200"
                >
                  <option value="sans">Sans</option>
                  <option value="serif">Serif</option>
                  <option value="mono">Mono</option>
                </select>
                <input
                  type="number"
                  min={18}
                  max={140}
                  value={selectedAnnotationObj.item.fontSize}
                  onChange={(e) =>
                    onUpdateTextCommit(selectedAnnotationObj.item.id, {
                      fontSize: Number(e.target.value) || 40,
                    })
                  }
                  className="h-7 rounded border border-zinc-700 bg-zinc-900 px-1.5 text-[11px] text-zinc-200"
                />
                <input
                  type="color"
                  value={selectedAnnotationObj.item.color}
                  onChange={(e) =>
                    onUpdateTextCommit(selectedAnnotationObj.item.id, {
                      color: e.target.value,
                    })
                  }
                  className="h-7 w-full cursor-pointer rounded border border-zinc-700 bg-transparent"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-1.5 text-[10px] text-zinc-300">
                <input
                  type="checkbox"
                  checked={selectedAnnotationObj.item.shadow}
                  onChange={(e) =>
                    onUpdateTextCommit(selectedAnnotationObj.item.id, {
                      shadow: e.target.checked,
                    })
                  }
                  className="rounded accent-indigo-500"
                />
                Drop Shadow
              </label>
            </div>
          )}

          {selectedAnnotationObj?.kind === 'arrow' && (
            <div className="space-y-2 rounded-lg border border-zinc-800 bg-zinc-950/60 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase text-zinc-400">
                  Selected Arrow
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteAnnotation(selectedAnnotation)}
                  className="text-red-400 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={selectedAnnotationObj.item.color}
                  onChange={(e) =>
                    onUpdateArrowCommit(selectedAnnotationObj.item.id, {
                      color: e.target.value,
                    })
                  }
                  className="h-7 w-9 cursor-pointer rounded border border-zinc-700 bg-transparent"
                />
                <input
                  type="range"
                  min={2}
                  max={14}
                  step={1}
                  value={selectedAnnotationObj.item.thickness}
                  onChange={(e) =>
                    onUpdateArrowCommit(selectedAnnotationObj.item.id, {
                      thickness: Number(e.target.value),
                    })
                  }
                  className="flex-1 accent-indigo-500"
                />
                <span className="font-mono text-[10px] text-zinc-300">
                  {selectedAnnotationObj.item.thickness}px
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Canvas Header */}
        <section className={`space-y-2.5 border-t border-zinc-800/80 pt-4 ${sectionClass('more')}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Canvas Header
            </h2>
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-300">
              <input
                type="checkbox"
                checked={settings.headerEnabled}
                onChange={(e) =>
                  onUpdateSettings({ headerEnabled: e.target.checked })
                }
                className="rounded accent-indigo-500"
              />
              Show
            </label>
          </div>

          {settings.headerEnabled && (
            <div className="space-y-2">
              <input
                type="text"
                value={settings.headerTitle}
                onChange={(e) =>
                  onUpdateSettings({ headerTitle: e.target.value })
                }
                placeholder="Header title (e.g. Front Porch Renovation)"
                className="h-8 w-full rounded-md border border-zinc-700 bg-zinc-950 px-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="text"
                value={settings.headerSubtitle}
                onChange={(e) =>
                  onUpdateSettings({ headerSubtitle: e.target.value })
                }
                placeholder="Subtitle (e.g. 2018 – 2026)"
                className="h-8 w-full rounded-md border border-zinc-700 bg-zinc-950 px-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}
        </section>

        {/* Labels */}
        {settings.canvasMode === 'grid' && (
          <section className={`space-y-3 md:border-t md:border-zinc-800/80 md:pt-4 ${sectionClass('labels')}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Cell Labels
              </h2>
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-300">
                <input
                  type="checkbox"
                  checked={settings.labelsEnabled}
                  onChange={(e) =>
                    onUpdateSettings({ labelsEnabled: e.target.checked })
                  }
                  className="rounded accent-indigo-500"
                />
                Show
              </label>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'before-after', label: 'Before / After' },
                  { id: 'past-middle-present', label: 'Past / Mid / Present' },
                  { id: 'exif-year', label: 'Year Only (EXIF)' },
                  { id: 'exif-full', label: 'Full Date (EXIF)' },
                ] as { id: LabelPresetId; label: string }[]
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyLabelPreset(preset.id)}
                  className="rounded-md border border-zinc-800 bg-zinc-950/60 px-2 py-1 text-[10px] font-medium text-zinc-300 hover:border-indigo-500/60 hover:text-indigo-200"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {settings.labelsEnabled && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-[11px] text-zinc-400">
                    Cell {selectedCell.id + 1} Text
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={selectedCell.label}
                      disabled={selectedCell.useExifDateLabel}
                      onChange={(e) =>
                        onUpdateCellCommit(selectedCell.id, {
                          label: e.target.value,
                        })
                      }
                      placeholder="e.g. Before, After..."
                      className="h-8 flex-1 rounded-md border border-zinc-700 bg-zinc-950 px-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCellCommit(selectedCell.id, {
                          useExifDateLabel: !selectedCell.useExifDateLabel,
                        })
                      }
                      title="Auto-fill from EXIF capture date"
                      className={`flex h-8 items-center gap-1 rounded-md border px-2 text-[11px] font-medium ${
                        selectedCell.useExifDateLabel
                          ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                          : 'border-zinc-700 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      EXIF
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">
                      Style
                    </label>
                    <select
                      value={settings.labelStyle}
                      onChange={(e) =>
                        onUpdateSettings({
                          labelStyle: e.target.value as LabelStyle,
                        })
                      }
                      className="h-8 w-full rounded-md border border-zinc-700 bg-zinc-950 px-2 text-xs text-zinc-200 focus:border-indigo-500 focus:outline-none"
                    >
                      {LABEL_STYLES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">
                      Position
                    </label>
                    <select
                      value={settings.labelPosition}
                      onChange={(e) =>
                        onUpdateSettings({
                          labelPosition: e.target.value as LabelPosition,
                        })
                      }
                      className="h-8 w-full rounded-md border border-zinc-700 bg-zinc-950 px-2 text-xs text-zinc-200 focus:border-indigo-500 focus:outline-none"
                    >
                      {LABEL_POSITIONS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Mobile Bottom Tab Bar (< 768px) */}
      <nav className="pb-safe flex md:hidden items-center justify-around border-t border-zinc-800/80 bg-zinc-950/95 px-1 py-1.5">
        {(
          [
            { id: 'layout', label: 'Layout' },
            { id: 'cell', label: 'Cell' },
            { id: 'style', label: 'Style' },
            { id: 'labels', label: 'Labels' },
            { id: 'more', label: 'More' },
          ] as const
        ).map((tab) => {
          const active = mobileTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileTab(active ? null : tab.id)}
              className={`rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'bg-indigo-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </nav>
    </aside>
  )
}

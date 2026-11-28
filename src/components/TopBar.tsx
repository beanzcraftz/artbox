import React from 'react'
import {
  Download,
  FolderOpen,
  Grid3X3,
  Layers,
  LayoutGrid,
  Redo2,
  RotateCcw,
  Sparkles,
  StickyNote,
  Undo2,
  Wand2,
} from 'lucide-react'
import type { CanvasMode } from '../types/artbox'

interface TopBarProps {
  canvasMode: CanvasMode
  canUndo: boolean
  canRedo: boolean
  showGuides: boolean
  onionSkinEnabled: boolean
  onionSkinOpacity: number
  isImporting: boolean
  isBeautifying: boolean
  canBeautify: boolean
  onChangeCanvasMode: (mode: CanvasMode) => void
  onUndo: () => void
  onRedo: () => void
  onToggleGuides: () => void
  onToggleOnionSkin: () => void
  onChangeOnionOpacity: (opacity: number) => void
  onBeautify: () => void
  onImportClick: () => void
  onExportClick: () => void
  onResetAll: () => void
}

export const TopBar: React.FC<TopBarProps> = ({
  canvasMode,
  canUndo,
  canRedo,
  showGuides,
  onionSkinEnabled,
  onionSkinOpacity,
  isImporting,
  isBeautifying,
  canBeautify,
  onChangeCanvasMode,
  onUndo,
  onRedo,
  onToggleGuides,
  onToggleOnionSkin,
  onChangeOnionOpacity,
  onBeautify,
  onImportClick,
  onExportClick,
  onResetAll,
}) => {
  return (
    <header className="pt-safe flex min-h-12 shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-zinc-800/90 bg-zinc-900/95 px-2.5 sm:px-4 backdrop-blur-md">
      {/* Brand + Mode Switch */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-500/40">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="hidden text-sm font-semibold tracking-tight text-zinc-100 sm:inline">
            Artbox
          </span>
        </div>

        <div className="flex items-center rounded-lg bg-zinc-950/90 p-0.5 ring-1 ring-zinc-800">
          <button
            type="button"
            onClick={() => onChangeCanvasMode('grid')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
              canvasMode === 'grid'
                ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Grid</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeCanvasMode('scrapbook')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
              canvasMode === 'scrapbook'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <StickyNote className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Scrapbook</span>
          </button>
        </div>
      </div>

      {/* Center Quick Tools */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Cmd/Ctrl+Z)"
          className="flex h-8 items-center gap-1 rounded-md px-2 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Cmd/Ctrl+Shift+Z)"
          className="flex h-8 items-center gap-1 rounded-md px-2 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>

        <div className="mx-1 h-4 w-px bg-zinc-800" />

        <button
          type="button"
          onClick={onBeautify}
          disabled={!canBeautify || isBeautifying}
          title="Auto-select layout, align matching scenes, balance tone & polish spacing"
          className="flex h-8 items-center gap-1.5 rounded-md bg-gradient-to-r from-indigo-500/25 to-violet-500/25 px-2.5 text-xs font-semibold text-indigo-200 ring-1 ring-indigo-400/40 hover:from-indigo-500/35 hover:to-violet-500/35 disabled:opacity-40"
        >
          <Wand2 className="h-3.5 w-3.5 text-indigo-300" />
          <span>{isBeautifying ? 'Beautifying…' : 'Beautify'}</span>
        </button>

        {canvasMode === 'grid' && (
          <>
            <div className="mx-1 h-4 w-px bg-zinc-800" />

            <button
              type="button"
              onClick={onToggleGuides}
              title="Toggle Alignment Guides (excluded from export)"
              className={`flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                showGuides
                  ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/40'
                  : 'text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Guides</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleOnionSkin}
                title="Toggle Onion-Skin Reference Overlay (excluded from export)"
                className={`flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                  onionSkinEnabled
                    ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40'
                    : 'text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Onion Skin</span>
              </button>
              {onionSkinEnabled && (
                <input
                  type="range"
                  min={0.1}
                  max={0.8}
                  step={0.05}
                  value={onionSkinOpacity}
                  onChange={(e) => onChangeOnionOpacity(Number(e.target.value))}
                  title={`Onion Skin Opacity: ${Math.round(onionSkinOpacity * 100)}%`}
                  className="w-16 accent-amber-400"
                />
              )}
            </div>
          </>
        )}

        <button
          type="button"
          onClick={onResetAll}
          title="Clear canvas and restore default settings"
          className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Reset All</span>
        </button>
      </div>

      {/* Right Actions */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onImportClick}
          disabled={isImporting}
          title="Import Photos (Cmd/Ctrl+O)"
          className="flex h-8 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 px-2.5 sm:px-3 text-xs font-medium text-zinc-100 hover:bg-zinc-700 disabled:opacity-60"
        >
          <FolderOpen className="h-3.5 w-3.5 text-zinc-300" />
          <span className="hidden sm:inline">
            {isImporting ? 'Importing…' : 'Import'}
          </span>
        </button>
        <button
          type="button"
          onClick={onExportClick}
          title="Export High-Res Collage (Cmd/Ctrl+E)"
          className="flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 sm:px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Export</span>
        </button>
      </div>
    </header>
  )
}

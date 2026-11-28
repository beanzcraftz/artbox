import React from 'react'
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react'
import type { ImportedImage } from '../types/artbox'

interface FilmstripTrayProps {
  images: ImportedImage[]
  collapsed: boolean
  onToggleCollapse: () => void
  onOpenPicker: () => void
  onAssignToSelectedCell: (imageId: string) => void
  onRemoveImage: (imageId: string) => void
}

export const FilmstripTray: React.FC<FilmstripTrayProps> = ({
  images,
  collapsed,
  onToggleCollapse,
  onOpenPicker,
  onAssignToSelectedCell,
  onRemoveImage,
}) => {
  return (
    <div className="border-t border-zinc-800/90 bg-zinc-900/95 backdrop-blur-md">
      <div className="flex items-center justify-between px-4 py-1.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white"
          >
            {collapsed ? (
              <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
            )}
            Filmstrip Tray
            <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
              {images.length}
            </span>
          </button>
          <span className="hidden text-[11px] text-zinc-500 sm:inline">
            Click to place in selected cell or drag onto any frame
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenPicker}
          className="flex items-center gap-1 rounded-md bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Photos
        </button>
      </div>

      {!collapsed && (
        <div className="flex touch-pan-x items-center gap-2.5 overflow-x-auto px-3 sm:px-4 pb-2.5 pt-1">
          {images.length === 0 ? (
            <button
              type="button"
              onClick={onOpenPicker}
              className="flex h-16 w-48 shrink-0 items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-700 bg-zinc-950/50 text-xs text-zinc-400 hover:border-indigo-500/60 hover:text-zinc-200"
            >
              <Plus className="h-4 w-4" />
              Import JPEG, PNG, WebP, HEIC
            </button>
          ) : (
            images.map((img) => (
              <div
                key={img.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-artbox-image-id', img.id)
                  e.dataTransfer.effectAllowed = 'copy'
                }}
                onClick={() => onAssignToSelectedCell(img.id)}
                title={`${img.name} (${img.width}×${img.height})${
                  img.capturedAt ? ` • ${img.capturedAt}` : ''
                }`}
                className="group relative h-16 w-24 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-zinc-700/80 bg-zinc-950 hover:border-indigo-400"
              >
                <img
                  src={img.url}
                  alt={img.name}
                  draggable={false}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-1.5 py-0.5 text-[9px] text-zinc-200 truncate">
                  {img.width}×{img.height}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onRemoveImage(img.id)
                  }}
                  title="Remove from tray"
                  className="absolute top-1 right-1 hidden rounded bg-black/75 p-0.5 text-zinc-300 hover:text-red-400 group-hover:block"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

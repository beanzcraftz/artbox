import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CollageWorkspace,
  type SelectedAnnotation,
} from './components/CollageWorkspace'
import { ExportModal } from './components/ExportModal'
import { FilmstripTray } from './components/FilmstripTray'
import { type LabelPresetId, SidebarControls } from './components/SidebarControls'
import { TopBar } from './components/TopBar'
import { useCollageHistory } from './hooks/useCollageHistory'
import type {
  ArrowAnnotation,
  CanvasMode,
  CellState,
  CollageSettings,
  ImportedImage,
  ScrapbookItem,
  TextAnnotation,
} from './types/artbox'
import { beautifyCollage } from './utils/beautify'
import {
  extractErrorMessage,
  isSupportedImageFile,
  processImageFile,
} from './utils/imageProcessor'
import { getLayoutCellCount, LAYOUT_OPTIONS } from './utils/layoutEngine'

export function App() {
  const {
    present,
    canUndo,
    canRedo,
    commit,
    beginGesture,
    updateLive,
    endGesture,
    undo,
    redo,
    resetAll,
  } = useCollageHistory()

  const [images, setImages] = useState<ImportedImage[]>([])
  const [selectedCellId, setSelectedCellId] = useState<number>(0)
  const [selectedScrapbookId, setSelectedScrapbookId] = useState<string | null>(null)
  const [selectedAnnotation, setSelectedAnnotation] =
    useState<SelectedAnnotation>(null)
  const [trayCollapsed, setTrayCollapsed] = useState<boolean>(false)
  const [exportOpen, setExportOpen] = useState<boolean>(false)
  const [isImporting, setIsImporting] = useState<boolean>(false)
  const [isBeautifying, setIsBeautifying] = useState<boolean>(false)
  const [windowDragActive, setWindowDragActive] = useState<boolean>(false)
  const [importError, setImportError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const imagesById = useMemo(() => {
    const map: Record<string, ImportedImage> = {}
    for (const img of images) {
      map[img.id] = img
    }
    return map
  }, [images])

  useEffect(() => {
    const maxCells = getLayoutCellCount(present.settings.layout)
    if (selectedCellId >= maxCells) {
      setSelectedCellId(0)
    }
  }, [present.settings.layout, selectedCellId])

  const importFiles = useCallback(
    async (fileList: FileList | File[], targetCellId?: number) => {
      const files = Array.from(fileList).filter(isSupportedImageFile)
      if (files.length === 0) return

      setIsImporting(true)
      setImportError(null)
      try {
        const processed = await Promise.all(files.map(processImageFile))
        setImages((prev) => [...prev, ...processed])

        commit((prev) => {
          if (prev.settings.canvasMode === 'scrapbook') {
            const maxZ = prev.scrapbookItems.reduce(
              (m, item) => Math.max(m, item.zIndex),
              0
            )
            const added: ScrapbookItem[] = processed.map((img, i) => ({
              id: `sb_${crypto.randomUUID()}`,
              imageId: img.id,
              x: 0.25 + ((prev.scrapbookItems.length + i) % 3) * 0.25,
              y: 0.35 + (Math.floor((prev.scrapbookItems.length + i) / 3) % 2) * 0.3,
              width: 0.32,
              rotateDeg: ((prev.scrapbookItems.length + i) % 2 === 0 ? -1 : 1) * 4,
              zIndex: maxZ + i + 1,
              polaroid: true,
              shadow: true,
            }))
            return {
              ...prev,
              scrapbookItems: [...prev.scrapbookItems, ...added],
            }
          }

          const nextCells = prev.cells.map((c) => ({ ...c }))
          const activeCount = getLayoutCellCount(prev.settings.layout)

          if (typeof targetCellId === 'number' && processed[0]) {
            nextCells[targetCellId] = {
              ...nextCells[targetCellId],
              imageId: processed[0].id,
              panX: 0,
              panY: 0,
              zoom: 1,
              rotateDeg: 0,
            }
            let remainingIdx = 1
            for (let i = 0; i < activeCount && remainingIdx < processed.length; i++) {
              if (i !== targetCellId && !nextCells[i].imageId) {
                nextCells[i] = {
                  ...nextCells[i],
                  imageId: processed[remainingIdx].id,
                  panX: 0,
                  panY: 0,
                  zoom: 1,
                  rotateDeg: 0,
                }
                remainingIdx++
              }
            }
          } else {
            let imgIdx = 0
            for (let i = 0; i < activeCount && imgIdx < processed.length; i++) {
              if (!nextCells[i].imageId) {
                nextCells[i] = {
                  ...nextCells[i],
                  imageId: processed[imgIdx].id,
                  panX: 0,
                  panY: 0,
                  zoom: 1,
                  rotateDeg: 0,
                }
                imgIdx++
              }
            }
          }
          return { ...prev, cells: nextCells }
        })
      } catch (err) {
        console.error('Image import failed:', err)
        setImportError(extractErrorMessage(err))
      } finally {
        setIsImporting(false)
      }
    },
    [commit]
  )

  const updateSettings = useCallback(
    (patch: Partial<CollageSettings>) => {
      commit((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }))
    },
    [commit]
  )

  const handleChangeCanvasMode = useCallback(
    (mode: CanvasMode) => {
      commit((prev) => {
        if (mode === 'scrapbook' && prev.scrapbookItems.length === 0) {
          const activeCount = getLayoutCellCount(prev.settings.layout)
          const seeded: ScrapbookItem[] = prev.cells
            .slice(0, activeCount)
            .filter((c) => Boolean(c.imageId && imagesById[c.imageId]))
            .map((c, idx) => ({
              id: `sb_${crypto.randomUUID()}`,
              imageId: c.imageId!,
              x: 0.25 + (idx % 3) * 0.25,
              y: 0.35 + Math.floor(idx / 3) * 0.3,
              width: 0.32,
              rotateDeg: idx % 2 === 0 ? -4 : 4,
              zIndex: idx + 1,
              polaroid: true,
              shadow: true,
            }))
          return {
            ...prev,
            settings: { ...prev.settings, canvasMode: mode },
            scrapbookItems: seeded,
          }
        }
        return {
          ...prev,
          settings: { ...prev.settings, canvasMode: mode },
        }
      })
    },
    [commit, imagesById]
  )

  const handleShuffleLayout = useCallback(() => {
    commit((prev) => {
      const populatedCount = prev.cells.filter((c) => Boolean(c.imageId)).length
      const targetCount = Math.max(2, populatedCount || images.length || 2)
      const matching = LAYOUT_OPTIONS.filter(
        (opt) => opt.cellCount >= targetCount
      )
      const pool = matching.length > 0 ? matching : LAYOUT_OPTIONS
      const curIdx = pool.findIndex((opt) => opt.id === prev.settings.layout)
      const nextLayout = pool[(curIdx + 1) % pool.length].id
      return {
        ...prev,
        settings: { ...prev.settings, layout: nextLayout, gridSplits: {} },
      }
    })
  }, [commit, images.length])

  const updateCellLive = useCallback(
    (cellId: number, patch: Partial<CellState>) => {
      updateLive((prev) => ({
        ...prev,
        cells: prev.cells.map((c) => (c.id === cellId ? { ...c, ...patch } : c)),
      }))
    },
    [updateLive]
  )

  const updateCellCommit = useCallback(
    (cellId: number, patch: Partial<CellState>) => {
      commit((prev) => ({
        ...prev,
        cells: prev.cells.map((c) => (c.id === cellId ? { ...c, ...patch } : c)),
      }))
    },
    [commit]
  )

  const updateSplitLive = useCallback(
    (splitPosition: number) => {
      updateLive((prev) => ({
        ...prev,
        settings: { ...prev.settings, splitPosition },
      }))
    },
    [updateLive]
  )

  const updateGridSplitLive = useCallback(
    (key: string, ratio: number) => {
      updateLive((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          gridSplits: { ...prev.settings.gridSplits, [key]: ratio },
        },
      }))
    },
    [updateLive]
  )

  const resetGridSplit = useCallback(
    (key: string) => {
      commit((prev) => {
        const nextSplits = { ...prev.settings.gridSplits }
        delete nextSplits[key]
        return {
          ...prev,
          settings: { ...prev.settings, gridSplits: nextSplits },
        }
      })
    },
    [commit]
  )

  const assignImageToCell = useCallback(
    (cellId: number, imageId: string) => {
      commit((prev) => {
        if (prev.settings.canvasMode === 'scrapbook') {
          const maxZ = prev.scrapbookItems.reduce(
            (m, item) => Math.max(m, item.zIndex),
            0
          )
          const newItem: ScrapbookItem = {
            id: `sb_${crypto.randomUUID()}`,
            imageId,
            x: 0.5,
            y: 0.5,
            width: 0.34,
            rotateDeg: (prev.scrapbookItems.length % 2 === 0 ? -1 : 1) * 3,
            zIndex: maxZ + 1,
            polaroid: true,
            shadow: true,
          }
          setSelectedScrapbookId(newItem.id)
          return {
            ...prev,
            scrapbookItems: [...prev.scrapbookItems, newItem],
          }
        }

        return {
          ...prev,
          cells: prev.cells.map((c) =>
            c.id === cellId
              ? { ...c, imageId, panX: 0, panY: 0, zoom: 1, rotateDeg: 0 }
              : c
          ),
        }
      })
      setSelectedCellId(cellId)
    },
    [commit]
  )

  const swapCells = useCallback(
    (fromId: number, toId: number) => {
      commit((prev) => {
        const next = prev.cells.map((c) => ({ ...c }))
        const fromCell = next[fromId]
        const toCell = next[toId]
        if (!fromCell || !toCell) return prev

        const fields = [
          'imageId',
          'panX',
          'panY',
          'zoom',
          'rotateDeg',
          'fitMode',
          'brightness',
          'contrast',
          'saturation',
        ] as const

        for (const key of fields) {
          const tmp = fromCell[key]
          ;(fromCell as Record<string, unknown>)[key] = toCell[key]
          ;(toCell as Record<string, unknown>)[key] = tmp
        }

        return { ...prev, cells: next }
      })
      setSelectedCellId(toId)
    },
    [commit]
  )

  const resetCell = useCallback(
    (cellId: number) => {
      updateCellCommit(cellId, {
        panX: 0,
        panY: 0,
        zoom: 1,
        rotateDeg: 0,
        fitMode: 'cover',
      })
    },
    [updateCellCommit]
  )

  const resetTone = useCallback(
    (cellId: number) => {
      updateCellCommit(cellId, {
        brightness: 100,
        contrast: 100,
        saturation: 100,
      })
    },
    [updateCellCommit]
  )

  const clearCell = useCallback(
    (cellId: number) => {
      updateCellCommit(cellId, {
        imageId: null,
        panX: 0,
        panY: 0,
        zoom: 1,
        rotateDeg: 0,
      })
    },
    [updateCellCommit]
  )

  const updateScrapbookLive = useCallback(
    (id: string, patch: Partial<ScrapbookItem>) => {
      updateLive((prev) => ({
        ...prev,
        scrapbookItems: prev.scrapbookItems.map((item) =>
          item.id === id ? { ...item, ...patch } : item
        ),
      }))
    },
    [updateLive]
  )

  const updateScrapbookCommit = useCallback(
    (id: string, patch: Partial<ScrapbookItem>) => {
      commit((prev) => ({
        ...prev,
        scrapbookItems: prev.scrapbookItems.map((item) =>
          item.id === id ? { ...item, ...patch } : item
        ),
      }))
    },
    [commit]
  )

  const bringScrapbookToFront = useCallback(
    (id: string) => {
      updateLive((prev) => {
        const maxZ = prev.scrapbookItems.reduce(
          (m, item) => Math.max(m, item.zIndex),
          0
        )
        return {
          ...prev,
          scrapbookItems: prev.scrapbookItems.map((item) =>
            item.id === id ? { ...item, zIndex: maxZ + 1 } : item
          ),
        }
      })
    },
    [updateLive]
  )

  const removeScrapbookItem = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        scrapbookItems: prev.scrapbookItems.filter((item) => item.id !== id),
      }))
      setSelectedScrapbookId(null)
    },
    [commit]
  )

  const addTextAnnotation = useCallback(() => {
    const newItem: TextAnnotation = {
      id: `txt_${crypto.randomUUID()}`,
      text: 'Note',
      x: 0.5,
      y: 0.5,
      fontSize: 44,
      fontFamily: 'sans',
      color: '#ffffff',
      shadow: true,
    }
    commit((prev) => ({
      ...prev,
      textAnnotations: [...prev.textAnnotations, newItem],
    }))
    setSelectedAnnotation({ kind: 'text', id: newItem.id })
  }, [commit])

  const addArrowAnnotation = useCallback(() => {
    const newItem: ArrowAnnotation = {
      id: `arr_${crypto.randomUUID()}`,
      x1: 0.35,
      y1: 0.55,
      x2: 0.52,
      y2: 0.42,
      color: '#facc15',
      thickness: 6,
    }
    commit((prev) => ({
      ...prev,
      arrowAnnotations: [...prev.arrowAnnotations, newItem],
    }))
    setSelectedAnnotation({ kind: 'arrow', id: newItem.id })
  }, [commit])

  const updateTextLive = useCallback(
    (id: string, patch: Partial<TextAnnotation>) => {
      updateLive((prev) => ({
        ...prev,
        textAnnotations: prev.textAnnotations.map((t) =>
          t.id === id ? { ...t, ...patch } : t
        ),
      }))
    },
    [updateLive]
  )

  const updateTextCommit = useCallback(
    (id: string, patch: Partial<TextAnnotation>) => {
      commit((prev) => ({
        ...prev,
        textAnnotations: prev.textAnnotations.map((t) =>
          t.id === id ? { ...t, ...patch } : t
        ),
      }))
    },
    [commit]
  )

  const updateArrowLive = useCallback(
    (id: string, patch: Partial<ArrowAnnotation>) => {
      updateLive((prev) => ({
        ...prev,
        arrowAnnotations: prev.arrowAnnotations.map((a) =>
          a.id === id ? { ...a, ...patch } : a
        ),
      }))
    },
    [updateLive]
  )

  const updateArrowCommit = useCallback(
    (id: string, patch: Partial<ArrowAnnotation>) => {
      commit((prev) => ({
        ...prev,
        arrowAnnotations: prev.arrowAnnotations.map((a) =>
          a.id === id ? { ...a, ...patch } : a
        ),
      }))
    },
    [commit]
  )

  const deleteAnnotation = useCallback(
    (sel: SelectedAnnotation) => {
      if (!sel) return
      commit((prev) => ({
        ...prev,
        textAnnotations:
          sel.kind === 'text'
            ? prev.textAnnotations.filter((t) => t.id !== sel.id)
            : prev.textAnnotations,
        arrowAnnotations:
          sel.kind === 'arrow'
            ? prev.arrowAnnotations.filter((a) => a.id !== sel.id)
            : prev.arrowAnnotations,
      }))
      setSelectedAnnotation(null)
    },
    [commit]
  )

  const handleResetAll = useCallback(() => {
    if (
      !window.confirm(
        'Reset all cells, annotations, tone adjustments, and studio settings back to defaults?'
      )
    ) {
      return
    }
    setImages((prev) => {
      prev.forEach((img) => URL.revokeObjectURL(img.url))
      return []
    })
    setSelectedCellId(0)
    setSelectedScrapbookId(null)
    setSelectedAnnotation(null)
    resetAll()
  }, [resetAll])

  const handleBeautify = useCallback(async () => {
    if (images.length === 0 || isBeautifying) return
    setIsBeautifying(true)
    try {
      const beautified = await beautifyCollage({
        present,
        imagesById,
        trayImages: images,
      })
      commit(() => ({
        ...beautified,
        settings: { ...beautified.settings, canvasMode: 'grid' },
      }))
    } catch (err) {
      console.error('Beautify failed:', err)
      setImportError(extractErrorMessage(err))
    } finally {
      setIsBeautifying(false)
    }
  }, [commit, images, imagesById, isBeautifying, present])

  const handleApplyLabelPreset = useCallback(
    (preset: LabelPresetId) => {
      commit((prev) => {
        const nextCells = prev.cells.map((c) => ({ ...c }))
        let dateFormat = prev.settings.labelDateFormat

        if (preset === 'before-after') {
          const texts = ['Before', 'After', 'Step 3', 'Step 4', 'Step 5', 'Step 6', 'Step 7', 'Step 8', 'Step 9']
          nextCells.forEach((c, i) => {
            c.useExifDateLabel = false
            c.label = texts[i] ?? `Cell ${i + 1}`
          })
        } else if (preset === 'past-middle-present') {
          const texts = ['Past', 'Middle', 'Present', 'Step 4', 'Step 5', 'Step 6', 'Step 7', 'Step 8', 'Step 9']
          nextCells.forEach((c, i) => {
            c.useExifDateLabel = false
            c.label = texts[i] ?? `Cell ${i + 1}`
          })
        } else if (preset === 'exif-year') {
          dateFormat = 'year'
          nextCells.forEach((c) => {
            c.useExifDateLabel = true
          })
        } else if (preset === 'exif-full') {
          dateFormat = 'full'
          nextCells.forEach((c) => {
            c.useExifDateLabel = true
          })
        }

        return {
          ...prev,
          settings: {
            ...prev.settings,
            labelsEnabled: true,
            labelDateFormat: dateFormat,
          },
          cells: nextCells,
        }
      })
    },
    [commit]
  )

  const removeImageFromTray = useCallback(
    (imageId: string) => {
      setImages((prev) => {
        const target = prev.find((img) => img.id === imageId)
        if (target) URL.revokeObjectURL(target.url)
        return prev.filter((img) => img.id !== imageId)
      })
      commit((prev) => ({
        ...prev,
        cells: prev.cells.map((c) =>
          c.imageId === imageId
            ? { ...c, imageId: null, panX: 0, panY: 0, zoom: 1, rotateDeg: 0 }
            : c
        ),
        scrapbookItems: prev.scrapbookItems.filter(
          (item) => item.imageId !== imageId
        ),
      }))
    },
    [commit]
  )

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isEditingText =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT'

      const mod = e.metaKey || e.ctrlKey

      if (mod && e.key.toLowerCase() === 'o') {
        e.preventDefault()
        fileInputRef.current?.click()
        return
      }

      if (mod && e.key.toLowerCase() === 'e') {
        e.preventDefault()
        setExportOpen(true)
        return
      }

      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
        return
      }

      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        redo()
        return
      }

      if (!isEditingText && (e.key === 'Delete' || e.key === 'Backspace')) {
        e.preventDefault()
        if (selectedAnnotation) {
          deleteAnnotation(selectedAnnotation)
        } else if (present.settings.canvasMode === 'scrapbook' && selectedScrapbookId) {
          removeScrapbookItem(selectedScrapbookId)
        } else {
          clearCell(selectedCellId)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    clearCell,
    deleteAnnotation,
    present.settings.canvasMode,
    redo,
    removeScrapbookItem,
    selectedAnnotation,
    selectedCellId,
    selectedScrapbookId,
    undo,
  ])

  const handleWindowDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault()
      setWindowDragActive(true)
    }
  }

  const handleWindowDrop = (e: React.DragEvent) => {
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      e.preventDefault()
      setWindowDragActive(false)
      void importFiles(e.dataTransfer.files)
    } else {
      setWindowDragActive(false)
    }
  }

  const selectedCell = present.cells[selectedCellId] ?? present.cells[0]
  const selectedImage = selectedCell.imageId
    ? imagesById[selectedCell.imageId]
    : undefined

  const selectedScrapbookItem = present.scrapbookItems.find(
    (item) => item.id === selectedScrapbookId
  )

  const selectedAnnotationObj = useMemo(() => {
    if (!selectedAnnotation) return null
    if (selectedAnnotation.kind === 'text') {
      const item = present.textAnnotations.find(
        (t) => t.id === selectedAnnotation.id
      )
      return item ? { kind: 'text' as const, item } : null
    }
    const item = present.arrowAnnotations.find(
      (a) => a.id === selectedAnnotation.id
    )
    return item ? { kind: 'arrow' as const, item } : null
  }, [present.arrowAnnotations, present.textAnnotations, selectedAnnotation])

  return (
    <div
      onDragOver={handleWindowDragOver}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setWindowDragActive(false)
      }}
      onDrop={handleWindowDrop}
      className="relative flex h-screen w-screen flex-col overflow-hidden bg-zinc-950 text-zinc-100"
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,.heic,.heif,image/jpeg,image/png,image/webp,image/heic,image/heif"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) {
            void importFiles(e.target.files)
            e.target.value = ''
          }
        }}
      />

      <TopBar
        canvasMode={present.settings.canvasMode}
        canUndo={canUndo}
        canRedo={canRedo}
        showGuides={present.settings.showGuides}
        onionSkinEnabled={present.settings.onionSkinEnabled}
        onionSkinOpacity={present.settings.onionSkinOpacity}
        isImporting={isImporting}
        isBeautifying={isBeautifying}
        canBeautify={images.length > 0}
        onChangeCanvasMode={handleChangeCanvasMode}
        onUndo={undo}
        onRedo={redo}
        onToggleGuides={() =>
          updateSettings({ showGuides: !present.settings.showGuides })
        }
        onToggleOnionSkin={() =>
          updateSettings({
            onionSkinEnabled: !present.settings.onionSkinEnabled,
          })
        }
        onChangeOnionOpacity={(opacity) =>
          updateSettings({ onionSkinOpacity: opacity })
        }
        onBeautify={() => void handleBeautify()}
        onImportClick={() => fileInputRef.current?.click()}
        onExportClick={() => setExportOpen(true)}
        onResetAll={handleResetAll}
      />

      {importError && (
        <div className="flex items-center justify-between border-b border-red-500/30 bg-red-500/10 px-4 py-1.5 text-xs text-red-300">
          <span>Import error: {importError}</span>
          <button
            type="button"
            onClick={() => setImportError(null)}
            className="text-red-200 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col md:flex-row overflow-hidden">
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <CollageWorkspace
            settings={present.settings}
            cells={present.cells}
            scrapbookItems={present.scrapbookItems}
            textAnnotations={present.textAnnotations}
            arrowAnnotations={present.arrowAnnotations}
            imagesById={imagesById}
            selectedCellId={selectedCellId}
            selectedScrapbookId={selectedScrapbookId}
            selectedAnnotation={selectedAnnotation}
            onSelectCell={setSelectedCellId}
            onSelectScrapbook={setSelectedScrapbookId}
            onSelectAnnotation={setSelectedAnnotation}
            onAssignImageToCell={assignImageToCell}
            onSwapCells={swapCells}
            onDropFilesToCell={(cellId, files) => void importFiles(files, cellId)}
            onBeginGesture={beginGesture}
            onUpdateCellLive={updateCellLive}
            onUpdateCellCommit={updateCellCommit}
            onUpdateSplitLive={updateSplitLive}
            onUpdateGridSplitLive={updateGridSplitLive}
            onResetGridSplit={resetGridSplit}
            onUpdateScrapbookLive={updateScrapbookLive}
            onBringScrapbookToFront={bringScrapbookToFront}
            onUpdateTextLive={updateTextLive}
            onUpdateArrowLive={updateArrowLive}
            onEndGesture={endGesture}
          />

          <FilmstripTray
            images={images}
            collapsed={trayCollapsed}
            onToggleCollapse={() => setTrayCollapsed((c) => !c)}
            onOpenPicker={() => fileInputRef.current?.click()}
            onAssignToSelectedCell={(imageId) =>
              assignImageToCell(selectedCellId, imageId)
            }
            onRemoveImage={removeImageFromTray}
          />
        </div>

        <SidebarControls
          settings={present.settings}
          selectedCell={selectedCell}
          selectedImage={selectedImage}
          selectedScrapbookItem={selectedScrapbookItem}
          selectedAnnotationObj={selectedAnnotationObj}
          selectedAnnotation={selectedAnnotation}
          onUpdateSettings={updateSettings}
          onShuffleLayout={handleShuffleLayout}
          onBeginGesture={beginGesture}
          onUpdateCellLive={updateCellLive}
          onUpdateCellCommit={updateCellCommit}
          onUpdateScrapbookCommit={updateScrapbookCommit}
          onRemoveScrapbookItem={removeScrapbookItem}
          onAddTextAnnotation={addTextAnnotation}
          onAddArrowAnnotation={addArrowAnnotation}
          onUpdateTextCommit={updateTextCommit}
          onUpdateArrowCommit={updateArrowCommit}
          onDeleteAnnotation={deleteAnnotation}
          onEndGesture={endGesture}
          onResetCell={resetCell}
          onResetTone={resetTone}
          onClearCell={clearCell}
          onApplyLabelPreset={handleApplyLabelPreset}
        />
      </div>

      {windowDragActive && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-indigo-950/50 backdrop-blur-xs">
          <div className="rounded-2xl border-2 border-dashed border-indigo-400 bg-zinc-900/90 px-8 py-6 text-center shadow-2xl">
            <p className="text-sm font-semibold text-indigo-200">
              Drop photos to import into Artbox
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Supports JPEG, PNG, WebP, and iPhone HEIC
            </p>
          </div>
        </div>
      )}

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        settings={present.settings}
        cells={present.cells}
        scrapbookItems={present.scrapbookItems}
        textAnnotations={present.textAnnotations}
        arrowAnnotations={present.arrowAnnotations}
        imagesById={imagesById}
      />
    </div>
  )
}

export default App

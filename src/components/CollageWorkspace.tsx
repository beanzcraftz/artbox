import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeftRight, ImagePlus, Move, RotateCw } from 'lucide-react'
import type {
  ArrowAnnotation,
  CellRect,
  CellState,
  CollageSettings,
  ImportedImage,
  LabelPosition,
  ScrapbookItem,
  TextAnnotation,
} from '../types/artbox'
import {
  clampCellTransform,
  computeCellRects,
  computeContainSize,
  computeCoverSize,
  computeGridDividers,
  getAspectRatioNumeric,
  getHeaderHeightPx,
} from '../utils/layoutEngine'
import { resolveCellLabelText } from '../utils/exportRenderer'

export type SelectedAnnotation =
  | { kind: 'text'; id: string }
  | { kind: 'arrow'; id: string }
  | null

interface CollageWorkspaceProps {
  settings: CollageSettings
  cells: CellState[]
  scrapbookItems: ScrapbookItem[]
  textAnnotations: TextAnnotation[]
  arrowAnnotations: ArrowAnnotation[]
  imagesById: Record<string, ImportedImage>
  selectedCellId: number
  selectedScrapbookId: string | null
  selectedAnnotation: SelectedAnnotation
  onSelectCell: (cellId: number) => void
  onSelectScrapbook: (id: string | null) => void
  onSelectAnnotation: (sel: SelectedAnnotation) => void
  onAssignImageToCell: (cellId: number, imageId: string) => void
  onSwapCells: (fromCellId: number, toCellId: number) => void
  onDropFilesToCell: (cellId: number, files: FileList) => void
  onBeginGesture: () => void
  onUpdateCellLive: (cellId: number, patch: Partial<CellState>) => void
  onUpdateCellCommit: (cellId: number, patch: Partial<CellState>) => void
  onUpdateSplitLive: (splitPosition: number) => void
  onUpdateGridSplitLive: (key: string, ratio: number) => void
  onResetGridSplit: (key: string) => void
  onUpdateScrapbookLive: (id: string, patch: Partial<ScrapbookItem>) => void
  onBringScrapbookToFront: (id: string) => void
  onUpdateTextLive: (id: string, patch: Partial<TextAnnotation>) => void
  onUpdateArrowLive: (id: string, patch: Partial<ArrowAnnotation>) => void
  onEndGesture: () => void
}

function getLabelOverlayClasses(position: LabelPosition): string {
  const v = position.startsWith('top') ? 'top-3' : 'bottom-3'
  if (position.endsWith('center')) return `${v} left-1/2 -translate-x-1/2`
  if (position.endsWith('right')) return `${v} right-3`
  return `${v} left-3`
}

function buildSeamlessMaskStyle(
  sharedEdges: CellRect['sharedEdges'],
  featherPx: number
): React.CSSProperties {
  if (!sharedEdges || featherPx <= 0) return {}
  const masks: string[] = []
  if (sharedEdges.left) {
    masks.push(`linear-gradient(to right, transparent 0px, black ${featherPx}px)`)
  }
  if (sharedEdges.right) {
    masks.push(`linear-gradient(to left, transparent 0px, black ${featherPx}px)`)
  }
  if (sharedEdges.top) {
    masks.push(`linear-gradient(to bottom, transparent 0px, black ${featherPx}px)`)
  }
  if (sharedEdges.bottom) {
    masks.push(`linear-gradient(to top, transparent 0px, black ${featherPx}px)`)
  }
  if (masks.length === 0) return {}
  const joined = masks.join(', ')
  return {
    maskImage: joined,
    WebkitMaskImage: joined,
    maskComposite: masks.length > 1 ? 'intersect' : undefined,
    WebkitMaskComposite: masks.length > 1 ? 'source-in' : undefined,
  }
}

export const CollageWorkspace: React.FC<CollageWorkspaceProps> = ({
  settings,
  cells,
  scrapbookItems,
  textAnnotations,
  arrowAnnotations,
  imagesById,
  selectedCellId,
  selectedScrapbookId,
  selectedAnnotation,
  onSelectCell,
  onSelectScrapbook,
  onSelectAnnotation,
  onAssignImageToCell,
  onSwapCells,
  onDropFilesToCell,
  onBeginGesture,
  onUpdateCellLive,
  onUpdateCellCommit,
  onUpdateSplitLive,
  onUpdateGridSplitLive,
  onResetGridSplit,
  onUpdateScrapbookLive,
  onBringScrapbookToFront,
  onUpdateTextLive,
  onUpdateArrowLive,
  onEndGesture,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerSize, setContainerSize] = useState({ width: 960, height: 600 })
  const [dragOverCellId, setDragOverCellId] = useState<number | null>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect
        setContainerSize({ width, height })
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const ratio = getAspectRatioNumeric(settings.aspectRatio, {
    settings,
    cells,
    imagesById,
  })

  const stageSize = useMemo(() => {
    const pad = 48
    const availW = Math.max(240, containerSize.width - pad)
    const availH = Math.max(200, containerSize.height - pad)

    let w = availW
    let h = w / ratio
    if (h > availH) {
      h = availH
      w = h * ratio
    }
    return {
      width: Math.round(w),
      height: Math.round(h),
    }
  }, [containerSize, ratio])

  const scaleFactor = Math.max(stageSize.width, stageSize.height) / 1920
  const marginPx = settings.margin * scaleFactor
  const effectiveGutter = settings.seamlessBlend ? 0 : settings.gutter
  const gutterPx = effectiveGutter * scaleFactor
  const radiusPx = settings.seamlessBlend ? 0 : settings.cornerRadius * scaleFactor
  const featherPx = settings.seamlessBlend
    ? settings.seamlessFeather * scaleFactor
    : 0
  const headerHeightPx = getHeaderHeightPx(
    settings.headerEnabled,
    settings.headerTitle,
    settings.headerSubtitle,
    scaleFactor
  )

  const rects: CellRect[] = useMemo(
    () =>
      computeCellRects(
        settings.layout,
        stageSize.width,
        stageSize.height,
        marginPx,
        gutterPx,
        headerHeightPx,
        settings.gridSplits
      ),
    [
      settings.layout,
      stageSize.width,
      stageSize.height,
      marginPx,
      gutterPx,
      headerHeightPx,
      settings.gridSplits,
    ]
  )

  const dividers = useMemo(() => {
    if (
      settings.canvasMode !== 'grid' ||
      settings.layout === 'split-overlay' ||
      settings.seamlessBlend
    ) {
      return []
    }
    return computeGridDividers(
      settings.layout,
      stageSize.width,
      stageSize.height,
      marginPx,
      gutterPx,
      headerHeightPx,
      settings.gridSplits
    )
  }, [
    settings.canvasMode,
    settings.layout,
    settings.seamlessBlend,
    stageSize.width,
    stageSize.height,
    marginPx,
    gutterPx,
    headerHeightPx,
    settings.gridSplits,
  ])

  // Active gesture refs
  const panStateRef = useRef<{
    cellId: number
    startX: number
    startY: number
    origPanX: number
    origPanY: number
    cellW: number
    cellH: number
    imgW: number
    imgH: number
    zoom: number
    rotateDeg: number
    fitMode: 'cover' | 'fit'
  } | null>(null)

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  )

  const pinchStateRef = useRef<{
    cellId: number
    initialDist: number
    initialZoom: number
    origPanX: number
    origPanY: number
    cellW: number
    cellH: number
    imgW: number
    imgH: number
    rotateDeg: number
    fitMode: 'cover' | 'fit'
  } | null>(null)

  const splitDragRef = useRef<{ baseX: number; baseW: number } | null>(null)

  const gridDividerDragRef = useRef<{
    key: string
    orientation: 'vertical' | 'horizontal'
    boundStart: number
    boundSpan: number
  } | null>(null)

  const scrapbookDragRef = useRef<{
    mode: 'move' | 'resize' | 'rotate'
    id: string
    startX: number
    startY: number
    origX: number
    origY: number
    origWidth: number
    centerPxX: number
    centerPxY: number
  } | null>(null)

  const annotationDragRef = useRef<
    | {
        kind: 'text'
        id: string
        startX: number
        startY: number
        origX: number
        origY: number
      }
    | {
        kind: 'arrow-p1' | 'arrow-p2'
        id: string
      }
    | null
  >(null)

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (activePointersRef.current.has(e.pointerId)) {
        activePointersRef.current.set(e.pointerId, {
          x: e.clientX,
          y: e.clientY,
        })
      }

      if (pinchStateRef.current && activePointersRef.current.size >= 2) {
        const pts = Array.from(activePointersRef.current.values())
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
        const st = pinchStateRef.current
        const nextZoom =
          st.initialZoom * (dist / Math.max(10, st.initialDist))
        const clamped = clampCellTransform({
          panX: st.origPanX,
          panY: st.origPanY,
          zoom: nextZoom,
          rotateDeg: st.rotateDeg,
          fitMode: st.fitMode,
          imgWidth: st.imgW,
          imgHeight: st.imgH,
          cellWidth: st.cellW,
          cellHeight: st.cellH,
        })
        onUpdateCellLive(st.cellId, {
          zoom: Number(clamped.zoom.toFixed(3)),
          panX: clamped.panX,
          panY: clamped.panY,
        })
        return
      }

      if (panStateRef.current) {
        const st = panStateRef.current
        const dx = (e.clientX - st.startX) / Math.max(1, st.cellW)
        const dy = (e.clientY - st.startY) / Math.max(1, st.cellH)
        const clamped = clampCellTransform({
          panX: st.origPanX + dx,
          panY: st.origPanY + dy,
          zoom: st.zoom,
          rotateDeg: st.rotateDeg,
          fitMode: st.fitMode,
          imgWidth: st.imgW,
          imgHeight: st.imgH,
          cellWidth: st.cellW,
          cellHeight: st.cellH,
        })
        onUpdateCellLive(st.cellId, {
          panX: clamped.panX,
          panY: clamped.panY,
          zoom: clamped.zoom,
        })
        return
      }

      const stageEl = containerRef.current?.querySelector('[data-artbox-stage]')
      if (!stageEl) return
      const box = stageEl.getBoundingClientRect()

      if (splitDragRef.current) {
        const st = splitDragRef.current
        const relX = (e.clientX - box.left - st.baseX) / Math.max(1, st.baseW)
        onUpdateSplitLive(Math.min(0.95, Math.max(0.05, relX)))
      } else if (gridDividerDragRef.current) {
        const st = gridDividerDragRef.current
        const coord =
          st.orientation === 'vertical'
            ? e.clientX - box.left
            : e.clientY - box.top
        const ratioVal = (coord - st.boundStart) / Math.max(1, st.boundSpan)
        onUpdateGridSplitLive(st.key, Math.min(0.85, Math.max(0.15, ratioVal)))
      } else if (scrapbookDragRef.current) {
        const st = scrapbookDragRef.current
        if (st.mode === 'move') {
          const dx = (e.clientX - st.startX) / Math.max(1, box.width)
          const dy = (e.clientY - st.startY) / Math.max(1, box.height)
          onUpdateScrapbookLive(st.id, {
            x: Math.min(0.98, Math.max(0.02, st.origX + dx)),
            y: Math.min(0.98, Math.max(0.02, st.origY + dy)),
          })
        } else if (st.mode === 'resize') {
          const dx = (e.clientX - st.startX) / Math.max(1, box.width)
          onUpdateScrapbookLive(st.id, {
            width: Math.min(0.95, Math.max(0.1, st.origWidth + dx * 1.5)),
          })
        } else if (st.mode === 'rotate') {
          const angleRad = Math.atan2(
            e.clientY - (box.top + st.centerPxY),
            e.clientX - (box.left + st.centerPxX)
          )
          const deg = Math.round(((angleRad * 180) / Math.PI + 90) * 10) / 10
          const normalized = ((deg + 180) % 360 + 360) % 360 - 180
          onUpdateScrapbookLive(st.id, { rotateDeg: normalized })
        }
      } else if (annotationDragRef.current) {
        const st = annotationDragRef.current
        if (st.kind === 'text') {
          const dx = (e.clientX - st.startX) / Math.max(1, box.width)
          const dy = (e.clientY - st.startY) / Math.max(1, box.height)
          onUpdateTextLive(st.id, {
            x: Math.min(0.98, Math.max(0.02, st.origX + dx)),
            y: Math.min(0.98, Math.max(0.02, st.origY + dy)),
          })
        } else {
          const nx = Math.min(0.98, Math.max(0.02, (e.clientX - box.left) / Math.max(1, box.width)))
          const ny = Math.min(0.98, Math.max(0.02, (e.clientY - box.top) / Math.max(1, box.height)))
          if (st.kind === 'arrow-p1') {
            onUpdateArrowLive(st.id, { x1: nx, y1: ny })
          } else {
            onUpdateArrowLive(st.id, { x2: nx, y2: ny })
          }
        }
      }
    }

    const handlePointerUp = (e: PointerEvent) => {
      activePointersRef.current.delete(e.pointerId)
      if (activePointersRef.current.size < 2) {
        pinchStateRef.current = null
      }
      if (
        (panStateRef.current && activePointersRef.current.size === 0) ||
        splitDragRef.current ||
        gridDividerDragRef.current ||
        scrapbookDragRef.current ||
        annotationDragRef.current
      ) {
        panStateRef.current = null
        pinchStateRef.current = null
        splitDragRef.current = null
        gridDividerDragRef.current = null
        scrapbookDragRef.current = null
        annotationDragRef.current = null
        onEndGesture()
      }
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)
    }
  }, [
    onEndGesture,
    onUpdateArrowLive,
    onUpdateCellLive,
    onUpdateGridSplitLive,
    onUpdateScrapbookLive,
    onUpdateSplitLive,
    onUpdateTextLive,
  ])

  const startPan = useCallback(
    (e: React.PointerEvent, rect: CellRect, cell: CellState) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      onSelectCell(cell.id)
      onSelectAnnotation(null)
      const img = cell.imageId ? imagesById[cell.imageId] : undefined
      if (!img) return
      e.preventDefault()

      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
      })

      if (activePointersRef.current.size === 2) {
        const pts = Array.from(activePointersRef.current.values())
        const initialDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
        panStateRef.current = null
        pinchStateRef.current = {
          cellId: cell.id,
          initialDist: Math.max(10, initialDist),
          initialZoom: cell.zoom,
          origPanX: cell.panX,
          origPanY: cell.panY,
          cellW: rect.width,
          cellH: rect.height,
          imgW: img.width,
          imgH: img.height,
          rotateDeg: cell.rotateDeg,
          fitMode: cell.fitMode,
        }
        return
      }

      onBeginGesture()
      panStateRef.current = {
        cellId: cell.id,
        startX: e.clientX,
        startY: e.clientY,
        origPanX: cell.panX,
        origPanY: cell.panY,
        cellW: rect.width,
        cellH: rect.height,
        imgW: img.width,
        imgH: img.height,
        zoom: cell.zoom,
        rotateDeg: cell.rotateDeg,
        fitMode: cell.fitMode,
      }
    },
    [imagesById, onBeginGesture, onSelectAnnotation, onSelectCell]
  )

  const handleWheel = useCallback(
    (e: React.WheelEvent, rect: CellRect, cell: CellState) => {
      const img = cell.imageId ? imagesById[cell.imageId] : undefined
      if (!img) return
      e.preventDefault()
      onSelectCell(cell.id)
      const delta = -e.deltaY * 0.0018
      const rawZoom = cell.zoom + delta
      const clamped = clampCellTransform({
        panX: cell.panX,
        panY: cell.panY,
        zoom: rawZoom,
        rotateDeg: cell.rotateDeg,
        fitMode: cell.fitMode,
        imgWidth: img.width,
        imgHeight: img.height,
        cellWidth: rect.width,
        cellHeight: rect.height,
      })
      onUpdateCellCommit(cell.id, {
        zoom: Number(clamped.zoom.toFixed(3)),
        panX: clamped.panX,
        panY: clamped.panY,
      })
    },
    [imagesById, onSelectCell, onUpdateCellCommit]
  )

  const handleDragOver = (e: React.DragEvent, cellId: number) => {
    e.preventDefault()
    e.stopPropagation()
    if (dragOverCellId !== cellId) {
      setDragOverCellId(cellId)
    }
  }

  const handleDrop = (e: React.DragEvent, cellId: number) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOverCellId(null)

    const swapFrom = e.dataTransfer.getData('application/x-artbox-swap-cell')
    if (swapFrom !== '') {
      const fromId = Number(swapFrom)
      if (!Number.isNaN(fromId) && fromId !== cellId) {
        onSwapCells(fromId, cellId)
      }
      return
    }

    const imageId = e.dataTransfer.getData('application/x-artbox-image-id')
    if (imageId) {
      onAssignImageToCell(cellId, imageId)
      return
    }

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onDropFilesToCell(cellId, e.dataTransfer.files)
    }
  }

  const stageBgStyle: React.CSSProperties = useMemo(() => {
    if (settings.backgroundMode === 'transparent') return {}
    if (settings.backgroundMode === 'black') return { backgroundColor: '#09090b' }
    if (settings.backgroundMode === 'white') return { backgroundColor: '#ffffff' }
    if (settings.backgroundMode === 'custom') {
      return { backgroundColor: settings.customBackgroundColor }
    }
    if (settings.backgroundMode === 'gradient') {
      return {
        backgroundImage: `linear-gradient(${settings.bgGradientAngle}deg, ${settings.bgGradientStart}, ${settings.bgGradientEnd})`,
      }
    }
    return { backgroundColor: '#09090b' }
  }, [settings])

  const blurSourceImage = useMemo(() => {
    if (settings.backgroundMode !== 'blurred') return undefined
    const cell0Img = cells[0]?.imageId ? imagesById[cells[0].imageId] : undefined
    return cell0Img ?? Object.values(imagesById)[0]
  }, [settings.backgroundMode, cells, imagesById])

  const isSplitMode = settings.layout === 'split-overlay'
  const splitRect = rects[0]
  const isLightBg = settings.backgroundMode === 'white'

  const onionRefCellId = selectedCellId > 0 ? 0 : 1
  const onionRefCell = cells[onionRefCellId]
  const onionRefImage = onionRefCell?.imageId
    ? imagesById[onionRefCell.imageId]
    : undefined

  const sortedScrapbook = useMemo(
    () => [...scrapbookItems].sort((a, b) => a.zIndex - b.zIndex),
    [scrapbookItems]
  )

  return (
    <div
      ref={containerRef}
      className="relative flex-1 flex items-center justify-center overflow-hidden bg-zinc-950 select-none touch-none"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Collage Stage */}
      <div
        data-artbox-stage
        onPointerDown={() => {
          onSelectAnnotation(null)
          onSelectScrapbook(null)
        }}
        className={`relative overflow-hidden shadow-2xl ring-1 ring-white/10 transition-shadow touch-none ${
          settings.backgroundMode === 'transparent' ? 'bg-checkerboard' : ''
        }`}
        style={{
          width: stageSize.width,
          height: stageSize.height,
          ...stageBgStyle,
        }}
      >
        {/* Blurred Photo Background */}
        {settings.backgroundMode === 'blurred' && blurSourceImage && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <img
              src={blurSourceImage.url}
              alt="Blurred background"
              className="h-full w-full scale-110 object-cover"
              style={{
                filter: `blur(${Math.max(2, settings.bgBlurAmount * scaleFactor)}px)`,
              }}
            />
            {settings.bgBlurTint !== 0 && (
              <div
                className="absolute inset-0"
                style={{
                  backgroundColor:
                    settings.bgBlurTint < 0
                      ? `rgba(0,0,0,${Math.min(0.85, Math.abs(settings.bgBlurTint) / 100)})`
                      : `rgba(255,255,255,${Math.min(0.85, settings.bgBlurTint / 100)})`,
                }}
              />
            )}
          </div>
        )}

        {/* Optional Canvas Header Bar */}
        {headerHeightPx > 0 && (
          <div
            style={{
              left: marginPx,
              right: marginPx,
              top: marginPx,
              height: headerHeightPx,
            }}
            className="pointer-events-none absolute z-10 flex flex-col items-center justify-center text-center"
          >
            {settings.headerTitle.trim() && (
              <div
                style={{ fontSize: Math.max(12, Math.round(34 * scaleFactor)) }}
                className={`truncate max-w-full font-bold leading-tight ${
                  isLightBg ? 'text-zinc-950' : 'text-zinc-50'
                }`}
              >
                {settings.headerTitle}
              </div>
            )}
            {settings.headerSubtitle.trim() && (
              <div
                style={{ fontSize: Math.max(10, Math.round(18 * scaleFactor)) }}
                className={`truncate max-w-full font-normal ${
                  isLightBg ? 'text-zinc-600' : 'text-zinc-400'
                }`}
              >
                {settings.headerSubtitle}
              </div>
            )}
          </div>
        )}

        {/* GRID MODE */}
        {settings.canvasMode === 'grid' &&
          rects.map((rect) => {
            const cell = cells[rect.id]
            if (!cell) return null
            const image = cell.imageId ? imagesById[cell.imageId] : undefined
            const isSelected = selectedCellId === cell.id
            const isDragOver = dragOverCellId === cell.id

            // Expand rect slightly along shared edges when Seamless Blend is active
            const expand = featherPx / 2
            const exLeft =
              settings.seamlessBlend && rect.sharedEdges?.left ? expand : 0
            const exRight =
              settings.seamlessBlend && rect.sharedEdges?.right ? expand : 0
            const exTop =
              settings.seamlessBlend && rect.sharedEdges?.top ? expand : 0
            const exBottom =
              settings.seamlessBlend && rect.sharedEdges?.bottom ? expand : 0

            const drawX = rect.x - exLeft
            const drawY = rect.y - exTop
            const drawW = rect.width + exLeft + exRight
            const drawH = rect.height + exTop + exBottom

            const baseSize = image
              ? cell.fitMode === 'fit'
                ? computeContainSize(image.width, image.height, drawW, drawH)
                : computeCoverSize(image.width, image.height, drawW, drawH)
              : null

            const onionSize =
              settings.onionSkinEnabled && isSelected && onionRefImage && onionRefCell
                ? onionRefCell.fitMode === 'fit'
                  ? computeContainSize(
                      onionRefImage.width,
                      onionRefImage.height,
                      drawW,
                      drawH
                    )
                  : computeCoverSize(
                      onionRefImage.width,
                      onionRefImage.height,
                      drawW,
                      drawH
                    )
                : null

            const labelText = settings.labelsEnabled
              ? resolveCellLabelText(cell, image, settings.labelDateFormat)
              : ''

            const effectiveLabelPos: LabelPosition = isSplitMode
              ? cell.id === 0
                ? settings.labelPosition.startsWith('top')
                  ? 'top-left'
                  : 'bottom-left'
                : settings.labelPosition.startsWith('top')
                  ? 'top-right'
                  : 'bottom-right'
              : settings.labelPosition

            const clipStyle: React.CSSProperties = isSplitMode
              ? cell.id === 0
                ? {
                    clipPath: `inset(0 ${(1 - settings.splitPosition) * 100}% 0 0)`,
                  }
                : {
                    clipPath: `inset(0 0 0 ${settings.splitPosition * 100}%)`,
                  }
              : settings.seamlessBlend
                ? buildSeamlessMaskStyle(rect.sharedEdges, featherPx)
                : {}

            return (
              <div
                key={rect.id}
                onPointerDown={(e) => {
                  e.stopPropagation()
                  startPan(e, rect, cell)
                }}
                onWheel={(e) => handleWheel(e, rect, cell)}
                onDragOver={(e) => handleDragOver(e, cell.id)}
                onDragLeave={() => setDragOverCellId(null)}
                onDrop={(e) => handleDrop(e, cell.id)}
                style={{
                  left: drawX,
                  top: drawY,
                  width: drawW,
                  height: drawH,
                  borderRadius: radiusPx,
                  ...clipStyle,
                }}
                className={`group absolute overflow-hidden transition-[box-shadow] ${
                  image ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                } ${
                  isDragOver
                    ? 'ring-2 ring-indigo-400 bg-indigo-500/15'
                    : isSelected && !settings.seamlessBlend
                      ? 'ring-2 ring-indigo-500/90'
                      : settings.seamlessBlend
                        ? ''
                        : 'ring-1 ring-white/10 hover:ring-white/25'
                }`}
              >
                {image && baseSize ? (
                  <img
                    src={image.url}
                    alt={image.name}
                    draggable={false}
                    style={{
                      width: baseSize.width,
                      height: baseSize.height,
                      maxWidth: 'none',
                      maxHeight: 'none',
                      left: '50%',
                      top: '50%',
                      filter: `brightness(${cell.brightness}%) contrast(${cell.contrast}%) saturate(${cell.saturation}%)`,
                      transform: `translate(-50%, -50%) translate(${
                        cell.panX * drawW
                      }px, ${cell.panY * drawH}px) scale(${cell.zoom}) rotate(${
                        cell.rotateDeg
                      }deg)`,
                    }}
                    className="pointer-events-none absolute select-none"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-900/75 p-4 text-center text-zinc-400">
                    <ImagePlus className="h-6 w-6 text-zinc-500" />
                    <span className="text-xs font-medium text-zinc-300">
                      {isSplitMode
                        ? cell.id === 0
                          ? 'Drop Before Photo'
                          : 'Drop After Photo'
                        : `Cell ${cell.id + 1}`}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      Drop image or drag from tray
                    </span>
                  </div>
                )}

                {/* Onion-Skin Alignment Overlay */}
                {settings.onionSkinEnabled &&
                  isSelected &&
                  onionRefImage &&
                  onionRefCell &&
                  onionSize && (
                    <img
                      src={onionRefImage.url}
                      alt="Onion skin reference"
                      draggable={false}
                      style={{
                        width: onionSize.width,
                        height: onionSize.height,
                        maxWidth: 'none',
                        maxHeight: 'none',
                        left: '50%',
                        top: '50%',
                        opacity: settings.onionSkinOpacity,
                        transform: `translate(-50%, -50%) translate(${
                          onionRefCell.panX * drawW
                        }px, ${onionRefCell.panY * drawH}px) scale(${
                          onionRefCell.zoom
                        }) rotate(${onionRefCell.rotateDeg}deg)`,
                      }}
                      className="pointer-events-none absolute select-none"
                    />
                  )}

                {/* Alignment Guides */}
                {settings.showGuides && (
                  <div className="pointer-events-none absolute inset-0">
                    <div className="absolute inset-y-0 left-1/3 w-px bg-cyan-300/35" />
                    <div className="absolute inset-y-0 left-2/3 w-px bg-cyan-300/35" />
                    <div className="absolute inset-x-0 top-1/3 h-px bg-cyan-300/35" />
                    <div className="absolute inset-x-0 top-2/3 h-px bg-cyan-300/35" />
                    <div className="absolute inset-x-0 top-1/2 h-px border-t border-dashed border-amber-300/70" />
                    <div className="absolute inset-y-0 left-1/2 w-px border-l border-dashed border-amber-300/70" />
                  </div>
                )}

                {/* Cell Label */}
                {labelText && (
                  <>
                    {settings.labelStyle === 'bar' ? (
                      <div
                        className={`pointer-events-none absolute inset-x-0 ${
                          effectiveLabelPos.startsWith('top') ? 'top-0' : 'bottom-0'
                        } bg-zinc-950/80 px-3 py-1.5 text-xs font-semibold text-zinc-50 backdrop-blur-sm ${
                          effectiveLabelPos.endsWith('center')
                            ? 'text-center'
                            : effectiveLabelPos.endsWith('right')
                              ? 'text-right'
                              : 'text-left'
                        }`}
                      >
                        {labelText}
                      </div>
                    ) : settings.labelStyle === 'pill' ? (
                      <div
                        className={`pointer-events-none absolute ${getLabelOverlayClasses(
                          effectiveLabelPos
                        )} rounded-full border border-white/15 bg-zinc-950/80 px-3 py-1 text-xs font-semibold text-zinc-50 shadow-md backdrop-blur-sm`}
                      >
                        {labelText}
                      </div>
                    ) : (
                      <div
                        className={`pointer-events-none absolute ${getLabelOverlayClasses(
                          effectiveLabelPos
                        )} text-xs font-semibold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]`}
                      >
                        {labelText}
                      </div>
                    )}
                  </>
                )}

                {/* Swap Handle */}
                {!isSplitMode && image && (
                  <div className="pointer-events-none absolute top-2 right-2 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <div
                      draggable
                      onPointerDown={(e) => e.stopPropagation()}
                      onDragStart={(e) => {
                        e.stopPropagation()
                        e.dataTransfer.setData(
                          'application/x-artbox-swap-cell',
                          String(cell.id)
                        )
                        e.dataTransfer.effectAllowed = 'move'
                      }}
                      title="Drag onto another cell to swap"
                      className="pointer-events-auto flex cursor-grab items-center gap-1 rounded-md bg-zinc-950/80 px-2 py-1 text-[10px] font-medium text-zinc-200 ring-1 ring-white/15 backdrop-blur-sm hover:bg-zinc-900"
                    >
                      <ArrowLeftRight className="h-3 w-3 text-indigo-400" />
                      Swap
                    </div>
                  </div>
                )}

                {isSelected && image && !isSplitMode && (
                  <div className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1 rounded bg-zinc-950/75 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300 ring-1 ring-white/10">
                    <Move className="h-2.5 w-2.5 text-indigo-400" />
                    {Math.round(cell.zoom * 100)}%
                  </div>
                )}
              </div>
            )
          })}

        {/* Draggable Grid Dividers */}
        {dividers.map((div) => (
          <div
            key={div.key}
            onPointerDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onBeginGesture()
              gridDividerDragRef.current = {
                key: div.key,
                orientation: div.orientation,
                boundStart: div.boundStart,
                boundSpan: div.boundSpan,
              }
            }}
            onDoubleClick={(e) => {
              e.stopPropagation()
              onResetGridSplit(div.key)
            }}
            title="Drag to resize • Double-click to reset"
            style={
              div.orientation === 'vertical'
                ? {
                    left: div.pos - 5,
                    top: div.start,
                    width: 10,
                    height: div.length,
                  }
                : {
                    left: div.start,
                    top: div.pos - 5,
                    width: div.length,
                    height: 10,
                  }
            }
            className={`group/div absolute z-20 flex items-center justify-center ${
              div.orientation === 'vertical' ? 'cursor-ew-resize' : 'cursor-ns-resize'
            }`}
          >
            <div
              className={`rounded-full bg-indigo-400/0 transition-colors group-hover/div:bg-indigo-400/90 ${
                div.orientation === 'vertical' ? 'h-full w-0.5' : 'h-0.5 w-full'
              }`}
            />
          </div>
        ))}

        {/* Split-Line Interactive Divider */}
        {settings.canvasMode === 'grid' && isSplitMode && splitRect && (
          <div
            onPointerDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onBeginGesture()
              splitDragRef.current = {
                baseX: splitRect.x,
                baseW: splitRect.width,
              }
            }}
            style={{
              left: splitRect.x + splitRect.width * settings.splitPosition,
              top: splitRect.y,
              height: splitRect.height,
            }}
            className="group/split absolute z-20 -translate-x-1/2 cursor-ew-resize px-2"
          >
            <div className="h-full w-0.5 bg-white/90 shadow-[0_0_8px_rgba(0,0,0,0.8)]" />
            <div className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-zinc-950/90 text-white shadow-lg transition-transform group-hover/split:scale-110">
              <ArrowLeftRight className="h-3.5 w-3.5" />
            </div>
          </div>
        )}

        {/* SCRAPBOOK MODE */}
        {settings.canvasMode === 'scrapbook' &&
          sortedScrapbook.map((item) => {
            const img = imagesById[item.imageId]
            if (!img) return null
            const isSel = selectedScrapbookId === item.id
            const cardW = item.width * stageSize.width
            const imgH = cardW / Math.max(0.05, img.width / img.height)
            const padSide = item.polaroid ? Math.max(6, Math.round(cardW * 0.045)) : 0
            const padBot = item.polaroid ? Math.max(18, Math.round(cardW * 0.14)) : 0
            const totalW = cardW + padSide * 2
            const totalH = imgH + padSide + padBot

            return (
              <div
                key={item.id}
                onPointerDown={(e) => {
                  e.stopPropagation()
                  onSelectScrapbook(item.id)
                  onSelectAnnotation(null)
                  onBringScrapbookToFront(item.id)
                  onBeginGesture()
                  scrapbookDragRef.current = {
                    mode: 'move',
                    id: item.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: item.x,
                    origY: item.y,
                    origWidth: item.width,
                    centerPxX: item.x * stageSize.width,
                    centerPxY: item.y * stageSize.height,
                  }
                }}
                style={{
                  left: item.x * stageSize.width,
                  top: item.y * stageSize.height,
                  width: totalW,
                  height: totalH,
                  padding: item.polaroid
                    ? `${padSide}px ${padSide}px ${padBot}px ${padSide}px`
                    : 0,
                  transform: `translate(-50%, -50%) rotate(${item.rotateDeg}deg)`,
                  zIndex: item.zIndex + 10,
                  boxShadow: item.shadow
                    ? '0 14px 34px rgba(0, 0, 0, 0.55)'
                    : undefined,
                }}
                className={`absolute cursor-move select-none ${
                  item.polaroid ? 'bg-zinc-100 rounded-[3px]' : 'rounded-md'
                } ${isSel ? 'ring-2 ring-indigo-500' : ''}`}
              >
                <img
                  src={img.url}
                  alt={img.name}
                  draggable={false}
                  className="h-full w-full object-cover pointer-events-none rounded-[2px]"
                />

                {isSel && (
                  <>
                    {/* Top Rotate Handle */}
                    <div
                      onPointerDown={(e) => {
                        e.stopPropagation()
                        onBeginGesture()
                        scrapbookDragRef.current = {
                          mode: 'rotate',
                          id: item.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: item.x,
                          origY: item.y,
                          origWidth: item.width,
                          centerPxX: item.x * stageSize.width,
                          centerPxY: item.y * stageSize.height,
                        }
                      }}
                      title="Drag to rotate"
                      className="absolute -top-7 left-1/2 flex h-5 w-5 -translate-x-1/2 cursor-grab items-center justify-center rounded-full bg-indigo-600 text-white shadow ring-1 ring-white/40"
                    >
                      <RotateCw className="h-3 w-3" />
                    </div>
                    {/* Bottom-Right Resize Handle */}
                    <div
                      onPointerDown={(e) => {
                        e.stopPropagation()
                        onBeginGesture()
                        scrapbookDragRef.current = {
                          mode: 'resize',
                          id: item.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: item.x,
                          origY: item.y,
                          origWidth: item.width,
                          centerPxX: item.x * stageSize.width,
                          centerPxY: item.y * stageSize.height,
                        }
                      }}
                      title="Drag to resize"
                      className="absolute -right-2 -bottom-2 h-4 w-4 cursor-nwse-resize rounded-sm border border-white bg-indigo-600 shadow"
                    />
                  </>
                )}
              </div>
            )
          })}

        {/* FLOATING TEXT ANNOTATIONS */}
        {textAnnotations.map((txt) => {
          const isSel =
            selectedAnnotation?.kind === 'text' && selectedAnnotation.id === txt.id
          const fontClass =
            txt.fontFamily === 'serif'
              ? 'font-serif'
              : txt.fontFamily === 'mono'
                ? 'font-mono'
                : 'font-sans'
          return (
            <div
              key={txt.id}
              onPointerDown={(e) => {
                e.stopPropagation()
                onSelectAnnotation({ kind: 'text', id: txt.id })
                onBeginGesture()
                annotationDragRef.current = {
                  kind: 'text',
                  id: txt.id,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: txt.x,
                  origY: txt.y,
                }
              }}
              style={{
                left: txt.x * stageSize.width,
                top: txt.y * stageSize.height,
                fontSize: Math.max(11, Math.round(txt.fontSize * scaleFactor)),
                color: txt.color,
                textShadow: txt.shadow
                  ? '0 2px 10px rgba(0, 0, 0, 0.85)'
                  : undefined,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute z-30 cursor-move whitespace-nowrap px-2 py-0.5 font-semibold ${fontClass} ${
                isSel ? 'rounded ring-1 ring-indigo-400 bg-indigo-500/10' : ''
              }`}
            >
              {txt.text || 'Text'}
            </div>
          )
        })}

        {/* VECTOR CALLOUT ARROWS */}
        {arrowAnnotations.length > 0 && (
          <svg
            width={stageSize.width}
            height={stageSize.height}
            className="pointer-events-none absolute inset-0 z-30"
          >
            {arrowAnnotations.map((arr) => {
              const x1 = arr.x1 * stageSize.width
              const y1 = arr.y1 * stageSize.height
              const x2 = arr.x2 * stageSize.width
              const y2 = arr.y2 * stageSize.height
              const strokeW = Math.max(2, arr.thickness * scaleFactor)
              const angle = Math.atan2(y2 - y1, x2 - x1)
              const headLen = Math.max(10, strokeW * 3.5)
              const ax1 = x2 - headLen * Math.cos(angle - Math.PI / 6)
              const ay1 = y2 - headLen * Math.sin(angle - Math.PI / 6)
              const ax2 = x2 - headLen * Math.cos(angle + Math.PI / 6)
              const ay2 = y2 - headLen * Math.sin(angle + Math.PI / 6)
              const isSel =
                selectedAnnotation?.kind === 'arrow' &&
                selectedAnnotation.id === arr.id

              return (
                <g key={arr.id}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={arr.color}
                    strokeWidth={strokeW}
                    strokeLinecap="round"
                    className="pointer-events-auto cursor-pointer"
                    onPointerDown={(e) => {
                      e.stopPropagation()
                      onSelectAnnotation({ kind: 'arrow', id: arr.id })
                    }}
                  />
                  <polygon
                    points={`${x2},${y2} ${ax1},${ay1} ${ax2},${ay2}`}
                    fill={arr.color}
                    className="pointer-events-auto cursor-pointer"
                    onPointerDown={(e) => {
                      e.stopPropagation()
                      onSelectAnnotation({ kind: 'arrow', id: arr.id })
                    }}
                  />
                  {isSel && (
                    <>
                      <circle
                        cx={x1}
                        cy={y1}
                        r={6}
                        fill="#4f46e5"
                        stroke="#ffffff"
                        strokeWidth={1.5}
                        className="pointer-events-auto cursor-grab"
                        onPointerDown={(e) => {
                          e.stopPropagation()
                          onBeginGesture()
                          annotationDragRef.current = {
                            kind: 'arrow-p1',
                            id: arr.id,
                          }
                        }}
                      />
                      <circle
                        cx={x2}
                        cy={y2}
                        r={6}
                        fill="#4f46e5"
                        stroke="#ffffff"
                        strokeWidth={1.5}
                        className="pointer-events-auto cursor-grab"
                        onPointerDown={(e) => {
                          e.stopPropagation()
                          onBeginGesture()
                          annotationDragRef.current = {
                            kind: 'arrow-p2',
                            id: arr.id,
                          }
                        }}
                      />
                    </>
                  )}
                </g>
              )
            })}
          </svg>
        )}
      </div>
    </div>
  )
}

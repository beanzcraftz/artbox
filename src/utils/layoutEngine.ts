import type {
  AspectRatioPreset,
  CellRect,
  CellState,
  CollageSettings,
  ExportScale,
  GridDivider,
  ImportedImage,
  LayoutId,
} from '../types/artbox'

export const MAX_EXPORT_EDGE_PX = 8192
export const MAX_MOBILE_EXPORT_EDGE_PX = 4096

export function isMobileOrIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  if (/iPad|iPhone|iPod|Android/i.test(ua)) return true
  // iPadOS 13+ reports Macintosh in UA with maxTouchPoints > 1
  if (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) {
    return true
  }
  return false
}

export function getMaxExportEdgePx(): number {
  return isMobileOrIosDevice() ? MAX_MOBILE_EXPORT_EDGE_PX : MAX_EXPORT_EDGE_PX
}

export type LayoutCategory = '2-up' | '3-up' | '4+'

export interface LayoutMeta {
  id: LayoutId
  name: string
  shortName: string
  category: LayoutCategory
  cellCount: number
  description: string
}

export const LAYOUT_OPTIONS: LayoutMeta[] = [
  {
    id: '2up-horizontal',
    name: '2-Up Side-by-Side',
    shortName: '2-Up H',
    category: '2-up',
    cellCount: 2,
    description: 'Classic left/right Before & After',
  },
  {
    id: '2up-vertical',
    name: '2-Up Stacked',
    shortName: '2-Up V',
    category: '2-up',
    cellCount: 2,
    description: 'Top/bottom vertical comparison',
  },
  {
    id: 'split-overlay',
    name: 'Split-Line Overlay',
    shortName: 'Split',
    category: '2-up',
    cellCount: 2,
    description: 'Single frame with adjustable Before/After divider',
  },
  {
    id: '3up-rows',
    name: '3-Up Stack',
    shortName: '3-Up Row',
    category: '3-up',
    cellCount: 3,
    description: '3 equal-height full-width horizontal rows',
  },
  {
    id: '3up-top-hero',
    name: '3-Up Top Hero',
    shortName: '3-Up Top',
    category: '3-up',
    cellCount: 3,
    description: '1 full-width hero on top + 2 side-by-side below',
  },
  {
    id: '3up-bottom-hero',
    name: '3-Up Bottom Hero',
    shortName: '3-Up Bot',
    category: '3-up',
    cellCount: 3,
    description: '2 side-by-side on top + 1 full-width hero below',
  },
  {
    id: '3up-columns',
    name: '3-Up Columns',
    shortName: '3-Up Col',
    category: '3-up',
    cellCount: 3,
    description: 'Three equal progression columns',
  },
  {
    id: '3up-featured',
    name: '3-Up Hero Left',
    shortName: '3-Up Hero',
    category: '3-up',
    cellCount: 3,
    description: '1 large left primary + 2 stacked right frames',
  },
  {
    id: '3up-featured-right',
    name: '3-Up Hero Right',
    shortName: '3-Up Hero R',
    category: '3-up',
    cellCount: 3,
    description: '2 stacked left frames + 1 large right primary',
  },
  {
    id: '4up-grid',
    name: '4-Up Grid (2x2)',
    shortName: '4-Up 2x2',
    category: '4+',
    cellCount: 4,
    description: 'Four-panel quadrant comparison',
  },
  {
    id: '4up-rows',
    name: '4-Up Stack',
    shortName: '4-Up Row',
    category: '4+',
    cellCount: 4,
    description: '4 equal full-width horizontal rows',
  },
  {
    id: '4up-top-hero',
    name: '4-Up Top Hero',
    shortName: '4-Up Top',
    category: '4+',
    cellCount: 4,
    description: '1 full-width hero on top + 3 equal below',
  },
  {
    id: '5up-masonry',
    name: '5-Up Masonry',
    shortName: '5-Up Mas',
    category: '4+',
    cellCount: 5,
    description: '2 stacked left + 3 stacked right photo dump',
  },
  {
    id: '6up-grid',
    name: '6-Up Grid (3x2)',
    shortName: '6-Up 3x2',
    category: '4+',
    cellCount: 6,
    description: '3 columns × 2 rows for 6 landscape photos',
  },
  {
    id: '6up-asym',
    name: '6-Up Asymmetric',
    shortName: '6-Up Asym',
    category: '4+',
    cellCount: 6,
    description: 'Hero + 2 side-stacked on top, 3 across bottom',
  },
  {
    id: '8up-grid',
    name: '8-Up Grid (4x2)',
    shortName: '8-Up 4x2',
    category: '4+',
    cellCount: 8,
    description: '4 columns × 2 rows photo dump',
  },
  {
    id: '9up-grid',
    name: '9-Up Grid (3x3)',
    shortName: '9-Up 3x3',
    category: '4+',
    cellCount: 9,
    description: 'Classic 3×3 nine-photo grid',
  },
]

export function getLayoutCellCount(layout: LayoutId): number {
  return LAYOUT_OPTIONS.find((item) => item.id === layout)?.cellCount ?? 2
}

export interface AutoRatioContext {
  settings: Pick<CollageSettings, 'layout' | 'margin' | 'gutter'>
  cells: CellState[]
  imagesById: Record<string, ImportedImage>
}

function getCellImageRatio(
  cellIndex: number,
  cells: CellState[],
  imagesById: Record<string, ImportedImage>,
  fallbackRatio: number
): number {
  const imgId = cells[cellIndex]?.imageId
  if (
    imgId &&
    imagesById[imgId] &&
    imagesById[imgId].width > 0 &&
    imagesById[imgId].height > 0
  ) {
    return imagesById[imgId].width / imagesById[imgId].height
  }
  return fallbackRatio
}

export function computeAutoAspectRatio(ctx: AutoRatioContext): number {
  const { settings, cells, imagesById } = ctx
  const cellCount = getLayoutCellCount(settings.layout)
  const activeImages = cells
    .slice(0, cellCount)
    .map((c) => (c.imageId ? imagesById[c.imageId] : undefined))
    .filter(
      (img): img is ImportedImage =>
        Boolean(img && img.width > 0 && img.height > 0)
    )

  const allImages =
    activeImages.length > 0 ? activeImages : Object.values(imagesById)

  const fallbackRatio =
    allImages.length > 0
      ? allImages.reduce((sum, img) => sum + img.width / img.height, 0) /
        allImages.length
      : 16 / 9

  const r = (idx: number) =>
    getCellImageRatio(idx, cells, imagesById, fallbackRatio)

  let innerRatio = fallbackRatio
  let cols = 1
  let rows = 1

  switch (settings.layout) {
    case '2up-horizontal':
      cols = 2
      rows = 1
      innerRatio = r(0) + r(1)
      break
    case '2up-vertical':
      cols = 1
      rows = 2
      innerRatio = 1 / (1 / r(0) + 1 / r(1))
      break
    case '3up-columns':
      cols = 3
      rows = 1
      innerRatio = r(0) + r(1) + r(2)
      break
    case '3up-rows':
      cols = 1
      rows = 3
      innerRatio = 1 / (1 / r(0) + 1 / r(1) + 1 / r(2))
      break
    case '3up-top-hero': {
      cols = 2
      rows = 2
      innerRatio = 1 / (1 / r(0) + 1 / (r(1) + r(2)))
      break
    }
    case '3up-bottom-hero': {
      cols = 2
      rows = 2
      innerRatio = 1 / (1 / (r(0) + r(1)) + 1 / r(2))
      break
    }
    case '3up-featured': {
      cols = 2
      rows = 2
      const hLeft = 0.58 / r(0)
      const hRight = 0.42 * (1 / r(1) + 1 / r(2))
      innerRatio = 1 / ((hLeft + hRight) / 2)
      break
    }
    case '3up-featured-right': {
      cols = 2
      rows = 2
      const hLeft = 0.42 * (1 / r(0) + 1 / r(1))
      const hRight = 0.58 / r(2)
      innerRatio = 1 / ((hLeft + hRight) / 2)
      break
    }
    case '4up-grid': {
      cols = 2
      rows = 2
      innerRatio = (r(0) + r(1) + r(2) + r(3)) / 4
      break
    }
    case '4up-rows':
      cols = 1
      rows = 4
      innerRatio = 1 / (1 / r(0) + 1 / r(1) + 1 / r(2) + 1 / r(3))
      break
    case '4up-top-hero': {
      cols = 3
      rows = 2
      innerRatio = 1 / (1 / r(0) + 1 / (r(1) + r(2) + r(3)))
      break
    }
    case '5up-masonry': {
      cols = 2
      rows = 3
      innerRatio = fallbackRatio * 0.9
      break
    }
    case '6up-grid': {
      cols = 3
      rows = 2
      const avg = (r(0) + r(1) + r(2) + r(3) + r(4) + r(5)) / 6
      innerRatio = (3 / 2) * avg
      break
    }
    case '6up-asym': {
      cols = 3
      rows = 3
      innerRatio = fallbackRatio * 1.15
      break
    }
    case '8up-grid': {
      cols = 4
      rows = 2
      innerRatio = 2 * fallbackRatio
      break
    }
    case '9up-grid': {
      cols = 3
      rows = 3
      innerRatio = fallbackRatio
      break
    }
    case 'split-overlay':
      cols = 1
      rows = 1
      innerRatio = r(0)
      break
  }

  const refEdge = 1920
  const padX = settings.margin * 2 + Math.max(0, cols - 1) * settings.gutter
  const padY = settings.margin * 2 + Math.max(0, rows - 1) * settings.gutter

  let finalRatio: number
  if (innerRatio >= 1) {
    const innerW = Math.max(100, refEdge - padX)
    const innerH = innerW / innerRatio
    finalRatio = refEdge / (innerH + padY)
  } else {
    const innerH = Math.max(100, refEdge - padY)
    const innerW = innerH * innerRatio
    finalRatio = (innerW + padX) / refEdge
  }

  return Math.min(4.5, Math.max(0.22, finalRatio))
}

export function getAspectRatioNumeric(
  preset: AspectRatioPreset,
  autoCtx?: AutoRatioContext
): number {
  switch (preset) {
    case '16:9':
      return 16 / 9
    case '3:2':
      return 3 / 2
    case '4:3':
      return 4 / 3
    case '1:1':
      return 1
    case '4:5':
      return 4 / 5
    case '3:4':
      return 3 / 4
    case '2:3':
      return 2 / 3
    case '9:16':
      return 9 / 16
    case '21:9':
      return 21 / 9
    case '3:1':
      return 3
    case 'auto':
      if (autoCtx) {
        return computeAutoAspectRatio(autoCtx)
      }
      return 16 / 9
  }
}

export function computeCanvasDimensions(
  aspectRatio: AspectRatioPreset,
  scale: ExportScale,
  loadedImages: ImportedImage[],
  autoCtx?: AutoRatioContext
): { width: number; height: number } {
  const ratio = getAspectRatioNumeric(aspectRatio, autoCtx)

  const maxEdge = getMaxExportEdgePx()
  let targetLongEdge = 1920
  if (scale === '2x') {
    targetLongEdge = 3840
  } else if (scale === 'max') {
    const maxSourceEdge = loadedImages.reduce(
      (max, img) => Math.max(max, img.width, img.height),
      2400
    )
    targetLongEdge = Math.min(maxEdge, Math.max(1920, maxSourceEdge))
  }

  targetLongEdge = Math.min(maxEdge, targetLongEdge)

  let width: number
  let height: number
  if (ratio >= 1) {
    width = targetLongEdge
    height = Math.round(targetLongEdge / ratio)
  } else {
    height = targetLongEdge
    width = Math.round(targetLongEdge * ratio)
  }

  return {
    width: Math.max(1, width),
    height: Math.max(1, height),
  }
}

function getSplit(
  splits: Record<string, number>,
  key: string,
  defaultValue: number
): number {
  const val = splits[key]
  if (typeof val === 'number' && Number.isFinite(val)) {
    return Math.min(0.85, Math.max(0.15, val))
  }
  return defaultValue
}

function getTwoSplits(
  splits: Record<string, number>,
  key1: string,
  key2: string,
  def1 = 1 / 3,
  def2 = 2 / 3
): [number, number] {
  const s1 = Math.min(0.75, Math.max(0.15, splits[key1] ?? def1))
  const s2 = Math.min(0.85, Math.max(s1 + 0.12, splits[key2] ?? def2))
  return [s1, s2]
}

export function computeCellRects(
  layout: LayoutId,
  canvasWidth: number,
  canvasHeight: number,
  margin: number,
  gutter: number,
  headerHeight = 0,
  gridSplits: Record<string, number> = {}
): CellRect[] {
  const innerX = margin
  const innerY = margin + headerHeight
  const innerW = Math.max(1, canvasWidth - margin * 2)
  const innerH = Math.max(1, canvasHeight - margin * 2 - headerHeight)

  switch (layout) {
    case '2up-horizontal': {
      const r = getSplit(gridSplits, 'col1', 0.5)
      const w0 = Math.max(1, (innerW - gutter) * r)
      const w1 = Math.max(1, innerW - gutter - w0)
      return [
        { id: 0, x: innerX, y: innerY, width: w0, height: innerH, sharedEdges: { right: true } },
        { id: 1, x: innerX + w0 + gutter, y: innerY, width: w1, height: innerH, sharedEdges: { left: true } },
      ]
    }
    case '2up-vertical': {
      const r = getSplit(gridSplits, 'row1', 0.5)
      const h0 = Math.max(1, (innerH - gutter) * r)
      const h1 = Math.max(1, innerH - gutter - h0)
      return [
        { id: 0, x: innerX, y: innerY, width: innerW, height: h0, sharedEdges: { bottom: true } },
        { id: 1, x: innerX, y: innerY + h0 + gutter, width: innerW, height: h1, sharedEdges: { top: true } },
      ]
    }
    case '3up-columns': {
      const [s1, s2] = getTwoSplits(gridSplits, 'col1', 'col2')
      const avail = Math.max(3, innerW - gutter * 2)
      const w0 = avail * s1
      const w1 = avail * (s2 - s1)
      const w2 = avail * (1 - s2)
      return [
        { id: 0, x: innerX, y: innerY, width: w0, height: innerH, sharedEdges: { right: true } },
        { id: 1, x: innerX + w0 + gutter, y: innerY, width: w1, height: innerH, sharedEdges: { left: true, right: true } },
        { id: 2, x: innerX + w0 + w1 + gutter * 2, y: innerY, width: w2, height: innerH, sharedEdges: { left: true } },
      ]
    }
    case '3up-rows': {
      const [s1, s2] = getTwoSplits(gridSplits, 'row1', 'row2')
      const avail = Math.max(3, innerH - gutter * 2)
      const h0 = avail * s1
      const h1 = avail * (s2 - s1)
      const h2 = avail * (1 - s2)
      return [
        { id: 0, x: innerX, y: innerY, width: innerW, height: h0, sharedEdges: { bottom: true } },
        { id: 1, x: innerX, y: innerY + h0 + gutter, width: innerW, height: h1, sharedEdges: { top: true, bottom: true } },
        { id: 2, x: innerX, y: innerY + h0 + h1 + gutter * 2, width: innerW, height: h2, sharedEdges: { top: true } },
      ]
    }
    case '3up-top-hero': {
      const ry = getSplit(gridSplits, 'row1', 0.55)
      const rx = getSplit(gridSplits, 'col1', 0.5)
      const topH = Math.max(1, (innerH - gutter) * ry)
      const botH = Math.max(1, innerH - gutter - topH)
      const botW0 = Math.max(1, (innerW - gutter) * rx)
      const botW1 = Math.max(1, innerW - gutter - botW0)
      return [
        { id: 0, x: innerX, y: innerY, width: innerW, height: topH, sharedEdges: { bottom: true } },
        { id: 1, x: innerX, y: innerY + topH + gutter, width: botW0, height: botH, sharedEdges: { top: true, right: true } },
        { id: 2, x: innerX + botW0 + gutter, y: innerY + topH + gutter, width: botW1, height: botH, sharedEdges: { top: true, left: true } },
      ]
    }
    case '3up-bottom-hero': {
      const ry = getSplit(gridSplits, 'row1', 0.45)
      const rx = getSplit(gridSplits, 'col1', 0.5)
      const topH = Math.max(1, (innerH - gutter) * ry)
      const botH = Math.max(1, innerH - gutter - topH)
      const topW0 = Math.max(1, (innerW - gutter) * rx)
      const topW1 = Math.max(1, innerW - gutter - topW0)
      return [
        { id: 0, x: innerX, y: innerY, width: topW0, height: topH, sharedEdges: { bottom: true, right: true } },
        { id: 1, x: innerX + topW0 + gutter, y: innerY, width: topW1, height: topH, sharedEdges: { bottom: true, left: true } },
        { id: 2, x: innerX, y: innerY + topH + gutter, width: innerW, height: botH, sharedEdges: { top: true } },
      ]
    }
    case '3up-featured': {
      const rx = getSplit(gridSplits, 'col1', 0.58)
      const ry = getSplit(gridSplits, 'row1', 0.5)
      const leftW = Math.max(1, (innerW - gutter) * rx)
      const rightW = Math.max(1, innerW - gutter - leftW)
      const rightH0 = Math.max(1, (innerH - gutter) * ry)
      const rightH1 = Math.max(1, innerH - gutter - rightH0)
      return [
        { id: 0, x: innerX, y: innerY, width: leftW, height: innerH, sharedEdges: { right: true } },
        { id: 1, x: innerX + leftW + gutter, y: innerY, width: rightW, height: rightH0, sharedEdges: { left: true, bottom: true } },
        { id: 2, x: innerX + leftW + gutter, y: innerY + rightH0 + gutter, width: rightW, height: rightH1, sharedEdges: { left: true, top: true } },
      ]
    }
    case '3up-featured-right': {
      const rx = getSplit(gridSplits, 'col1', 0.42)
      const ry = getSplit(gridSplits, 'row1', 0.5)
      const leftW = Math.max(1, (innerW - gutter) * rx)
      const rightW = Math.max(1, innerW - gutter - leftW)
      const leftH0 = Math.max(1, (innerH - gutter) * ry)
      const leftH1 = Math.max(1, innerH - gutter - leftH0)
      return [
        { id: 0, x: innerX, y: innerY, width: leftW, height: leftH0, sharedEdges: { right: true, bottom: true } },
        { id: 1, x: innerX, y: innerY + leftH0 + gutter, width: leftW, height: leftH1, sharedEdges: { right: true, top: true } },
        { id: 2, x: innerX + leftW + gutter, y: innerY, width: rightW, height: innerH, sharedEdges: { left: true } },
      ]
    }
    case '4up-grid': {
      const rx = getSplit(gridSplits, 'col1', 0.5)
      const ry = getSplit(gridSplits, 'row1', 0.5)
      const w0 = Math.max(1, (innerW - gutter) * rx)
      const w1 = Math.max(1, innerW - gutter - w0)
      const h0 = Math.max(1, (innerH - gutter) * ry)
      const h1 = Math.max(1, innerH - gutter - h0)
      return [
        { id: 0, x: innerX, y: innerY, width: w0, height: h0, sharedEdges: { right: true, bottom: true } },
        { id: 1, x: innerX + w0 + gutter, y: innerY, width: w1, height: h0, sharedEdges: { left: true, bottom: true } },
        { id: 2, x: innerX, y: innerY + h0 + gutter, width: w0, height: h1, sharedEdges: { right: true, top: true } },
        { id: 3, x: innerX + w0 + gutter, y: innerY + h0 + gutter, width: w1, height: h1, sharedEdges: { left: true, top: true } },
      ]
    }
    case '4up-rows': {
      const cellH = Math.max(1, (innerH - gutter * 3) / 4)
      return [
        { id: 0, x: innerX, y: innerY, width: innerW, height: cellH, sharedEdges: { bottom: true } },
        { id: 1, x: innerX, y: innerY + cellH + gutter, width: innerW, height: cellH, sharedEdges: { top: true, bottom: true } },
        { id: 2, x: innerX, y: innerY + (cellH + gutter) * 2, width: innerW, height: cellH, sharedEdges: { top: true, bottom: true } },
        { id: 3, x: innerX, y: innerY + (cellH + gutter) * 3, width: innerW, height: cellH, sharedEdges: { top: true } },
      ]
    }
    case '4up-top-hero': {
      const ry = getSplit(gridSplits, 'row1', 0.55)
      const topH = Math.max(1, (innerH - gutter) * ry)
      const botH = Math.max(1, innerH - gutter - topH)
      const [s1, s2] = getTwoSplits(gridSplits, 'col1', 'col2')
      const avail = Math.max(3, innerW - gutter * 2)
      const w0 = avail * s1
      const w1 = avail * (s2 - s1)
      const w2 = avail * (1 - s2)
      return [
        { id: 0, x: innerX, y: innerY, width: innerW, height: topH, sharedEdges: { bottom: true } },
        { id: 1, x: innerX, y: innerY + topH + gutter, width: w0, height: botH, sharedEdges: { top: true, right: true } },
        { id: 2, x: innerX + w0 + gutter, y: innerY + topH + gutter, width: w1, height: botH, sharedEdges: { top: true, left: true, right: true } },
        { id: 3, x: innerX + w0 + w1 + gutter * 2, y: innerY + topH + gutter, width: w2, height: botH, sharedEdges: { top: true, left: true } },
      ]
    }
    case '5up-masonry': {
      const rx = getSplit(gridSplits, 'col1', 0.5)
      const leftW = Math.max(1, (innerW - gutter) * rx)
      const rightW = Math.max(1, innerW - gutter - leftW)
      const leftH = Math.max(1, (innerH - gutter) / 2)
      const rightH = Math.max(1, (innerH - gutter * 2) / 3)
      return [
        { id: 0, x: innerX, y: innerY, width: leftW, height: leftH, sharedEdges: { right: true, bottom: true } },
        { id: 1, x: innerX, y: innerY + leftH + gutter, width: leftW, height: leftH, sharedEdges: { right: true, top: true } },
        { id: 2, x: innerX + leftW + gutter, y: innerY, width: rightW, height: rightH, sharedEdges: { left: true, bottom: true } },
        { id: 3, x: innerX + leftW + gutter, y: innerY + rightH + gutter, width: rightW, height: rightH, sharedEdges: { left: true, top: true, bottom: true } },
        { id: 4, x: innerX + leftW + gutter, y: innerY + (rightH + gutter) * 2, width: rightW, height: rightH, sharedEdges: { left: true, top: true } },
      ]
    }
    case '6up-grid': {
      const [s1, s2] = getTwoSplits(gridSplits, 'col1', 'col2')
      const ry = getSplit(gridSplits, 'row1', 0.5)
      const availW = Math.max(3, innerW - gutter * 2)
      const w0 = availW * s1
      const w1 = availW * (s2 - s1)
      const w2 = availW * (1 - s2)
      const h0 = Math.max(1, (innerH - gutter) * ry)
      const h1 = Math.max(1, innerH - gutter - h0)
      return [
        { id: 0, x: innerX, y: innerY, width: w0, height: h0, sharedEdges: { right: true, bottom: true } },
        { id: 1, x: innerX + w0 + gutter, y: innerY, width: w1, height: h0, sharedEdges: { left: true, right: true, bottom: true } },
        { id: 2, x: innerX + w0 + w1 + gutter * 2, y: innerY, width: w2, height: h0, sharedEdges: { left: true, bottom: true } },
        { id: 3, x: innerX, y: innerY + h0 + gutter, width: w0, height: h1, sharedEdges: { right: true, top: true } },
        { id: 4, x: innerX + w0 + gutter, y: innerY + h0 + gutter, width: w1, height: h1, sharedEdges: { left: true, right: true, top: true } },
        { id: 5, x: innerX + w0 + w1 + gutter * 2, y: innerY + h0 + gutter, width: w2, height: h1, sharedEdges: { left: true, top: true } },
      ]
    }
    case '6up-asym': {
      const ry = getSplit(gridSplits, 'row1', 0.58)
      const rx = getSplit(gridSplits, 'col1', 0.62)
      const topH = Math.max(1, (innerH - gutter) * ry)
      const botH = Math.max(1, innerH - gutter - topH)
      const heroW = Math.max(1, (innerW - gutter) * rx)
      const sideW = Math.max(1, innerW - gutter - heroW)
      const sideH = Math.max(1, (topH - gutter) / 2)
      const botW = Math.max(1, (innerW - gutter * 2) / 3)
      return [
        { id: 0, x: innerX, y: innerY, width: heroW, height: topH, sharedEdges: { right: true, bottom: true } },
        { id: 1, x: innerX + heroW + gutter, y: innerY, width: sideW, height: sideH, sharedEdges: { left: true, bottom: true } },
        { id: 2, x: innerX + heroW + gutter, y: innerY + sideH + gutter, width: sideW, height: sideH, sharedEdges: { left: true, top: true, bottom: true } },
        { id: 3, x: innerX, y: innerY + topH + gutter, width: botW, height: botH, sharedEdges: { top: true, right: true } },
        { id: 4, x: innerX + botW + gutter, y: innerY + topH + gutter, width: botW, height: botH, sharedEdges: { top: true, left: true, right: true } },
        { id: 5, x: innerX + (botW + gutter) * 2, y: innerY + topH + gutter, width: botW, height: botH, sharedEdges: { top: true, left: true } },
      ]
    }
    case '8up-grid': {
      const ry = getSplit(gridSplits, 'row1', 0.5)
      const cellW = Math.max(1, (innerW - gutter * 3) / 4)
      const h0 = Math.max(1, (innerH - gutter) * ry)
      const h1 = Math.max(1, innerH - gutter - h0)
      const rects: CellRect[] = []
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 4; col++) {
          const id = row * 4 + col
          rects.push({
            id,
            x: innerX + col * (cellW + gutter),
            y: row === 0 ? innerY : innerY + h0 + gutter,
            width: cellW,
            height: row === 0 ? h0 : h1,
            sharedEdges: {
              left: col > 0,
              right: col < 3,
              top: row > 0,
              bottom: row < 1,
            },
          })
        }
      }
      return rects
    }
    case '9up-grid': {
      const [sx1, sx2] = getTwoSplits(gridSplits, 'col1', 'col2')
      const [sy1, sy2] = getTwoSplits(gridSplits, 'row1', 'row2')
      const availW = Math.max(3, innerW - gutter * 2)
      const availH = Math.max(3, innerH - gutter * 2)
      const ws = [availW * sx1, availW * (sx2 - sx1), availW * (1 - sx2)]
      const hs = [availH * sy1, availH * (sy2 - sy1), availH * (1 - sy2)]
      const xs = [innerX, innerX + ws[0] + gutter, innerX + ws[0] + ws[1] + gutter * 2]
      const ys = [innerY, innerY + hs[0] + gutter, innerY + hs[0] + hs[1] + gutter * 2]
      const rects: CellRect[] = []
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          rects.push({
            id: row * 3 + col,
            x: xs[col],
            y: ys[row],
            width: ws[col],
            height: hs[row],
            sharedEdges: {
              left: col > 0,
              right: col < 2,
              top: row > 0,
              bottom: row < 2,
            },
          })
        }
      }
      return rects
    }
    case 'split-overlay': {
      return [
        { id: 0, x: innerX, y: innerY, width: innerW, height: innerH },
        { id: 1, x: innerX, y: innerY, width: innerW, height: innerH },
      ]
    }
  }
}

export function computeGridDividers(
  layout: LayoutId,
  canvasWidth: number,
  canvasHeight: number,
  margin: number,
  gutter: number,
  headerHeight = 0,
  gridSplits: Record<string, number> = {}
): GridDivider[] {
  const innerX = margin
  const innerY = margin + headerHeight
  const innerW = Math.max(1, canvasWidth - margin * 2)
  const innerH = Math.max(1, canvasHeight - margin * 2 - headerHeight)
  const dividers: GridDivider[] = []

  const addCol = (key: string, defaultRatio: number, startY = innerY, len = innerH, availW = innerW - gutter) => {
    const r = getSplit(gridSplits, key, defaultRatio)
    const w0 = availW * r
    dividers.push({
      key,
      orientation: 'vertical',
      pos: innerX + w0 + gutter / 2,
      start: startY,
      length: len,
      boundStart: innerX,
      boundSpan: innerW,
      defaultRatio,
    })
  }

  const addRow = (key: string, defaultRatio: number, startX = innerX, len = innerW, availH = innerH - gutter) => {
    const r = getSplit(gridSplits, key, defaultRatio)
    const h0 = availH * r
    dividers.push({
      key,
      orientation: 'horizontal',
      pos: innerY + h0 + gutter / 2,
      start: startX,
      length: len,
      boundStart: innerY,
      boundSpan: innerH,
      defaultRatio,
    })
  }

  switch (layout) {
    case '2up-horizontal':
      addCol('col1', 0.5)
      break
    case '2up-vertical':
      addRow('row1', 0.5)
      break
    case '3up-columns': {
      const [s1, s2] = getTwoSplits(gridSplits, 'col1', 'col2')
      const avail = innerW - gutter * 2
      dividers.push(
        {
          key: 'col1',
          orientation: 'vertical',
          pos: innerX + avail * s1 + gutter / 2,
          start: innerY,
          length: innerH,
          boundStart: innerX,
          boundSpan: innerW,
          defaultRatio: 1 / 3,
        },
        {
          key: 'col2',
          orientation: 'vertical',
          pos: innerX + avail * s2 + gutter * 1.5,
          start: innerY,
          length: innerH,
          boundStart: innerX,
          boundSpan: innerW,
          defaultRatio: 2 / 3,
        }
      )
      break
    }
    case '3up-rows': {
      const [s1, s2] = getTwoSplits(gridSplits, 'row1', 'row2')
      const avail = innerH - gutter * 2
      dividers.push(
        {
          key: 'row1',
          orientation: 'horizontal',
          pos: innerY + avail * s1 + gutter / 2,
          start: innerX,
          length: innerW,
          boundStart: innerY,
          boundSpan: innerH,
          defaultRatio: 1 / 3,
        },
        {
          key: 'row2',
          orientation: 'horizontal',
          pos: innerY + avail * s2 + gutter * 1.5,
          start: innerX,
          length: innerW,
          boundStart: innerY,
          boundSpan: innerH,
          defaultRatio: 2 / 3,
        }
      )
      break
    }
    case '3up-top-hero': {
      const ry = getSplit(gridSplits, 'row1', 0.55)
      const topH = (innerH - gutter) * ry
      addRow('row1', 0.55)
      addCol('col1', 0.5, innerY + topH + gutter, innerH - topH - gutter)
      break
    }
    case '3up-bottom-hero': {
      const ry = getSplit(gridSplits, 'row1', 0.45)
      const topH = (innerH - gutter) * ry
      addRow('row1', 0.45)
      addCol('col1', 0.5, innerY, topH)
      break
    }
    case '3up-featured': {
      const rx = getSplit(gridSplits, 'col1', 0.58)
      const leftW = (innerW - gutter) * rx
      addCol('col1', 0.58)
      addRow('row1', 0.5, innerX + leftW + gutter, innerW - leftW - gutter)
      break
    }
    case '3up-featured-right': {
      const rx = getSplit(gridSplits, 'col1', 0.42)
      const leftW = (innerW - gutter) * rx
      addCol('col1', 0.42)
      addRow('row1', 0.5, innerX, leftW)
      break
    }
    case '4up-grid':
    case '8up-grid':
      addCol('col1', 0.5)
      addRow('row1', 0.5)
      break
    case '5up-masonry':
      addCol('col1', 0.5)
      break
    case '6up-grid': {
      const [s1, s2] = getTwoSplits(gridSplits, 'col1', 'col2')
      const avail = innerW - gutter * 2
      dividers.push(
        {
          key: 'col1',
          orientation: 'vertical',
          pos: innerX + avail * s1 + gutter / 2,
          start: innerY,
          length: innerH,
          boundStart: innerX,
          boundSpan: innerW,
          defaultRatio: 1 / 3,
        },
        {
          key: 'col2',
          orientation: 'vertical',
          pos: innerX + avail * s2 + gutter * 1.5,
          start: innerY,
          length: innerH,
          boundStart: innerX,
          boundSpan: innerW,
          defaultRatio: 2 / 3,
        }
      )
      addRow('row1', 0.5)
      break
    }
    case '6up-asym':
      addRow('row1', 0.58)
      addCol('col1', 0.62, innerY, (innerH - gutter) * getSplit(gridSplits, 'row1', 0.58))
      break
    case '9up-grid': {
      const [sx1, sx2] = getTwoSplits(gridSplits, 'col1', 'col2')
      const [sy1, sy2] = getTwoSplits(gridSplits, 'row1', 'row2')
      const availW = innerW - gutter * 2
      const availH = innerH - gutter * 2
      dividers.push(
        {
          key: 'col1',
          orientation: 'vertical',
          pos: innerX + availW * sx1 + gutter / 2,
          start: innerY,
          length: innerH,
          boundStart: innerX,
          boundSpan: innerW,
          defaultRatio: 1 / 3,
        },
        {
          key: 'col2',
          orientation: 'vertical',
          pos: innerX + availW * sx2 + gutter * 1.5,
          start: innerY,
          length: innerH,
          boundStart: innerX,
          boundSpan: innerW,
          defaultRatio: 2 / 3,
        },
        {
          key: 'row1',
          orientation: 'horizontal',
          pos: innerY + availH * sy1 + gutter / 2,
          start: innerX,
          length: innerW,
          boundStart: innerY,
          boundSpan: innerH,
          defaultRatio: 1 / 3,
        },
        {
          key: 'row2',
          orientation: 'horizontal',
          pos: innerY + availH * sy2 + gutter * 1.5,
          start: innerX,
          length: innerW,
          boundStart: innerY,
          boundSpan: innerH,
          defaultRatio: 2 / 3,
        }
      )
      break
    }
    default:
      break
  }

  return dividers
}

/**
 * Computes base cover-fit dimensions for an image inside a cell.
 */
export function computeCoverSize(
  imgWidth: number,
  imgHeight: number,
  cellWidth: number,
  cellHeight: number
): { width: number; height: number } {
  const imgRatio = imgWidth / Math.max(1, imgHeight)
  const cellRatio = cellWidth / Math.max(1, cellHeight)

  if (imgRatio > cellRatio) {
    const height = cellHeight
    const width = height * imgRatio
    return { width, height }
  }
  const width = cellWidth
  const height = width / Math.max(0.0001, imgRatio)
  return { width, height }
}

/**
 * Computes base contain-fit dimensions for an image inside a cell (letterboxed).
 */
export function computeContainSize(
  imgWidth: number,
  imgHeight: number,
  cellWidth: number,
  cellHeight: number
): { width: number; height: number } {
  const imgRatio = imgWidth / Math.max(1, imgHeight)
  const cellRatio = cellWidth / Math.max(1, cellHeight)

  if (imgRatio > cellRatio) {
    const width = cellWidth
    const height = width / Math.max(0.0001, imgRatio)
    return { width, height }
  }
  const height = cellHeight
  const width = height * imgRatio
  return { width, height }
}

/**
 * Computes minimum zoom and clamped (panX, panY) so that in 'cover' mode
 * the rotated+scaled image always completely fills the cell with zero gaps.
 */
export function clampCellTransform(params: {
  panX: number
  panY: number
  zoom: number
  rotateDeg: number
  fitMode: 'cover' | 'fit'
  imgWidth: number
  imgHeight: number
  cellWidth: number
  cellHeight: number
}): { panX: number; panY: number; zoom: number; minZoom: number } {
  const {
    panX,
    panY,
    zoom,
    rotateDeg,
    fitMode,
    imgWidth,
    imgHeight,
    cellWidth,
    cellHeight,
  } = params

  if (fitMode === 'fit') {
    const clampedZoom = Math.min(5, Math.max(1, zoom))
    return {
      panX: Math.min(0.5, Math.max(-0.5, panX)),
      panY: Math.min(0.5, Math.max(-0.5, panY)),
      zoom: clampedZoom,
      minZoom: 1,
    }
  }

  const base = computeCoverSize(imgWidth, imgHeight, cellWidth, cellHeight)
  const rad = (rotateDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const absCos = Math.abs(cos)
  const absSin = Math.abs(sin)

  const halfW = cellWidth / 2
  const halfH = cellHeight / 2
  const reqHalfW = halfW * absCos + halfH * absSin
  const reqHalfH = halfW * absSin + halfH * absCos

  const minZoom = Math.max(
    1,
    (2 * reqHalfW) / Math.max(1, base.width),
    (2 * reqHalfH) / Math.max(1, base.height)
  )

  const clampedZoom = Math.min(5, Math.max(minZoom, zoom))
  const scaledHalfW = (base.width * clampedZoom) / 2
  const scaledHalfH = (base.height * clampedZoom) / 2

  const slackX = Math.max(0, scaledHalfW - reqHalfW)
  const slackY = Math.max(0, scaledHalfH - reqHalfH)

  const dx = panX * cellWidth
  const dy = panY * cellHeight

  const localX = dx * cos + dy * sin
  const localY = -dx * sin + dy * cos

  const clampedLocalX = Math.min(slackX, Math.max(-slackX, localX))
  const clampedLocalY = Math.min(slackY, Math.max(-slackY, localY))

  const clampedDx = clampedLocalX * cos - clampedLocalY * sin
  const clampedDy = clampedLocalX * sin + clampedLocalY * cos

  return {
    panX: cellWidth > 0 ? clampedDx / cellWidth : 0,
    panY: cellHeight > 0 ? clampedDy / cellHeight : 0,
    zoom: clampedZoom,
    minZoom,
  }
}

export function getHeaderHeightPx(
  headerEnabled: boolean,
  headerTitle: string,
  headerSubtitle: string,
  scaleFactor: number
): number {
  if (!headerEnabled) return 0
  const hasTitle = headerTitle.trim().length > 0
  const hasSub = headerSubtitle.trim().length > 0
  if (!hasTitle && !hasSub) return 0
  if (hasTitle && hasSub) return Math.round(92 * scaleFactor)
  return Math.round(58 * scaleFactor)
}

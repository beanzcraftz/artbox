import type {
  CollageDocumentState,
  CollageSettings,
  ImportedImage,
  LayoutId,
} from '../types/artbox'
import {
  clampCellTransform,
  computeCanvasDimensions,
  computeCellRects,
  getLayoutCellCount,
} from './layoutEngine'

const SAMPLE_SIZE = 128

interface SampledImageStats {
  gray: Float32Array
  meanLum: number
  stdContrast: number
}

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to load image for Beautify'))
    img.src = url
  })
}

async function sampleGrayscaleStats(url: string): Promise<SampledImageStats> {
  const img = await loadHtmlImage(url)
  const canvas = document.createElement('canvas')
  canvas.width = SAMPLE_SIZE
  canvas.height = SAMPLE_SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return { gray: new Float32Array(SAMPLE_SIZE * SAMPLE_SIZE), meanLum: 128, stdContrast: 45 }
  }

  // Center-crop cover into SAMPLE_SIZE x SAMPLE_SIZE
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight)
  let sx = 0
  let sy = 0
  let sw = img.naturalWidth
  let sh = img.naturalHeight
  if (imgRatio > 1) {
    sw = img.naturalHeight
    sx = (img.naturalWidth - sw) / 2
  } else if (imgRatio < 1) {
    sh = img.naturalWidth
    sy = (img.naturalHeight - sh) / 2
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE)

  const { data } = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE)
  const n = SAMPLE_SIZE * SAMPLE_SIZE
  const gray = new Float32Array(n)
  let sum = 0
  for (let i = 0; i < n; i++) {
    const p = i * 4
    const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]
    gray[i] = lum
    sum += lum
  }
  const meanLum = sum / n

  let varSum = 0
  for (let i = 0; i < n; i++) {
    const d = gray[i] - meanLum
    varSum += d * d
  }
  const stdContrast = Math.sqrt(varSum / n)

  return { gray, meanLum, stdContrast }
}

/**
 * Fast Normalized Cross-Correlation over a central window to detect shared-scene shift.
 */
function findBestNccOffset(
  ref: SampledImageStats,
  target: SampledImageStats
): { dx: number; dy: number; score: number } {
  const maxShift = 18
  const margin = maxShift + 4
  let bestScore = -1
  let bestDx = 0
  let bestDy = 0

  const computeNcc = (dx: number, dy: number): number => {
    let sumRef = 0
    let sumTgt = 0
    let count = 0
    for (let y = margin; y < SAMPLE_SIZE - margin; y += 2) {
      const rowRef = y * SAMPLE_SIZE
      const rowTgt = (y + dy) * SAMPLE_SIZE
      for (let x = margin; x < SAMPLE_SIZE - margin; x += 2) {
        sumRef += ref.gray[rowRef + x]
        sumTgt += target.gray[rowTgt + x + dx]
        count++
      }
    }
    if (count === 0) return -1
    const meanR = sumRef / count
    const meanT = sumTgt / count

    let num = 0
    let denR = 0
    let denT = 0
    for (let y = margin; y < SAMPLE_SIZE - margin; y += 2) {
      const rowRef = y * SAMPLE_SIZE
      const rowTgt = (y + dy) * SAMPLE_SIZE
      for (let x = margin; x < SAMPLE_SIZE - margin; x += 2) {
        const vr = ref.gray[rowRef + x] - meanR
        const vt = target.gray[rowTgt + x + dx] - meanT
        num += vr * vt
        denR += vr * vr
        denT += vt * vt
      }
    }
    const den = Math.sqrt(denR * denT)
    return den > 1e-5 ? num / den : -1
  }

  // Coarse 2px search
  for (let dy = -maxShift; dy <= maxShift; dy += 2) {
    for (let dx = -maxShift; dx <= maxShift; dx += 2) {
      const score = computeNcc(dx, dy)
      if (score > bestScore) {
        bestScore = score
        bestDx = dx
        bestDy = dy
      }
    }
  }

  // 1px refinement around best coarse offset
  for (let dy = bestDy - 1; dy <= bestDy + 1; dy++) {
    for (let dx = bestDx - 1; dx <= bestDx + 1; dx++) {
      if (Math.abs(dx) > maxShift || Math.abs(dy) > maxShift) continue
      const score = computeNcc(dx, dy)
      if (score > bestScore) {
        bestScore = score
        bestDx = dx
        bestDy = dy
      }
    }
  }

  return { dx: bestDx, dy: bestDy, score: bestScore }
}

function chooseSmartLayout(images: ImportedImage[]): LayoutId {
  const count = images.length
  const landscapeCount = images.filter((img) => img.width >= img.height).length
  const mostlyLandscape = landscapeCount >= Math.ceil(count / 2)

  if (count <= 2) {
    return mostlyLandscape ? '2up-vertical' : '2up-horizontal'
  }
  if (count === 3) {
    return mostlyLandscape ? '3up-rows' : '3up-columns'
  }
  if (count === 4) {
    return '4up-grid'
  }
  return '6up-grid'
}

export async function beautifyCollage(params: {
  present: CollageDocumentState
  imagesById: Record<string, ImportedImage>
  trayImages: ImportedImage[]
}): Promise<CollageDocumentState> {
  const { present, imagesById, trayImages } = params

  const nextCells = present.cells.map((c) => ({ ...c }))

  // Gather currently assigned images, or pull from tray if <2 cells are populated
  const assignedIds = nextCells
    .map((c) => c.imageId)
    .filter((id): id is string => Boolean(id && imagesById[id]))

  if (assignedIds.length < 2 && trayImages.length > 0) {
    let trayIdx = 0
    for (let i = 0; i < nextCells.length && trayIdx < trayImages.length; i++) {
      if (!nextCells[i].imageId) {
        nextCells[i].imageId = trayImages[trayIdx].id
        trayIdx++
      }
    }
  }

  const activeImages = nextCells
    .map((c) => (c.imageId ? imagesById[c.imageId] : undefined))
    .filter((img): img is ImportedImage => Boolean(img))

  if (activeImages.length === 0) {
    return present
  }

  const smartLayout = chooseSmartLayout(activeImages)
  const activeCount = getLayoutCellCount(smartLayout)
  const hasAnyExifDate = activeImages.some((img) => Boolean(img.capturedAt))

  const nextSettings: CollageSettings = {
    ...present.settings,
    layout: smartLayout,
    aspectRatio: 'auto',
    margin: 24,
    gutter: 12,
    cornerRadius: 12,
    labelsEnabled: hasAnyExifDate ? true : present.settings.labelsEnabled,
    labelStyle: hasAnyExifDate ? 'minimal' : present.settings.labelStyle,
    labelDateFormat: hasAnyExifDate ? 'year' : present.settings.labelDateFormat,
  }

  // Sample all populated active cells
  const statsMap = new Map<number, SampledImageStats>()
  await Promise.all(
    nextCells.slice(0, activeCount).map(async (cell) => {
      if (!cell.imageId || !imagesById[cell.imageId]) return
      const stats = await sampleGrayscaleStats(imagesById[cell.imageId].url)
      statsMap.set(cell.id, stats)
    })
  )

  const statsList = Array.from(statsMap.values())
  const avgLum =
    statsList.length > 0
      ? statsList.reduce((s, st) => s + st.meanLum, 0) / statsList.length
      : 128
  const avgContrast =
    statsList.length > 0
      ? statsList.reduce((s, st) => s + st.stdContrast, 0) / statsList.length
      : 45

  const dims = computeCanvasDimensions(
    nextSettings.aspectRatio,
    '1x',
    activeImages,
    { settings: nextSettings, cells: nextCells, imagesById }
  )
  const rects = computeCellRects(
    nextSettings.layout,
    dims.width,
    dims.height,
    nextSettings.margin,
    nextSettings.gutter
  )

  const refStats = statsMap.get(0)

  for (let i = 0; i < nextCells.length; i++) {
    const cell = nextCells[i]
    const img = cell.imageId ? imagesById[cell.imageId] : undefined
    const stats = statsMap.get(i)

    if (!img || !stats) continue

    // Auto tone balancing (clamped ±15%)
    const lumRatio = avgLum / Math.max(20, stats.meanLum)
    const contrastRatio = avgContrast / Math.max(10, stats.stdContrast)
    const brightness = Math.round(
      Math.min(115, Math.max(85, 100 + (lumRatio - 1) * 45))
    )
    const contrast = Math.round(
      Math.min(115, Math.max(85, 100 + (contrastRatio - 1) * 35))
    )

    let targetPanX = 0
    let targetPanY = 0
    let targetZoom = 1

    if (i > 0 && refStats) {
      const ncc = findBestNccOffset(refStats, stats)
      if (ncc.score > 0.45 && (ncc.dx !== 0 || ncc.dy !== 0)) {
        targetPanX = -ncc.dx / SAMPLE_SIZE
        targetPanY = -ncc.dy / SAMPLE_SIZE
        targetZoom = 1.08
      }
    }

    const rect = rects[i]
    const clamped = rect
      ? clampCellTransform({
          panX: targetPanX,
          panY: targetPanY,
          zoom: targetZoom,
          rotateDeg: 0,
          fitMode: 'cover',
          imgWidth: img.width,
          imgHeight: img.height,
          cellWidth: rect.width,
          cellHeight: rect.height,
        })
      : { panX: 0, panY: 0, zoom: 1 }

    nextCells[i] = {
      ...cell,
      fitMode: 'cover',
      panX: clamped.panX,
      panY: clamped.panY,
      zoom: clamped.zoom,
      rotateDeg: 0,
      brightness,
      contrast,
      saturation: 100,
      useExifDateLabel: hasAnyExifDate && Boolean(img.capturedAt),
    }
  }

  return {
    ...present,
    settings: nextSettings,
    cells: nextCells,
  }
}

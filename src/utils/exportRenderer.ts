import type {
  ArrowAnnotation,
  CellRect,
  CellState,
  CollageSettings,
  ExportFormat,
  ExportScale,
  ImportedImage,
  LabelDateFormat,
  LabelPosition,
  LabelStyle,
  ScrapbookItem,
  TextAnnotation,
} from '../types/artbox'
import {
  computeCanvasDimensions,
  computeCellRects,
  computeContainSize,
  computeCoverSize,
  getHeaderHeightPx,
} from './layoutEngine'

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to load image for export'))
    img.src = url
  })
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2))
  ctx.beginPath()
  if (r === 0) {
    ctx.rect(x, y, width, height)
    return
  }
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + width - r, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + r)
  ctx.lineTo(x + width, y + height - r)
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  ctx.lineTo(x + r, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export function resolveCellLabelText(
  cell: CellState,
  image?: ImportedImage,
  dateFormat: LabelDateFormat = 'full'
): string {
  if (cell.useExifDateLabel && image?.capturedAt) {
    if (dateFormat === 'year') {
      const match = image.capturedAt.match(/\b(\d{4})\b/)
      return match ? match[1] : image.capturedAt
    }
    return image.capturedAt
  }
  return cell.label.trim()
}

function drawBackground(params: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  settings: CollageSettings
  format: ExportFormat | 'video'
  scaleFactor: number
  blurImgEl?: HTMLImageElement
  blurMeta?: ImportedImage
}): void {
  const { ctx, width, height, settings, format, scaleFactor, blurImgEl, blurMeta } = params

  if (settings.backgroundMode === 'transparent') {
    if (format === 'png') {
      ctx.clearRect(0, 0, width, height)
    } else {
      ctx.fillStyle = '#09090b'
      ctx.fillRect(0, 0, width, height)
    }
    return
  }

  if (settings.backgroundMode === 'gradient') {
    const rad = ((settings.bgGradientAngle - 90) * Math.PI) / 180
    const cx = width / 2
    const cy = height / 2
    const len = Math.hypot(width, height) / 2
    const grad = ctx.createLinearGradient(
      cx - Math.cos(rad) * len,
      cy - Math.sin(rad) * len,
      cx + Math.cos(rad) * len,
      cy + Math.sin(rad) * len
    )
    grad.addColorStop(0, settings.bgGradientStart)
    grad.addColorStop(1, settings.bgGradientEnd)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)
    return
  }

  if (settings.backgroundMode === 'blurred' && blurImgEl && blurMeta) {
    ctx.save()
    const cover = computeCoverSize(blurMeta.width, blurMeta.height, width, height)
    const blurPx = Math.max(2, settings.bgBlurAmount * scaleFactor)
    ctx.filter = `blur(${blurPx}px)`
    ctx.drawImage(
      blurImgEl,
      (width - cover.width * 1.1) / 2,
      (height - cover.height * 1.1) / 2,
      cover.width * 1.1,
      cover.height * 1.1
    )
    ctx.filter = 'none'
    if (settings.bgBlurTint !== 0) {
      const alpha = Math.min(0.85, Math.abs(settings.bgBlurTint) / 100)
      ctx.fillStyle =
        settings.bgBlurTint < 0
          ? `rgba(0,0,0,${alpha})`
          : `rgba(255,255,255,${alpha})`
      ctx.fillRect(0, 0, width, height)
    }
    ctx.restore()
    return
  }

  if (settings.backgroundMode === 'white') {
    ctx.fillStyle = '#ffffff'
  } else if (settings.backgroundMode === 'custom') {
    ctx.fillStyle = settings.customBackgroundColor || '#09090b'
  } else {
    ctx.fillStyle = '#09090b'
  }
  ctx.fillRect(0, 0, width, height)
}

function drawHeaderBar(
  ctx: CanvasRenderingContext2D,
  settings: CollageSettings,
  width: number,
  margin: number,
  headerHeight: number,
  scaleFactor: number
): void {
  if (headerHeight <= 0) return
  const title = settings.headerTitle.trim()
  const subtitle = settings.headerSubtitle.trim()
  const isLightBg = settings.backgroundMode === 'white'
  const titleColor = isLightBg ? '#09090b' : '#fafafa'
  const subColor = isLightBg ? '#52525b' : '#a1a1aa'

  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const centerX = width / 2
  if (title && subtitle) {
    const titleSize = Math.max(18, Math.round(34 * scaleFactor))
    const subSize = Math.max(12, Math.round(18 * scaleFactor))
    ctx.font = `700 ${titleSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
    ctx.fillStyle = titleColor
    ctx.fillText(title, centerX, margin + headerHeight * 0.34, width - margin * 2)

    ctx.font = `400 ${subSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
    ctx.fillStyle = subColor
    ctx.fillText(subtitle, centerX, margin + headerHeight * 0.72, width - margin * 2)
  } else {
    const text = title || subtitle
    const fontSize = title
      ? Math.max(18, Math.round(34 * scaleFactor))
      : Math.max(14, Math.round(22 * scaleFactor))
    ctx.font = `${title ? '700' : '500'} ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
    ctx.fillStyle = title ? titleColor : subColor
    ctx.fillText(text, centerX, margin + headerHeight * 0.45, width - margin * 2)
  }

  ctx.restore()
}

function drawCellLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  rect: { x: number; y: number; width: number; height: number },
  position: LabelPosition,
  style: LabelStyle,
  scaleFactor: number
): void {
  if (!text) return

  const fontSize = Math.max(14, Math.round(Math.min(rect.width, rect.height) * 0.036))
  ctx.save()
  ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
  ctx.textBaseline = 'middle'

  const padX = Math.round(fontSize * 0.75)
  const padY = Math.round(fontSize * 0.38)
  const inset = Math.round(14 * scaleFactor)
  const metrics = ctx.measureText(text)
  const textW = metrics.width
  const boxW = textW + padX * 2
  const boxH = fontSize + padY * 2

  let x = rect.x + inset
  if (position.endsWith('center')) {
    x = rect.x + (rect.width - boxW) / 2
  } else if (position.endsWith('right')) {
    x = rect.x + rect.width - boxW - inset
  }

  let y = rect.y + inset
  if (position.startsWith('bottom')) {
    y = rect.y + rect.height - boxH - inset
  }

  if (style === 'bar') {
    const barY = position.startsWith('bottom') ? rect.y + rect.height - boxH : rect.y
    ctx.fillStyle = 'rgba(9, 9, 11, 0.78)'
    ctx.fillRect(rect.x, barY, rect.width, boxH)
    ctx.fillStyle = '#fafafa'
    let textX = rect.x + inset
    if (position.endsWith('center')) {
      textX = rect.x + (rect.width - textW) / 2
    } else if (position.endsWith('right')) {
      textX = rect.x + rect.width - textW - inset
    }
    ctx.fillText(text, textX, barY + boxH / 2)
    ctx.restore()
    return
  }

  if (style === 'pill') {
    drawRoundedRectPath(ctx, x, y, boxW, boxH, boxH / 2)
    ctx.fillStyle = 'rgba(9, 9, 11, 0.78)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
    ctx.lineWidth = Math.max(1, scaleFactor)
    ctx.stroke()
    ctx.fillStyle = '#fafafa'
    ctx.fillText(text, x + padX, y + boxH / 2)
    ctx.restore()
    return
  }

  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)'
  ctx.shadowBlur = 8 * scaleFactor
  ctx.shadowOffsetY = 1 * scaleFactor
  ctx.fillStyle = '#ffffff'
  ctx.fillText(text, x, y + boxH / 2)
  ctx.restore()
}

function applySeamlessEdgeMask(
  cellCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sharedEdges: CellRect['sharedEdges'],
  feather: number
): void {
  if (!sharedEdges || feather <= 0) return
  cellCtx.save()
  cellCtx.globalCompositeOperation = 'destination-in'

  const maskEdge = (
    x0: number,
    y0: number,
    x1: number,
    y1: number
  ) => {
    const g = cellCtx.createLinearGradient(x0, y0, x1, y1)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,1)')
    cellCtx.fillStyle = g
    cellCtx.fillRect(0, 0, w, h)
  }

  if (sharedEdges.left) {
    const g = cellCtx.createLinearGradient(0, 0, feather, 0)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,1)')
    cellCtx.fillStyle = g
    cellCtx.fillRect(0, 0, w, h)
  }
  if (sharedEdges.right) {
    const g = cellCtx.createLinearGradient(w, 0, w - feather, 0)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,1)')
    cellCtx.fillStyle = g
    cellCtx.fillRect(0, 0, w, h)
  }
  if (sharedEdges.top) {
    const g = cellCtx.createLinearGradient(0, 0, 0, feather)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,1)')
    cellCtx.fillStyle = g
    cellCtx.fillRect(0, 0, w, h)
  }
  if (sharedEdges.bottom) {
    const g = cellCtx.createLinearGradient(0, h, 0, h - feather)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,1)')
    cellCtx.fillStyle = g
    cellCtx.fillRect(0, 0, w, h)
  }
  void maskEdge
  cellCtx.restore()
}

function drawAnnotations(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scaleFactor: number,
  textAnnotations: TextAnnotation[],
  arrowAnnotations: ArrowAnnotation[]
): void {
  for (const txt of textAnnotations) {
    const fontFamily =
      txt.fontFamily === 'serif'
        ? 'Georgia, "Times New Roman", serif'
        : txt.fontFamily === 'mono'
          ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
          : '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    const fontSize = Math.max(14, Math.round(txt.fontSize * scaleFactor))
    ctx.save()
    ctx.font = `600 ${fontSize}px ${fontFamily}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = txt.color
    if (txt.shadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)'
      ctx.shadowBlur = 10 * scaleFactor
      ctx.shadowOffsetY = 2 * scaleFactor
    }
    ctx.fillText(txt.text || 'Text', txt.x * width, txt.y * height)
    ctx.restore()
  }

  for (const arr of arrowAnnotations) {
    const x1 = arr.x1 * width
    const y1 = arr.y1 * height
    const x2 = arr.x2 * width
    const y2 = arr.y2 * height
    const strokeW = Math.max(2, arr.thickness * scaleFactor)
    const angle = Math.atan2(y2 - y1, x2 - x1)
    const headLen = Math.max(14, strokeW * 3.5)

    ctx.save()
    ctx.strokeStyle = arr.color
    ctx.fillStyle = arr.color
    ctx.lineWidth = strokeW
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(x2, y2)
    ctx.lineTo(
      x2 - headLen * Math.cos(angle - Math.PI / 6),
      y2 - headLen * Math.sin(angle - Math.PI / 6)
    )
    ctx.lineTo(
      x2 - headLen * Math.cos(angle + Math.PI / 6),
      y2 - headLen * Math.sin(angle + Math.PI / 6)
    )
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
}

function drawFrameToContext(params: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  settings: CollageSettings
  cells: CellState[]
  scrapbookItems: ScrapbookItem[]
  textAnnotations: TextAnnotation[]
  arrowAnnotations: ArrowAnnotation[]
  imagesById: Record<string, ImportedImage>
  imageElements: Map<string, HTMLImageElement>
  format: ExportFormat | 'video'
  splitOverride?: number
}): void {
  const {
    ctx,
    width,
    height,
    settings,
    cells,
    scrapbookItems,
    textAnnotations,
    arrowAnnotations,
    imagesById,
    imageElements,
    format,
    splitOverride,
  } = params

  const scaleFactor = Math.max(width, height) / 1920
  const margin = Math.round(settings.margin * scaleFactor)
  const effectiveGutter = settings.seamlessBlend ? 0 : settings.gutter
  const gutter = Math.round(effectiveGutter * scaleFactor)
  const cornerRadius = settings.seamlessBlend
    ? 0
    : Math.round(settings.cornerRadius * scaleFactor)
  const feather = settings.seamlessBlend
    ? Math.round(settings.seamlessFeather * scaleFactor)
    : 0
  const headerHeight = getHeaderHeightPx(
    settings.headerEnabled,
    settings.headerTitle,
    settings.headerSubtitle,
    scaleFactor
  )

  const blurMeta =
    (cells[0]?.imageId ? imagesById[cells[0].imageId] : undefined) ??
    Object.values(imagesById)[0]
  const blurImgEl = blurMeta ? imageElements.get(blurMeta.id) : undefined

  drawBackground({
    ctx,
    width,
    height,
    settings,
    format,
    scaleFactor,
    blurImgEl,
    blurMeta,
  })

  drawHeaderBar(ctx, settings, width, margin, headerHeight, scaleFactor)

  if (settings.canvasMode === 'scrapbook') {
    const sorted = [...scrapbookItems].sort((a, b) => a.zIndex - b.zIndex)
    for (const item of sorted) {
      const meta = imagesById[item.imageId]
      const imgEl = meta ? imageElements.get(meta.id) : undefined
      if (!meta || !imgEl) continue

      const cardW = item.width * width
      const imgH = cardW / Math.max(0.05, meta.width / meta.height)
      const padSide = item.polaroid ? Math.max(8, Math.round(cardW * 0.045)) : 0
      const padBot = item.polaroid ? Math.max(24, Math.round(cardW * 0.14)) : 0
      const totalW = cardW + padSide * 2
      const totalH = imgH + padSide + padBot

      ctx.save()
      ctx.translate(item.x * width, item.y * height)
      ctx.rotate((item.rotateDeg * Math.PI) / 180)

      if (item.shadow) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
        ctx.shadowBlur = Math.round(28 * scaleFactor)
        ctx.shadowOffsetY = Math.round(12 * scaleFactor)
      }

      if (item.polaroid) {
        drawRoundedRectPath(ctx, -totalW / 2, -totalH / 2, totalW, totalH, 4 * scaleFactor)
        ctx.fillStyle = '#f4f4f5'
        ctx.fill()
        ctx.shadowColor = 'transparent'
        ctx.drawImage(
          imgEl,
          -totalW / 2 + padSide,
          -totalH / 2 + padSide,
          cardW,
          imgH
        )
      } else {
        drawRoundedRectPath(ctx, -totalW / 2, -totalH / 2, totalW, totalH, 8 * scaleFactor)
        ctx.clip()
        ctx.drawImage(imgEl, -totalW / 2, -totalH / 2, cardW, imgH)
      }
      ctx.restore()
    }

    drawAnnotations(ctx, width, height, scaleFactor, textAnnotations, arrowAnnotations)
    return
  }

  const rects = computeCellRects(
    settings.layout,
    width,
    height,
    margin,
    gutter,
    headerHeight,
    settings.gridSplits
  )
  const effectiveSplit = splitOverride ?? settings.splitPosition

  for (const rect of rects) {
    const cell = cells[rect.id]
    if (!cell) continue

    const expand = feather / 2
    const exLeft = settings.seamlessBlend && rect.sharedEdges?.left ? expand : 0
    const exRight = settings.seamlessBlend && rect.sharedEdges?.right ? expand : 0
    const exTop = settings.seamlessBlend && rect.sharedEdges?.top ? expand : 0
    const exBottom = settings.seamlessBlend && rect.sharedEdges?.bottom ? expand : 0

    const drawX = rect.x - exLeft
    const drawY = rect.y - exTop
    const drawW = rect.width + exLeft + exRight
    const drawH = rect.height + exTop + exBottom

    const meta = cell.imageId ? imagesById[cell.imageId] : undefined
    const imgEl = meta ? imageElements.get(meta.id) : undefined

    if (settings.seamlessBlend && settings.layout !== 'split-overlay' && imgEl && meta) {
      const cellCanvas = document.createElement('canvas')
      cellCanvas.width = Math.max(1, Math.round(drawW))
      cellCanvas.height = Math.max(1, Math.round(drawH))
      const cctx = cellCanvas.getContext('2d')
      if (cctx) {
        const baseSize =
          cell.fitMode === 'fit'
            ? computeContainSize(meta.width, meta.height, drawW, drawH)
            : computeCoverSize(meta.width, meta.height, drawW, drawH)

        cctx.save()
        cctx.translate(
          drawW / 2 + cell.panX * drawW,
          drawH / 2 + cell.panY * drawH
        )
        cctx.scale(cell.zoom, cell.zoom)
        cctx.rotate((cell.rotateDeg * Math.PI) / 180)
        cctx.filter = `brightness(${cell.brightness}%) contrast(${cell.contrast}%) saturate(${cell.saturation}%)`
        cctx.drawImage(
          imgEl,
          -baseSize.width / 2,
          -baseSize.height / 2,
          baseSize.width,
          baseSize.height
        )
        cctx.filter = 'none'
        cctx.restore()

        applySeamlessEdgeMask(cctx, cellCanvas.width, cellCanvas.height, rect.sharedEdges, feather)
        ctx.drawImage(cellCanvas, drawX, drawY, drawW, drawH)
      }
    } else {
      ctx.save()

      if (settings.layout === 'split-overlay') {
        const splitX = rect.x + rect.width * effectiveSplit
        drawRoundedRectPath(ctx, rect.x, rect.y, rect.width, rect.height, cornerRadius)
        ctx.clip()

        ctx.beginPath()
        if (rect.id === 0) {
          ctx.rect(rect.x, rect.y, splitX - rect.x, rect.height)
        } else {
          ctx.rect(splitX, rect.y, rect.x + rect.width - splitX, rect.height)
        }
        ctx.clip()
      } else {
        drawRoundedRectPath(ctx, rect.x, rect.y, rect.width, rect.height, cornerRadius)
        ctx.clip()
      }

      if (imgEl && meta) {
        const baseSize =
          cell.fitMode === 'fit'
            ? computeContainSize(meta.width, meta.height, rect.width, rect.height)
            : computeCoverSize(meta.width, meta.height, rect.width, rect.height)

        ctx.save()
        ctx.translate(
          rect.x + rect.width / 2 + cell.panX * rect.width,
          rect.y + rect.height / 2 + cell.panY * rect.height
        )
        ctx.scale(cell.zoom, cell.zoom)
        ctx.rotate((cell.rotateDeg * Math.PI) / 180)
        ctx.filter = `brightness(${cell.brightness}%) contrast(${cell.contrast}%) saturate(${cell.saturation}%)`
        ctx.drawImage(
          imgEl,
          -baseSize.width / 2,
          -baseSize.height / 2,
          baseSize.width,
          baseSize.height
        )
        ctx.filter = 'none'
        ctx.restore()
      } else {
        ctx.fillStyle = 'rgba(39, 39, 42, 0.45)'
        ctx.fillRect(rect.x, rect.y, rect.width, rect.height)
      }

      ctx.restore()
    }

    if (settings.labelsEnabled) {
      const labelText = resolveCellLabelText(cell, meta, settings.labelDateFormat)
      if (labelText) {
        if (settings.layout === 'split-overlay') {
          const labelPos: LabelPosition =
            rect.id === 0
              ? settings.labelPosition.startsWith('top')
                ? 'top-left'
                : 'bottom-left'
              : settings.labelPosition.startsWith('top')
                ? 'top-right'
                : 'bottom-right'
          drawCellLabel(ctx, labelText, rect, labelPos, settings.labelStyle, scaleFactor)
        } else {
          drawCellLabel(
            ctx,
            labelText,
            rect,
            settings.labelPosition,
            settings.labelStyle,
            scaleFactor
          )
        }
      }
    }
  }

  if (settings.layout === 'split-overlay' && rects[0]) {
    const base = rects[0]
    const splitX = base.x + base.width * effectiveSplit
    ctx.save()
    drawRoundedRectPath(ctx, base.x, base.y, base.width, base.height, cornerRadius)
    ctx.clip()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'
    ctx.lineWidth = Math.max(2, Math.round(2.5 * scaleFactor))
    ctx.beginPath()
    ctx.moveTo(splitX, base.y)
    ctx.lineTo(splitX, base.y + base.height)
    ctx.stroke()
    ctx.restore()
  }

  drawAnnotations(ctx, width, height, scaleFactor, textAnnotations, arrowAnnotations)
}

async function preloadAllImages(
  imagesById: Record<string, ImportedImage>
): Promise<Map<string, HTMLImageElement>> {
  const imageElements = new Map<string, HTMLImageElement>()
  await Promise.all(
    Object.values(imagesById).map(async (meta) => {
      const el = await loadHtmlImage(meta.url)
      imageElements.set(meta.id, el)
    })
  )
  return imageElements
}

export async function renderCollageToBlob(params: {
  settings: CollageSettings
  cells: CellState[]
  scrapbookItems?: ScrapbookItem[]
  textAnnotations?: TextAnnotation[]
  arrowAnnotations?: ArrowAnnotation[]
  imagesById: Record<string, ImportedImage>
  format: ExportFormat
  scale: ExportScale
  jpegQuality: number
}): Promise<{ blob: Blob; width: number; height: number }> {
  const {
    settings,
    cells,
    scrapbookItems = [],
    textAnnotations = [],
    arrowAnnotations = [],
    imagesById,
    format,
    scale,
    jpegQuality,
  } = params

  const loadedImages = Object.values(imagesById)
  const { width, height } = computeCanvasDimensions(
    settings.aspectRatio,
    scale,
    loadedImages,
    { settings, cells, imagesById }
  )

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Could not initialize 2D export canvas')
  }

  const imageElements = await preloadAllImages(imagesById)

  drawFrameToContext({
    ctx,
    width,
    height,
    settings,
    cells,
    scrapbookItems,
    textAnnotations,
    arrowAnnotations,
    imagesById,
    imageElements,
    format,
  })

  const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png'
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result)
        else reject(new Error('Canvas export produced an empty blob'))
      },
      mimeType,
      format === 'jpeg' ? jpegQuality : undefined
    )
  })

  return { blob, width, height }
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2
}

export async function recordSplitWipeVideo(params: {
  settings: CollageSettings
  cells: CellState[]
  textAnnotations?: TextAnnotation[]
  arrowAnnotations?: ArrowAnnotation[]
  imagesById: Record<string, ImportedImage>
  onProgress?: (progress: number) => void
}): Promise<{ blob: Blob; width: number; height: number }> {
  const {
    settings,
    cells,
    textAnnotations = [],
    arrowAnnotations = [],
    imagesById,
    onProgress,
  } = params

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder is not supported in this browser')
  }

  const loadedImages = Object.values(imagesById)
  const fullDims = computeCanvasDimensions(
    settings.aspectRatio,
    '1x',
    loadedImages,
    { settings, cells, imagesById }
  )

  const maxEdge = 1280
  const downScale = Math.min(1, maxEdge / Math.max(fullDims.width, fullDims.height))
  const width = Math.max(2, Math.round((fullDims.width * downScale) / 2) * 2)
  const height = Math.max(2, Math.round((fullDims.height * downScale) / 2) * 2)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx || typeof canvas.captureStream !== 'function') {
    throw new Error('Canvas stream recording is not supported in this browser')
  }

  const imageElements = await preloadAllImages(imagesById)

  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ]
  const mimeType =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? ''

  const stream = canvas.captureStream(30)
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 })
    : new MediaRecorder(stream)

  const chunks: BlobPart[] = []
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data)
  }

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: recorder.mimeType || 'video/webm' }))
    }
    recorder.onerror = () => reject(new Error('Video recording failed'))
  })

  drawFrameToContext({
    ctx,
    width,
    height,
    settings,
    cells,
    scrapbookItems: [],
    textAnnotations,
    arrowAnnotations,
    imagesById,
    imageElements,
    format: 'video',
    splitOverride: 0.05,
  })

  recorder.start()

  const durationMs = 3000
  const startTime = performance.now()

  await new Promise<void>((resolve) => {
    const tick = (now: number) => {
      const elapsed = now - startTime
      const t = Math.min(1, elapsed / durationMs)
      const half = t < 0.5 ? t * 2 : (1 - t) * 2
      const splitPos = 0.05 + 0.9 * easeInOutSine(half)

      drawFrameToContext({
        ctx,
        width,
        height,
        settings,
        cells,
        scrapbookItems: [],
        textAnnotations,
        arrowAnnotations,
        imagesById,
        imageElements,
        format: 'video',
        splitOverride: splitPos,
      })

      onProgress?.(t)

      if (t < 1) {
        requestAnimationFrame(tick)
      } else {
        resolve()
      }
    }
    requestAnimationFrame(tick)
  })

  recorder.stop()
  const blob = await stopped
  stream.getTracks().forEach((track) => track.stop())
  return { blob, width, height }
}

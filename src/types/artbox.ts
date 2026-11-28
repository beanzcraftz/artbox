export type CanvasMode = 'grid' | 'scrapbook'

export type LayoutId =
  | '2up-horizontal'
  | '2up-vertical'
  | '3up-columns'
  | '3up-rows'
  | '3up-top-hero'
  | '3up-bottom-hero'
  | '3up-featured'
  | '3up-featured-right'
  | '4up-grid'
  | '4up-rows'
  | '4up-top-hero'
  | '5up-masonry'
  | '6up-grid'
  | '6up-asym'
  | '8up-grid'
  | '9up-grid'
  | 'split-overlay'

export type AspectRatioPreset =
  | '16:9'
  | '3:2'
  | '4:3'
  | '1:1'
  | '4:5'
  | '3:4'
  | '2:3'
  | '9:16'
  | '21:9'
  | '3:1'
  | 'auto'

export type BackgroundMode =
  | 'black'
  | 'white'
  | 'transparent'
  | 'custom'
  | 'blurred'
  | 'gradient'

export type LabelStyle = 'pill' | 'bar' | 'minimal'

export type LabelPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'

export type LabelDateFormat = 'full' | 'year'

export type FitMode = 'cover' | 'fit'

export type ExportFormat = 'png' | 'jpeg'

export type ExportScale = '1x' | '2x' | 'max'

export interface ImportedImage {
  id: string
  name: string
  url: string
  width: number
  height: number
  capturedAt?: string
  orientation?: number
  format: string
  sizeBytes: number
}

export interface CellState {
  id: number
  imageId: string | null
  panX: number
  panY: number
  zoom: number
  rotateDeg: number
  fitMode: FitMode
  brightness: number
  contrast: number
  saturation: number
  label: string
  useExifDateLabel: boolean
}

export interface ScrapbookItem {
  id: string
  imageId: string
  /** Normalized center position (0..1) relative to canvas */
  x: number
  y: number
  /** Normalized width relative to canvas width */
  width: number
  /** Rotation in degrees (-180..180) */
  rotateDeg: number
  zIndex: number
  polaroid: boolean
  shadow: boolean
}

export interface TextAnnotation {
  id: string
  text: string
  /** Normalized center position (0..1) */
  x: number
  y: number
  /** Font size at 1920px reference canvas */
  fontSize: number
  fontFamily: 'sans' | 'serif' | 'mono'
  color: string
  shadow: boolean
}

export interface ArrowAnnotation {
  id: string
  /** Normalized start & end coordinates (0..1) */
  x1: number
  y1: number
  x2: number
  y2: number
  color: string
  /** Stroke width at 1920px reference canvas */
  thickness: number
}

export interface CollageSettings {
  canvasMode: CanvasMode
  layout: LayoutId
  aspectRatio: AspectRatioPreset
  margin: number
  gutter: number
  cornerRadius: number
  seamlessBlend: boolean
  seamlessFeather: number
  gridSplits: Record<string, number>
  backgroundMode: BackgroundMode
  customBackgroundColor: string
  bgBlurAmount: number
  bgBlurTint: number
  bgGradientStart: string
  bgGradientEnd: string
  bgGradientAngle: number
  splitPosition: number
  showGuides: boolean
  onionSkinEnabled: boolean
  onionSkinOpacity: number
  headerEnabled: boolean
  headerTitle: string
  headerSubtitle: string
  labelsEnabled: boolean
  labelPosition: LabelPosition
  labelStyle: LabelStyle
  labelDateFormat: LabelDateFormat
}

export interface CollageDocumentState {
  settings: CollageSettings
  cells: CellState[]
  scrapbookItems: ScrapbookItem[]
  textAnnotations: TextAnnotation[]
  arrowAnnotations: ArrowAnnotation[]
}

export interface CellRect {
  id: number
  x: number
  y: number
  width: number
  height: number
  /** Which edges touch an adjacent cell (used for Seamless Blend feathering) */
  sharedEdges?: {
    top?: boolean
    right?: boolean
    bottom?: boolean
    left?: boolean
  }
}

export interface GridDivider {
  key: string
  orientation: 'vertical' | 'horizontal'
  /** Position along the perpendicular axis (px) */
  pos: number
  /** Start and length along the divider axis (px) */
  start: number
  length: number
  /** Bounds in canvas coordinates for dragging */
  boundStart: number
  boundSpan: number
  defaultRatio: number
}

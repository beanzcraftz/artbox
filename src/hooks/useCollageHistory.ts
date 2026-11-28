import { useCallback, useEffect, useRef, useState } from 'react'
import type { CellState, CollageDocumentState, CollageSettings } from '../types/artbox'

const STORAGE_KEY = 'artbox:workspace:v3'

export const DEFAULT_SETTINGS: CollageSettings = {
  canvasMode: 'grid',
  layout: '2up-horizontal',
  aspectRatio: '16:9',
  margin: 32,
  gutter: 16,
  cornerRadius: 12,
  seamlessBlend: false,
  seamlessFeather: 28,
  gridSplits: {},
  backgroundMode: 'black',
  customBackgroundColor: '#18181b',
  bgBlurAmount: 20,
  bgBlurTint: -25,
  bgGradientStart: '#1e1b4b',
  bgGradientEnd: '#09090b',
  bgGradientAngle: 135,
  splitPosition: 0.5,
  showGuides: false,
  onionSkinEnabled: false,
  onionSkinOpacity: 0.35,
  headerEnabled: false,
  headerTitle: '',
  headerSubtitle: '',
  labelsEnabled: false,
  labelPosition: 'bottom-left',
  labelStyle: 'pill',
  labelDateFormat: 'full',
}

export function createDefaultCell(id: number, defaultLabel: string): CellState {
  return {
    id,
    imageId: null,
    panX: 0,
    panY: 0,
    zoom: 1,
    rotateDeg: 0,
    fitMode: 'cover',
    brightness: 100,
    contrast: 100,
    saturation: 100,
    label: defaultLabel,
    useExifDateLabel: false,
  }
}

export function createInitialCells(): CellState[] {
  return [
    createDefaultCell(0, 'Before'),
    createDefaultCell(1, 'After'),
    createDefaultCell(2, 'Step 3'),
    createDefaultCell(3, 'Step 4'),
    createDefaultCell(4, 'Step 5'),
    createDefaultCell(5, 'Step 6'),
    createDefaultCell(6, 'Step 7'),
    createDefaultCell(7, 'Step 8'),
    createDefaultCell(8, 'Step 9'),
  ]
}

export function createDefaultDocument(): CollageDocumentState {
  return {
    settings: { ...DEFAULT_SETTINGS },
    cells: createInitialCells(),
    scrapbookItems: [],
    textAnnotations: [],
    arrowAnnotations: [],
  }
}

function loadPersistedDocument(): CollageDocumentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultDocument()
    const parsed = JSON.parse(raw) as Partial<CollageDocumentState>
    const settings: CollageSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
      gridSplits: parsed.settings?.gridSplits ?? {},
    }
    const baseCells = createInitialCells()
    const cells: CellState[] = baseCells.map((base, idx) => {
      const saved = parsed.cells?.[idx]
      if (!saved) return base
      return {
        ...base,
        ...saved,
        id: idx,
        imageId: null,
      }
    })
    return {
      settings,
      cells,
      scrapbookItems: [],
      textAnnotations: parsed.textAnnotations ?? [],
      arrowAnnotations: parsed.arrowAnnotations ?? [],
    }
  } catch {
    return createDefaultDocument()
  }
}

const MAX_HISTORY = 50

export function useCollageHistory() {
  const [past, setPast] = useState<CollageDocumentState[]>([])
  const [present, setPresent] = useState<CollageDocumentState>(loadPersistedDocument)
  const [future, setFuture] = useState<CollageDocumentState[]>([])

  const gestureStartRef = useRef<CollageDocumentState | null>(null)

  useEffect(() => {
    try {
      const serializable: CollageDocumentState = {
        settings: present.settings,
        cells: present.cells.map((c) => ({ ...c, imageId: null })),
        scrapbookItems: [],
        textAnnotations: present.textAnnotations,
        arrowAnnotations: present.arrowAnnotations,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable))
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [present])

  const commit = useCallback(
    (updater: (prev: CollageDocumentState) => CollageDocumentState) => {
      setPresent((prev) => {
        const next = updater(prev)
        if (next === prev) return prev
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev])
        setFuture([])
        return next
      })
    },
    []
  )

  const beginGesture = useCallback(() => {
    setPresent((prev) => {
      gestureStartRef.current = prev
      return prev
    })
  }, [])

  const updateLive = useCallback(
    (updater: (prev: CollageDocumentState) => CollageDocumentState) => {
      setPresent((prev) => updater(prev))
    },
    []
  )

  const endGesture = useCallback(() => {
    const start = gestureStartRef.current
    gestureStartRef.current = null
    if (!start) return
    setPresent((current) => {
      if (current !== start) {
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), start])
        setFuture([])
      }
      return current
    })
  }, [])

  const undo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p
      const previous = p[p.length - 1]
      setPresent((current) => {
        setFuture((f) => [current, ...f.slice(0, MAX_HISTORY - 1)])
        return previous
      })
      return p.slice(0, -1)
    })
  }, [])

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f
      const next = f[0]
      setPresent((current) => {
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), current])
        return next
      })
      return f.slice(1)
    })
  }, [])

  const resetAll = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore
    }
    const fresh = createDefaultDocument()
    setPast([])
    setFuture([])
    setPresent(fresh)
  }, [])

  return {
    present,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    commit,
    beginGesture,
    updateLive,
    endGesture,
    undo,
    redo,
    resetAll,
  }
}

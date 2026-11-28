import exifr from 'exifr'
import heic2any from 'heic2any'
import type { ImportedImage } from '../types/artbox'

const SUPPORTED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'])

export function isSupportedImageFile(file: File): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (SUPPORTED_EXTENSIONS.has(ext)) return true
  return (
    file.type === 'image/jpeg' ||
    file.type === 'image/png' ||
    file.type === 'image/webp' ||
    file.type === 'image/heic' ||
    file.type === 'image/heif'
  )
}

function isHeicFile(file: File): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  const type = file.type.toLowerCase()
  return (
    ext === 'heic' ||
    ext === 'heif' ||
    type === 'image/heic' ||
    type === 'image/heif'
  )
}

function formatExifDate(value: unknown): string | undefined {
  if (!value) return undefined
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getFullYear()
    const month = String(value.getMonth() + 1).padStart(2, '0')
    const day = String(value.getDate()).padStart(2, '0')
    const hours = String(value.getHours()).padStart(2, '0')
    const mins = String(value.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hours}:${mins}`
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : undefined
  }
  return undefined
}

export function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  if (typeof err === 'string') return err
  if (typeof err === 'object' && err !== null && 'message' in err) {
    return String((err as { message: unknown }).message)
  }
  return 'Unknown error while importing image'
}

function isAlreadyBrowserReadableError(err: unknown): boolean {
  if (typeof err === 'object' && err !== null) {
    const code = 'code' in err ? (err as { code?: unknown }).code : undefined
    const msg = 'message' in err ? String((err as { message?: unknown }).message) : ''
    if (code === 1 || msg.toLowerCase().includes('already browser readable')) {
      return true
    }
  }
  return false
}

function loadImageDimensions(
  url: string,
  fileName: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => {})
        }
      } catch {
        // Ignore decode() rejection if naturalWidth/Height are already populated
      }
      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
        reject(new Error(`Decoded "${fileName}" with invalid 0×0 dimensions`))
        return
      }
      resolve({ width: img.naturalWidth, height: img.naturalHeight })
    }
    img.onerror = () => {
      reject(new Error(`Browser failed to decode "${fileName}"`))
    }
    img.src = url
  })
}

export async function processImageFile(file: File): Promise<ImportedImage> {
  let capturedAt: string | undefined
  let orientation = 1

  // Isolate EXIF parsing so any EXIF failure silently falls back to defaults
  try {
    const exif = await exifr.parse(file, {
      pick: ['Orientation', 'DateTimeOriginal', 'CreateDate', 'ModifyDate'],
    })
    if (exif) {
      if (typeof exif.Orientation === 'number' && exif.Orientation >= 1 && exif.Orientation <= 8) {
        orientation = exif.Orientation
      }
      capturedAt =
        formatExifDate(exif.DateTimeOriginal) ??
        formatExifDate(exif.CreateDate) ??
        formatExifDate(exif.ModifyDate)
    }
  } catch {
    orientation = 1
    capturedAt = undefined
  }

  let displayBlob: Blob = file
  let format = file.type || 'image/unknown'

  // Try native browser decode first (works for JPEG, PNG, WebP, and HEIC on Safari)
  const nativeUrl = URL.createObjectURL(file)
  try {
    const { width, height } = await loadImageDimensions(nativeUrl, file.name)
    return {
      id: `img_${crypto.randomUUID()}`,
      name: file.name,
      url: nativeUrl,
      width,
      height,
      capturedAt,
      orientation,
      format,
      sizeBytes: file.size,
    }
  } catch (nativeErr) {
    URL.revokeObjectURL(nativeUrl)

    if (!isHeicFile(file)) {
      throw nativeErr
    }
  }

  // Fallback for HEIC/HEIF on browsers without native HEIC support (Chrome/Firefox)
  try {
    const converted = await heic2any({
      blob: file,
      toType: 'image/jpeg',
      quality: 0.94,
    })
    displayBlob = Array.isArray(converted) ? converted[0] : converted
    format = 'image/jpeg (from HEIC)'
  } catch (heicErr) {
    if (isAlreadyBrowserReadableError(heicErr)) {
      displayBlob = file
    } else {
      throw new Error(
        `HEIC conversion failed for "${file.name}": ${extractErrorMessage(heicErr)}`
      )
    }
  }

  const convertedUrl = URL.createObjectURL(displayBlob)
  try {
    const { width, height } = await loadImageDimensions(convertedUrl, file.name)
    return {
      id: `img_${crypto.randomUUID()}`,
      name: file.name,
      url: convertedUrl,
      width,
      height,
      capturedAt,
      orientation,
      format,
      sizeBytes: file.size,
    }
  } catch (err) {
    URL.revokeObjectURL(convertedUrl)
    throw err
  }
}

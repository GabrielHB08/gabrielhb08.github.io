import exifr from 'exifr'

/** A photo ready to upload: resized JPEG, thumbnail and metadata. */
export type ProcessedPhoto = {
  id: string
  full: Blob
  thumb: Blob
  width: number
  height: number
  /** When the photo was taken (from EXIF), if known. */
  takenAt: Date | null
  /** Object URL of the thumbnail for previews. Revoke with URL.revokeObjectURL when done. */
  previewUrl: string
}

const FULL_LONG_EDGE = 2000
const FULL_QUALITY = 0.82
const THUMB_LONG_EDGE = 640
const THUMB_QUALITY = 0.75

function looksLikeHeic(file: File) {
  return /image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name)
}

async function readTakenAt(file: Blob): Promise<Date | null> {
  try {
    const tags = await exifr.parse(file, ['DateTimeOriginal', 'CreateDate'])
    const date: unknown = tags?.DateTimeOriginal ?? tags?.CreateDate
    return date instanceof Date && !Number.isNaN(date.getTime()) ? date : null
  } catch {
    return null
  }
}

/** HEIC → JPEG in the browser. The converter is large, so it only loads when needed. */
async function toBrowserReadable(file: File): Promise<Blob> {
  if (!looksLikeHeic(file)) return file
  const { heicTo } = await import('heic-to')
  return heicTo({ blob: file, type: 'image/jpeg', quality: 0.95 })
}

/** Decodes an image. <img> applies the EXIF rotation, so portrait photos stay upright. */
async function decode(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}

function resize(img: HTMLImageElement, longEdge: number, quality: number) {
  const scale = Math.min(1, longEdge / Math.max(img.naturalWidth, img.naturalHeight))
  const width = Math.round(img.naturalWidth * scale)
  const height = Math.round(img.naturalHeight * scale)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, width, height)

  return new Promise<{ blob: Blob; width: number; height: number }>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        // Free the canvas memory right away; iOS Safari has a tight canvas budget.
        canvas.width = 0
        canvas.height = 0
        if (blob) resolve({ blob, width, height })
        else reject(new Error('Could not encode the image'))
      },
      'image/jpeg',
      quality,
    )
  })
}

/** Converts, resizes and thumbnails one picked photo. */
export async function processPhoto(file: File): Promise<ProcessedPhoto> {
  const [takenAt, readable] = await Promise.all([readTakenAt(file), toBrowserReadable(file)])
  const img = await decode(readable)
  const full = await resize(img, FULL_LONG_EDGE, FULL_QUALITY)
  const thumb = await resize(img, THUMB_LONG_EDGE, THUMB_QUALITY)
  return {
    id: uuid(),
    full: full.blob,
    thumb: thumb.blob,
    width: full.width,
    height: full.height,
    takenAt,
    previewUrl: URL.createObjectURL(thumb.blob),
  }
}

/**
 * Random UUID v4. crypto.randomUUID only exists on https/localhost, and the iPhone test
 * over home Wi-Fi uses plain http://<laptop-ip>, so fall back to getRandomValues there.
 */
function uuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** Earliest date taken among photos, as YYYY-MM-DD in the viewer's time zone. */
export function earliestDate(photos: Pick<ProcessedPhoto, 'takenAt'>[]): string | null {
  const times = photos.flatMap((p) => (p.takenAt ? [p.takenAt.getTime()] : []))
  return times.length ? toDateInput(new Date(Math.min(...times))) : null
}

export function toDateInput(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Runs tasks with limited parallelism (keeps iPhone memory in check). */
export async function mapLimit<T, R>(
  items: T[],
  limit: number,
  task: (item: T, index: number) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length)
  let next = 0
  async function worker() {
    while (next < items.length) {
      const i = next++
      try {
        results[i] = { status: 'fulfilled', value: await task(items[i], i) }
      } catch (reason) {
        results[i] = { status: 'rejected', reason }
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

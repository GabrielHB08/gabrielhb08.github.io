import { useRef, useState } from 'react'
import { mapLimit, processPhoto, type ProcessedPhoto } from '../lib/photos'

type Props = {
  label: string
  onPicked: (photos: ProcessedPhoto[], failed: number) => void
  className?: string
}

/**
 * Opens the photo library (camera roll on iPhone), then converts and resizes the picked
 * photos in the browser. HEIC is converted to JPEG.
 */
export default function PhotoPicker({ label, onPicked, className = 'button' }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return
    const list = [...files]
    let done = 0
    setProgress({ done, total: list.length })
    // Two at a time: decoding big photos is memory-hungry on iPhone.
    const results = await mapLimit(list, 2, async (file) => {
      const photo = await processPhoto(file)
      setProgress({ done: ++done, total: list.length })
      return photo
    })
    setProgress(null)
    if (input.current) input.current.value = ''

    const photos = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
    for (const r of results) if (r.status === 'rejected') console.error('Photo failed', r.reason)
    onPicked(photos, list.length - photos.length)
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*,.heic,.heif"
        multiple
        hidden
        onChange={(e) => handleFiles(e.target.files)}
      />
      <button
        type="button"
        className={className}
        disabled={progress !== null}
        onClick={() => input.current?.click()}
      >
        {progress ? `Preparing photos… ${progress.done}/${progress.total}` : label}
      </button>
    </>
  )
}

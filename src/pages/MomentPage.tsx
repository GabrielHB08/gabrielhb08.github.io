import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { formatDate, getMoment, type Moment, type MomentPhoto } from '../lib/moments'
import { useSignedUrls } from '../lib/storage'

/** One moment: details, photo grid, and a full-screen swipeable viewer. */
export default function MomentPage() {
  const { id } = useParams()
  const [data, setData] = useState<{ moment: Moment; photos: MomentPhoto[] } | null | undefined>()
  const [viewing, setViewing] = useState<number | null>(null)

  useEffect(() => {
    if (!id) return
    getMoment(id)
      .then(setData)
      .catch(() => setData(null))
  }, [id])

  const thumbs = useSignedUrls(data?.photos.map((p) => p.thumb_path) ?? [])

  if (data === undefined) return <section className="page muted">Loading…</section>
  if (data === null) {
    return (
      <section className="page">
        <Link to="/" className="back-link">← Back</Link>
        <p className="muted">This moment doesn’t exist anymore.</p>
      </section>
    )
  }

  const { moment, photos } = data

  return (
    <section className="page moment-page">
      <div className="moment-toolbar">
        <Link to="/" className="back-link">← Back</Link>
        <Link to={`/moments/${moment.id}/edit`} className="button button-soft button-small">
          Edit
        </Link>
      </div>

      <header className="moment-header">
        <h1>{moment.title}</h1>
        <p className="muted">
          {formatDate(moment.date)}
          {moment.location_name && ` · ${moment.location_name}`}
        </p>
        {moment.description && <p className="moment-description">{moment.description}</p>}
      </header>

      <div className="album-grid">
        {photos.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            className="album-thumb"
            style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
            onClick={() => setViewing(index)}
          >
            {thumbs[photo.thumb_path] && <img src={thumbs[photo.thumb_path]} alt="" loading="lazy" />}
          </button>
        ))}
      </div>

      {viewing !== null && (
        <PhotoViewer photos={photos} startIndex={viewing} onClose={() => setViewing(null)} />
      )}
    </section>
  )
}

/** Full-screen gallery. Native horizontal scroll-snap gives the iPhone swipe for free. */
function PhotoViewer({
  photos,
  startIndex,
  onClose,
}: {
  photos: MomentPhoto[]
  startIndex: number
  onClose: () => void
}) {
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(startIndex)
  const fulls = useSignedUrls(photos.map((p) => p.photo_path))
  const thumbs = useSignedUrls(photos.map((p) => p.thumb_path))

  useLayoutEffect(() => {
    const el = track.current
    if (el) el.scrollLeft = startIndex * el.clientWidth
  }, [startIndex])

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) {
      const el = track.current
      if (e.key === 'Escape') onClose()
      if (el && e.key === 'ArrowRight') el.scrollBy({ left: el.clientWidth, behavior: 'smooth' })
      if (el && e.key === 'ArrowLeft') el.scrollBy({ left: -el.clientWidth, behavior: 'smooth' })
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label="Photos">
      <div
        ref={track}
        className="viewer-track"
        onScroll={(e) => {
          const el = e.currentTarget
          setIndex(Math.round(el.scrollLeft / el.clientWidth))
        }}
      >
        {photos.map((photo, i) => (
          <div key={photo.id} className="viewer-slide">
            {/* Thumbnail first (already cached), full size on top once it loads. */}
            {Math.abs(i - index) <= 2 && (
              <img src={fulls[photo.photo_path] ?? thumbs[photo.thumb_path]} alt="" />
            )}
          </div>
        ))}
      </div>
      <div className="viewer-bar">
        <span>
          {index + 1} / {photos.length}
        </span>
        <button type="button" className="viewer-close" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import LocationField from '../components/LocationField'
import PhotoPicker from '../components/PhotoPicker'
import {
  addPhotos,
  createMoment,
  deleteMoment,
  deletePhoto,
  getMoment,
  updateMoment,
  type MomentDetails,
  type MomentPhoto,
} from '../lib/moments'
import { earliestDate, toDateInput, type ProcessedPhoto } from '../lib/photos'
import { useSignedUrls } from '../lib/storage'

const EMPTY: MomentDetails = {
  title: '',
  description: null,
  date: toDateInput(new Date()),
  location_name: null,
  lat: null,
  lng: null,
}

/**
 * Add a moment (/moments/new) or edit one (/moments/:id/edit).
 * New moments start with picking photos; the date is prefilled from them but editable.
 */
export default function MomentFormPage() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()

  const [details, setDetails] = useState<MomentDetails>(EMPTY)
  const [dateTouched, setDateTouched] = useState(false)
  const [existing, setExisting] = useState<MomentPhoto[]>([])
  const [coverId, setCoverId] = useState<string | null>(null)
  const [pending, setPending] = useState<ProcessedPhoto[]>([])
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const thumbUrls = useSignedUrls(existing.map((p) => p.thumb_path))

  useEffect(() => {
    if (!id) return
    getMoment(id)
      .then((result) => {
        if (!result) return navigate('/', { replace: true })
        const { moment, photos } = result
        setDetails({
          title: moment.title,
          description: moment.description,
          date: moment.date,
          location_name: moment.location_name,
          lat: moment.lat,
          lng: moment.lng,
        })
        setDateTouched(true)
        setExisting(photos)
        setCoverId(moment.cover_photo_id)
      })
      .catch(() => setError('Could not load this moment.'))
      .finally(() => setLoading(false))
  }, [id, navigate])

  // Free preview images when leaving the page.
  const previews = useRef<string[]>([])
  useEffect(() => () => previews.current.forEach((url) => URL.revokeObjectURL(url)), [])

  function handlePicked(photos: ProcessedPhoto[], failed: number) {
    previews.current.push(...photos.map((p) => p.previewUrl))
    const next = [...pending, ...photos]
    setPending(next)
    setError(failed ? `${failed} photo${failed > 1 ? 's' : ''} couldn’t be read and were skipped.` : null)
    if (isNew && !dateTouched) {
      const date = earliestDate(next)
      if (date) setDetails((d) => ({ ...d, date }))
    }
  }

  function removePending(photoId: string) {
    setPending((list) => list.filter((p) => p.id !== photoId))
    if (coverId === photoId) setCoverId(null)
  }

  async function removeExisting(photo: MomentPhoto) {
    if (!confirm('Delete this photo? This can’t be undone.')) return
    try {
      await deletePhoto(photo)
      setExisting((list) => list.filter((p) => p.id !== photo.id))
      if (coverId === photo.id) setCoverId(null)
    } catch {
      setError('Could not delete that photo. Please try again.')
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (isNew && pending.length === 0) return setError('Add at least one photo.')
    setError(null)
    const clean: MomentDetails = {
      ...details,
      title: details.title.trim(),
      description: details.description?.trim() || null,
      location_name: details.location_name?.trim() || null,
    }

    try {
      setSaving('Saving…')
      const momentId = id ?? (await createMoment(clean)).id
      if (id) await updateMoment(id, clean)

      if (pending.length) {
        const failed = await addPhotos(
          momentId,
          pending,
          (done, total) => setSaving(`Uploading photos… ${done}/${total}`),
          existing.reduce((max, p) => Math.max(max, p.sort_order + 1), 0),
        )
        if (failed) {
          setSaving(null)
          setError(`${failed} photo${failed > 1 ? 's' : ''} didn’t upload. The rest are saved; try adding the missing ones again.`)
          setPending([])
          if (isNew) navigate(`/moments/${momentId}/edit`, { replace: true })
          return
        }
      }

      // Cover: the chosen photo, else whatever the montage falls back to (first by date).
      const stillExists = coverId && (existing.some((p) => p.id === coverId) || pending.some((p) => p.id === coverId))
      await updateMoment(momentId, { cover_photo_id: stillExists ? coverId : null })

      navigate(`/moments/${momentId}`, { replace: true })
    } catch (e) {
      console.error(e)
      setSaving(null)
      setError('Something went wrong while saving. Please try again.')
    }
  }

  async function handleDelete() {
    if (!id || !confirm('Delete this whole moment and all its photos? This can’t be undone.')) return
    try {
      setSaving('Deleting…')
      await deleteMoment(id)
      navigate('/', { replace: true })
    } catch {
      setSaving(null)
      setError('Could not delete this moment. Please try again.')
    }
  }

  if (loading) return <section className="page muted">Loading…</section>

  // Step 1 for new moments: photos first.
  if (isNew && pending.length === 0) {
    return (
      <section className="page form-page">
        <Link to="/" className="back-link">← Back</Link>
        <h1>New moment</h1>
        <p className="muted">Start by choosing the photos.</p>
        <PhotoPicker label="Choose photos" onPicked={handlePicked} />
        {error && <p className="form-error" role="alert">{error}</p>}
      </section>
    )
  }

  const busy = saving !== null

  return (
    <section className="page form-page">
      <Link to={id ? `/moments/${id}` : '/'} className="back-link">← Back</Link>
      <h1>{isNew ? 'New moment' : 'Edit moment'}</h1>

      <form onSubmit={handleSubmit} className="moment-form">
        <div className="photo-grid">
          {existing.map((photo) => (
            <PhotoTile
              key={photo.id}
              src={thumbUrls[photo.thumb_path]}
              isCover={coverId === photo.id}
              onCover={() => setCoverId(photo.id)}
              onRemove={() => removeExisting(photo)}
              disabled={busy}
            />
          ))}
          {pending.map((photo) => (
            <PhotoTile
              key={photo.id}
              src={photo.previewUrl}
              isCover={coverId === photo.id}
              onCover={() => setCoverId(photo.id)}
              onRemove={() => removePending(photo.id)}
              disabled={busy}
              isNew
            />
          ))}
        </div>
        <PhotoPicker label="+ Add more photos" onPicked={handlePicked} className="button button-soft" />

        <label className="field">
          <span>Title</span>
          <input
            value={details.title}
            onChange={(e) => setDetails({ ...details, title: e.target.value })}
            required
            maxLength={120}
          />
        </label>

        <label className="field">
          <span>Date</span>
          <input
            type="date"
            value={details.date}
            onChange={(e) => {
              setDateTouched(true)
              setDetails({ ...details, date: e.target.value })
            }}
            required
          />
          {isNew && !dateTouched && <small className="muted">Taken from the photos. Change it if it’s off.</small>}
        </label>

        <LocationField
          name={details.location_name ?? ''}
          hasCoordinates={details.lat !== null}
          onChange={({ name, lat, lng }) => setDetails({ ...details, location_name: name, lat, lng })}
        />

        <label className="field">
          <span>Description</span>
          <textarea
            rows={4}
            value={details.description ?? ''}
            onChange={(e) => setDetails({ ...details, description: e.target.value })}
          />
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}

        <button type="submit" className="button" disabled={busy}>
          {saving ?? (isNew ? 'Save moment' : 'Save changes')}
        </button>
        {!isNew && (
          <button type="button" className="button button-danger" onClick={handleDelete} disabled={busy}>
            Delete moment
          </button>
        )}
      </form>
    </section>
  )
}

function PhotoTile(props: {
  src?: string
  isCover: boolean
  isNew?: boolean
  disabled: boolean
  onCover: () => void
  onRemove: () => void
}) {
  return (
    <div className={`photo-tile${props.isCover ? ' is-cover' : ''}`}>
      {props.src ? <img src={props.src} alt="" /> : <div className="photo-placeholder" />}
      <button type="button" className="tile-action tile-cover" onClick={props.onCover} disabled={props.disabled}>
        {props.isCover ? '★ Cover' : '☆'}
      </button>
      <button
        type="button"
        className="tile-action tile-remove"
        onClick={props.onRemove}
        disabled={props.disabled}
        aria-label={props.isNew ? 'Remove photo' : 'Delete photo'}
      >
        ×
      </button>
    </div>
  )
}

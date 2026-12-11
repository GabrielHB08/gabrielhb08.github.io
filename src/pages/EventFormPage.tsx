import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  CATEGORIES,
  createEvent,
  deleteEvent,
  getEvent,
  updateEvent,
  type EventCategory,
  type EventFields,
} from '../lib/events'
import { toDateInput } from '../lib/photos'

const EMPTY: EventFields = {
  title: '',
  date: toDateInput(new Date()),
  start_time: null,
  category: 'other',
  repeats_yearly: false,
  emoji: null,
  notes: null,
}

const YEARLY_BY_DEFAULT: EventCategory[] = ['birthday', 'anniversary', 'holiday']

/** Add an event (/countdown/new) or edit one (/countdown/:id/edit). */
export default function EventFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [fields, setFields] = useState<EventFields>(EMPTY)
  const [repeatTouched, setRepeatTouched] = useState(false)
  const [loading, setLoading] = useState(Boolean(id))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    getEvent(id)
      .then((event) => {
        if (!event) return navigate('/countdown', { replace: true })
        const { title, date, start_time, category, repeats_yearly, emoji, notes } = event
        setFields({ title, date, start_time: start_time?.slice(0, 5) ?? null, category, repeats_yearly, emoji, notes })
        setRepeatTouched(true)
      })
      .catch(() => setError('Could not load this event.'))
      .finally(() => setLoading(false))
  }, [id, navigate])

  const set = <K extends keyof EventFields>(key: K, value: EventFields[K]) => setFields((f) => ({ ...f, [key]: value }))

  function setCategory(category: EventCategory) {
    setFields((f) => ({
      ...f,
      category,
      // Birthdays, anniversaries and holidays usually come back every year.
      repeats_yearly: repeatTouched ? f.repeats_yearly : YEARLY_BY_DEFAULT.includes(category),
    }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!fields.title.trim() || !fields.date) return
    setBusy(true)
    setError(null)
    const clean: EventFields = {
      ...fields,
      title: fields.title.trim(),
      start_time: fields.start_time || null,
      emoji: fields.emoji?.trim() || null,
      notes: fields.notes?.trim() || null,
    }
    try {
      if (id) await updateEvent(id, clean)
      else await createEvent(clean)
      navigate('/countdown')
    } catch {
      setError('That didn’t save. Please try again.')
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!id || !confirm('Delete this event?')) return
    setBusy(true)
    try {
      await deleteEvent(id)
      navigate('/countdown')
    } catch {
      setError('Could not delete it. Please try again.')
      setBusy(false)
    }
  }

  if (loading) return <section className="page muted">Loading…</section>

  return (
    <section className="page form-page">
      <Link to="/countdown" className="back-link">← Back</Link>
      <h1>{id ? 'Edit event' : 'New event'}</h1>

      <form onSubmit={handleSubmit} className="moment-form">
        <label className="field">
          <span>Title</span>
          <input required value={fields.title} onChange={(e) => set('title', e.target.value)} />
        </label>

        <div className="field-row">
          <label className="field">
            <span>Date</span>
            <input type="date" required value={fields.date} onChange={(e) => set('date', e.target.value)} />
          </label>
          <label className="field">
            <span>Time (optional)</span>
            <input type="time" value={fields.start_time ?? ''} onChange={(e) => set('start_time', e.target.value || null)} />
          </label>
        </div>

        <label className="field">
          <span>Category</span>
          <select value={fields.category} onChange={(e) => setCategory(e.target.value as EventCategory)}>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="check-field">
          <input
            type="checkbox"
            checked={fields.repeats_yearly}
            onChange={(e) => {
              setRepeatTouched(true)
              set('repeats_yearly', e.target.checked)
            }}
          />
          <span>Repeats every year</span>
        </label>

        <label className="field field-emoji">
          <span>Emoji (optional)</span>
          <input value={fields.emoji ?? ''} maxLength={8} onChange={(e) => set('emoji', e.target.value)} />
        </label>

        <label className="field">
          <span>Notes (optional)</span>
          <textarea rows={3} value={fields.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}

        <button type="submit" className="button" disabled={busy || !fields.title.trim()}>
          {id ? 'Save' : 'Add event'}
        </button>
        {id && (
          <button type="button" className="button button-danger" onClick={handleDelete} disabled={busy}>
            Delete event
          </button>
        )}
      </form>
    </section>
  )
}

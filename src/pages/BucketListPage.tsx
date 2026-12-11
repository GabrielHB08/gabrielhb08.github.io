import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import {
  addBucketItem,
  deleteBucketItem,
  listBucketItems,
  setBucketDone,
  updateBucketItem,
  type BucketItem,
} from '../lib/bucket'
import { formatDate, listMoments, type MomentWithCover } from '../lib/moments'
import { useSignedUrls } from '../lib/storage'

const CELEBRATE_MS = 800

/**
 * Things to do together. Quick-add at the top; tap an item to edit it. Checking one off
 * gives a little heart burst, then it moves to "Done" with the date (and its moment).
 */
export default function BucketListPage() {
  const [items, setItems] = useState<BucketItem[] | null>(null)
  const [moments, setMoments] = useState<MomentWithCover[]>([])
  const [loadFailed, setLoadFailed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newTitle, setNewTitle] = useState('')
  const [adding, setAdding] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [celebrating, setCelebrating] = useState<string | null>(null)

  useEffect(() => {
    listBucketItems()
      .then(setItems)
      .catch(() => setLoadFailed(true))
    listMoments().then(setMoments).catch(() => {})
  }, [])

  const replace = (item: BucketItem) => setItems((list) => list?.map((i) => (i.id === item.id ? item : i)) ?? null)

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    const title = newTitle.trim()
    if (!title) return
    setAdding(true)
    setError(null)
    try {
      const item = await addBucketItem(title)
      setItems((list) => [item, ...(list ?? [])])
      setNewTitle('')
    } catch {
      setError('That didn’t save. Please try again.')
    }
    setAdding(false)
  }

  async function toggle(item: BucketItem) {
    setError(null)
    if (!item.done) {
      // Let the hearts play before the row moves away.
      setCelebrating(item.id)
      await new Promise((r) => setTimeout(r, CELEBRATE_MS))
    }
    try {
      replace(await setBucketDone(item.id, !item.done))
    } catch {
      setError('That didn’t save. Please try again.')
    }
    setCelebrating(null)
    setOpenId(null)
  }

  if (loadFailed) return <section className="page muted">Couldn’t load the list. Please try again.</section>
  if (!items) return <section className="page muted">Loading…</section>

  const open = items.filter((i) => !i.done)
  const done = items
    .filter((i) => i.done)
    .sort((a, b) => (b.done_on ?? '').localeCompare(a.done_on ?? '') || b.created_at.localeCompare(a.created_at))

  const rowProps = (item: BucketItem) => ({
    item,
    moments,
    expanded: openId === item.id,
    celebrating: celebrating === item.id,
    onToggleOpen: () => setOpenId(openId === item.id ? null : item.id),
    onToggleDone: () => toggle(item),
    onSaved: (saved: BucketItem) => {
      replace(saved)
      setOpenId(null)
    },
    onDeleted: () => setItems((list) => list?.filter((i) => i.id !== item.id) ?? null),
    onError: setError,
  })

  return (
    <section className="page bucket-page">
      <h1>Bucket list</h1>

      <form className="bucket-add" onSubmit={handleAdd}>
        <input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Something to do together…"
          aria-label="New bucket list item"
          enterKeyHint="done"
        />
        <button type="submit" className="button" disabled={adding || !newTitle.trim()}>
          Add
        </button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}

      {open.length === 0 && done.length === 0 && <p className="muted bucket-empty">Nothing on the list yet.</p>}

      <ul className="bucket-list">
        <AnimatePresence initial={false}>
          {open.map((item) => (
            <BucketRow key={item.id} {...rowProps(item)} />
          ))}
        </AnimatePresence>
      </ul>

      {done.length > 0 && (
        <>
          <h2 className="bucket-done-title">Done ({done.length})</h2>
          <ul className="bucket-list is-done">
            <AnimatePresence initial={false}>
              {done.map((item) => (
                <BucketRow key={item.id} {...rowProps(item)} />
              ))}
            </AnimatePresence>
          </ul>
        </>
      )}
    </section>
  )
}

type RowProps = {
  item: BucketItem
  moments: MomentWithCover[]
  expanded: boolean
  celebrating: boolean
  onToggleOpen: () => void
  onToggleDone: () => void
  onSaved: (item: BucketItem) => void
  onDeleted: () => void
  onError: (message: string | null) => void
}

function BucketRow(props: RowProps) {
  const { item } = props
  const moment = item.moment_id ? props.moments.find((m) => m.id === item.moment_id) : undefined
  const thumb = moment?.cover?.thumb_path
  const thumbUrl = useSignedUrls([thumb])[thumb ?? '']
  const checked = item.done || props.celebrating

  return (
    <motion.li
      layout
      className={`bucket-row${props.expanded ? ' is-open' : ''}`}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.3 }}
    >
      <div className="bucket-main">
        <button
          type="button"
          className={`bucket-check${checked ? ' is-checked' : ''}`}
          onClick={props.onToggleDone}
          disabled={props.celebrating}
          aria-label={item.done ? `Mark “${item.title}” as not done` : `Check off “${item.title}”`}
        >
          {props.celebrating && <HeartBurst />}
        </button>
        <button type="button" className="bucket-text" onClick={props.onToggleOpen} aria-expanded={props.expanded}>
          <span className="bucket-title">{item.title}</span>
          {item.notes && !props.expanded && <span className="bucket-notes">{item.notes}</span>}
          {item.done && item.done_on && <span className="bucket-date">Done {formatDate(item.done_on)}</span>}
        </button>
        {moment && (
          <Link to={`/moments/${moment.id}`} className="bucket-moment" aria-label={`Open the moment “${moment.title}”`}>
            {thumbUrl ? <img src={thumbUrl} alt="" /> : <span>♥</span>}
          </Link>
        )}
      </div>
      {props.expanded && <BucketEditor {...props} />}
    </motion.li>
  )
}

function BucketEditor({ item, moments, onSaved, onDeleted, onError }: RowProps) {
  const [title, setTitle] = useState(item.title)
  const [notes, setNotes] = useState(item.notes ?? '')
  const [momentId, setMomentId] = useState(item.moment_id ?? '')
  const [doneOn, setDoneOn] = useState(item.done_on ?? '')
  const [busy, setBusy] = useState(false)

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    onError(null)
    try {
      onSaved(
        await updateBucketItem(item.id, {
          title: title.trim(),
          notes: notes.trim() || null,
          moment_id: momentId || null,
          ...(item.done && doneOn ? { done_on: doneOn } : {}),
        }),
      )
    } catch {
      onError('That didn’t save. Please try again.')
      setBusy(false)
    }
  }

  async function remove() {
    if (!confirm('Delete this from the list?')) return
    setBusy(true)
    try {
      await deleteBucketItem(item.id)
      onDeleted()
    } catch {
      onError('Could not delete it. Please try again.')
      setBusy(false)
    }
  }

  return (
    <form className="bucket-editor" onSubmit={save}>
      <label className="field">
        <span>Title</span>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="field">
        <span>Notes (optional)</span>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <label className="field">
        <span>Linked moment (optional)</span>
        <select value={momentId} onChange={(e) => setMomentId(e.target.value)}>
          <option value="">None</option>
          {moments.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title} ({formatDate(m.date)})
            </option>
          ))}
        </select>
      </label>
      {item.done && (
        <label className="field">
          <span>Done on</span>
          <input type="date" value={doneOn} onChange={(e) => setDoneOn(e.target.value)} />
        </label>
      )}
      <div className="bucket-editor-actions">
        <button type="submit" className="button button-small" disabled={busy || !title.trim()}>
          Save
        </button>
        <button type="button" className="button button-danger button-small" onClick={remove} disabled={busy}>
          Delete
        </button>
      </div>
    </form>
  )
}

const BURST = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2)

/** A ring of tiny hearts popping out of the checkbox. */
function HeartBurst() {
  return (
    <span className="heart-burst" aria-hidden="true">
      {BURST.map((angle, i) => (
        <motion.span
          key={i}
          className="heart-burst-piece"
          initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
          animate={{ x: Math.cos(angle) * 40, y: Math.sin(angle) * 40, scale: 1, opacity: 0 }}
          transition={{ duration: 0.75, ease: 'easeOut' }}
        >
          ♥
        </motion.span>
      ))}
    </span>
  )
}

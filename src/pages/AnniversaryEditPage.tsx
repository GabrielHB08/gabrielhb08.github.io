import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import PhotoPicker from '../components/PhotoPicker'
import {
  addItem,
  addSlides,
  deleteItem,
  deleteSlide,
  loadAnniversary,
  saveOrder,
  updateItem,
  updateSlideCaption,
  uploadAnniversaryPhoto,
  type AnniversaryContent,
  type AnniversaryItem,
  type AnniversarySection,
  type ItemFields,
} from '../lib/anniversary'
import { listMoments, type MomentWithCover } from '../lib/moments'
import { useProfile } from '../lib/profile'
import { removeFiles, useSignedUrls } from '../lib/storage'

type ListSection = Exclude<AnniversarySection, 'greeting' | 'letter'>

const LIST_SECTIONS: { section: ListSection; label: string; hint: string; title: boolean; photo: boolean; moment: boolean }[] = [
  { section: 'reason', label: 'Reasons I love you', hint: 'One reason per entry, shown as a numbered list.', title: false, photo: false, moment: false },
  { section: 'favorite_moment', label: 'Favorite moments together', hint: 'Link a moment to reuse its photo, or add your own.', title: true, photo: true, moment: true },
  { section: 'looking_forward', label: 'Things I’m looking forward to', hint: '', title: true, photo: true, moment: false },
  { section: 'trip', label: 'Trips we’ve taken', hint: 'Link the trip’s moment to reuse its photo, title and date.', title: true, photo: true, moment: true },
]

/** Builder-only editor for everything shown in anniversary mode. */
export default function AnniversaryEditPage() {
  const profile = useProfile()
  const [content, setContent] = useState<AnniversaryContent | null>(null)
  const [moments, setMoments] = useState<MomentWithCover[]>([])
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      setContent(await loadAnniversary())
    } catch {
      setError('Could not load the anniversary content.')
    }
  }, [])

  useEffect(() => {
    void reload()
    listMoments().then(setMoments).catch(() => {})
  }, [reload])

  // Wraps every change: run it, then reload; show a message if it fails.
  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      setError(null)
      try {
        await action()
      } catch (e) {
        console.error(e)
        setError('That didn’t save. Please try again.')
      }
      await reload()
    },
    [reload],
  )

  if (profile && !profile.is_builder) {
    return (
      <section className="page">
        <p className="muted">Only the builder can edit this.</p>
      </section>
    )
  }
  if (!content) return <section className="page muted">Loading…</section>

  return (
    <section className="page editor">
      <div className="moment-toolbar">
        <Link to="/" className="back-link">← Home</Link>
        <Link to="/anniversary?preview=anniversary" className="button button-soft button-small">
          Preview
        </Link>
      </div>
      <h1>Anniversary content</h1>
      <p className="muted">
        Only you can see and change this. Preview the whole experience with the button above; add
        <code> &welcome=1</code> to the address to replay the envelope.
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}

      <SingleText
        label="Welcome greeting"
        hint="Shown on the envelope card and on the cover. The title is the big line."
        section="greeting"
        item={content.greeting}
        withTitle
        run={run}
      />

      <SingleText
        label="The letter"
        hint="Line breaks are kept."
        section="letter"
        item={content.items.letter[0] ?? null}
        withTitle
        rows={14}
        run={run}
      />

      <SlidesEditor content={content} run={run} />

      {LIST_SECTIONS.map((config) => (
        <ListEditor
          key={config.section}
          {...config}
          items={content.items[config.section]}
          moments={moments}
          run={run}
        />
      ))}
    </section>
  )
}

type Run = (action: () => Promise<unknown>) => Promise<void>

function SingleText(props: {
  label: string
  hint: string
  section: AnniversarySection
  item: AnniversaryItem | null
  withTitle?: boolean
  rows?: number
  run: Run
}) {
  const [title, setTitle] = useState(props.item?.title ?? '')
  const [body, setBody] = useState(props.item?.body ?? '')
  const dirty = title !== (props.item?.title ?? '') || body !== (props.item?.body ?? '')

  function save() {
    const fields = { title: title.trim() || null, body: body.trim() || null }
    void props.run(() =>
      props.item ? updateItem(props.item.id, fields) : addItem(props.section, { ...fields, photo_path: null, moment_id: null }, 0),
    )
  }

  return (
    <section className="editor-section">
      <h2>{props.label}</h2>
      <p className="muted">{props.hint}</p>
      {props.withTitle && (
        <label className="field">
          <span>Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
      )}
      <label className="field">
        <span>Text</span>
        <textarea rows={props.rows ?? 4} value={body} onChange={(e) => setBody(e.target.value)} />
      </label>
      <button type="button" className="button" disabled={!dirty} onClick={save}>
        {dirty ? 'Save' : 'Saved'}
      </button>
    </section>
  )
}

function SlidesEditor({ content, run }: { content: AnniversaryContent; run: Run }) {
  const urls = useSignedUrls(content.slides.map((s) => s.photo_path))
  const [uploading, setUploading] = useState(false)
  const ids = content.slides.map((s) => s.id)

  return (
    <section className="editor-section">
      <h2>Photo slideshow</h2>
      <p className="muted">Shown in this order. Captions are optional.</p>
      <div className="editor-list">
        {content.slides.map((slide, i) => (
          <div key={slide.id} className="editor-row">
            <div className="editor-thumb">{urls[slide.photo_path] && <img src={urls[slide.photo_path]} alt="" />}</div>
            <CaptionInput
              value={slide.caption ?? ''}
              onSave={(caption) => run(() => updateSlideCaption(slide.id, caption.trim() || null))}
            />
            <RowActions
              index={i}
              count={ids.length}
              onMove={(to) => run(() => saveOrder('anniversary_slides', move(ids, i, to)))}
              onDelete={() => confirm('Delete this photo from the slideshow?') && run(() => deleteSlide(slide))}
            />
          </div>
        ))}
      </div>
      {uploading && <p className="muted">Uploading…</p>}
      <PhotoPicker
        label="+ Add photos"
        className="button button-soft"
        onPicked={(photos) => {
          setUploading(true)
          void run(async () => {
            const failed = await addSlides(photos, ids.length)
            photos.forEach((p) => URL.revokeObjectURL(p.previewUrl))
            if (failed) throw new Error(`${failed} uploads failed`)
          }).finally(() => setUploading(false))
        }}
      />
    </section>
  )
}

function CaptionInput({ value, onSave }: { value: string; onSave: (value: string) => void }) {
  const [text, setText] = useState(value)
  return (
    <input
      className="editor-caption"
      placeholder="Caption (optional)"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => text !== value && onSave(text)}
    />
  )
}

function ListEditor(props: {
  section: ListSection
  label: string
  hint: string
  title: boolean
  photo: boolean
  moment: boolean
  items: AnniversaryItem[]
  moments: MomentWithCover[]
  run: Run
}) {
  const ids = props.items.map((i) => i.id)
  return (
    <section className="editor-section">
      <h2>{props.label}</h2>
      {props.hint && <p className="muted">{props.hint}</p>}
      <div className="editor-list">
        {props.items.map((item, i) => (
          <ItemForm
            key={item.id}
            {...props}
            item={item}
            actions={
              <RowActions
                index={i}
                count={ids.length}
                onMove={(to) => props.run(() => saveOrder('anniversary_items', move(ids, i, to)))}
                onDelete={() => confirm('Delete this entry?') && props.run(() => deleteItem(item))}
              />
            }
          />
        ))}
        <ItemForm {...props} item={null} />
      </div>
    </section>
  )
}

/** Edits one entry, or adds a new one when item is null. */
function ItemForm(props: {
  section: ListSection
  title: boolean
  photo: boolean
  moment: boolean
  item: AnniversaryItem | null
  moments: MomentWithCover[]
  items: AnniversaryItem[]
  run: Run
  actions?: ReactNode
}) {
  const { item } = props
  const [title, setTitle] = useState(item?.title ?? '')
  const [body, setBody] = useState(item?.body ?? '')
  const [momentId, setMomentId] = useState(item?.moment_id ?? '')
  const [busy, setBusy] = useState(false)
  const photoUrl = useSignedUrls([item?.photo_path])[item?.photo_path ?? '']

  const dirty =
    title !== (item?.title ?? '') || body !== (item?.body ?? '') || momentId !== (item?.moment_id ?? '')
  const empty = !title.trim() && !body.trim() && !momentId

  function fields(): ItemFields {
    return {
      title: title.trim() || null,
      body: body.trim() || null,
      moment_id: momentId || null,
      photo_path: item?.photo_path ?? null,
    }
  }

  async function save() {
    setBusy(true)
    await props.run(async () => {
      if (item) await updateItem(item.id, fields())
      else {
        await addItem(props.section, fields(), props.items.length)
        setTitle('')
        setBody('')
        setMomentId('')
      }
    })
    setBusy(false)
  }

  return (
    <div className={`editor-item${item ? '' : ' is-new'}`}>
      {!item && <p className="editor-new-label">Add new</p>}
      {props.title && (
        <label className="field">
          <span>Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
      )}
      <label className="field">
        <span>{props.title ? 'Text' : 'Reason'}</span>
        <textarea rows={props.title ? 3 : 2} value={body} onChange={(e) => setBody(e.target.value)} />
      </label>
      {props.moment && (
        <label className="field">
          <span>Linked moment (optional)</span>
          <select value={momentId} onChange={(e) => setMomentId(e.target.value)}>
            <option value="">None</option>
            {props.moments.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title} ({m.date})
              </option>
            ))}
          </select>
        </label>
      )}
      {props.photo && item && (
        <div className="editor-photo">
          {photoUrl && <img src={photoUrl} alt="" />}
          <PhotoPicker
            label={item.photo_path ? 'Replace photo' : '+ Photo'}
            className="button button-soft button-small"
            onPicked={([photo]) => {
              if (!photo) return
              void props.run(async () => {
                const path = await uploadAnniversaryPhoto(photo)
                if (item.photo_path) await removeFiles([item.photo_path])
                await updateItem(item.id, { photo_path: path })
              })
            }}
          />
          {item.photo_path && (
            <button
              type="button"
              className="button button-danger button-small"
              onClick={() =>
                props.run(async () => {
                  await removeFiles([item.photo_path!])
                  await updateItem(item.id, { photo_path: null })
                })
              }
            >
              Remove photo
            </button>
          )}
        </div>
      )}
      <div className="editor-item-actions">
        <button type="button" className="button button-small" disabled={!dirty || empty || busy} onClick={save}>
          {item ? (dirty ? 'Save' : 'Saved') : 'Add'}
        </button>
        {props.actions}
      </div>
      {props.photo && !item && <small className="muted">Save first, then you can add a photo.</small>}
    </div>
  )
}

function RowActions(props: { index: number; count: number; onMove: (to: number) => void; onDelete: () => void }) {
  return (
    <div className="row-actions">
      <button type="button" disabled={props.index === 0} onClick={() => props.onMove(props.index - 1)} aria-label="Move up">
        ↑
      </button>
      <button
        type="button"
        disabled={props.index === props.count - 1}
        onClick={() => props.onMove(props.index + 1)}
        aria-label="Move down"
      >
        ↓
      </button>
      <button type="button" onClick={props.onDelete} aria-label="Delete">
        ×
      </button>
    </div>
  )
}

function move(ids: string[], from: number, to: number) {
  const next = [...ids]
  const [id] = next.splice(from, 1)
  next.splice(to, 0, id)
  return next
}

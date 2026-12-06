import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router'
import EnvelopeWelcome from '../components/EnvelopeWelcome'
import HeartRain from '../components/HeartRain'
import {
  CHAPTERS,
  loadAnniversary,
  type AnniversaryContent,
  type AnniversaryItem,
  type AnniversarySlide,
  type ChapterKey,
} from '../lib/anniversary'
import { modeAt, useSiteMode } from '../lib/mode'
import { formatDate } from '../lib/moments'
import { markWelcomeSeen, useProfile } from '../lib/profile'
import { useSignedUrls } from '../lib/storage'

const FALLBACK_TITLE = 'Happy anniversary'

/**
 * The anniversary experience: a cover, then one chapter per screen (only chapters that
 * have content). Prev/Next at the bottom, dots to jump. Plays the envelope welcome once.
 */
export default function AnniversaryPage() {
  const [content, setContent] = useState<AnniversaryContent | null>(null)
  const [failed, setFailed] = useState(false)
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [params] = useSearchParams()
  const profile = useProfile()
  const mode = useSiteMode()
  const [welcomeDone, setWelcomeDone] = useState(false)
  const [rain, setRain] = useState(0)
  const stopRain = useCallback(() => setRain(0), [])

  useEffect(() => {
    loadAnniversary()
      .then(setContent)
      .catch(() => setFailed(true))
  }, [])

  const chapters = useMemo(
    () => (content ? CHAPTERS.filter((c) => chapterHasContent(content, c.key)) : []),
    [content],
  )

  // Welcome: once per user during the real week; `?welcome=1` replays it for previewing.
  const inRealWindow = modeAt(Date.now()) === 'anniversary'
  const wantsWelcome =
    params.get('welcome') === '1' || (inRealWindow && profile !== null && !profile.first_seen_anniversary_at)
  const showWelcome = content !== null && wantsWelcome && !welcomeDone

  function finishWelcome() {
    setWelcomeDone(true)
    if (inRealWindow && profile && !profile.first_seen_anniversary_at) void markWelcomeSeen(profile.id)
  }

  function go(next: number) {
    const clamped = Math.max(0, Math.min(chapters.length, next))
    setDirection(clamped > index ? 1 : -1)
    setIndex(clamped)
    window.scrollTo({ top: 0 })
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (showWelcome || document.querySelector('.viewer')) return
      if (e.key === 'ArrowRight') go(index + 1)
      if (e.key === 'ArrowLeft') go(index - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (failed) return <section className="page muted">Couldn’t load this page. Please try again.</section>
  if (!content) return <section className="anniversary gradient-bg" />

  const title = content.greeting?.title || FALLBACK_TITLE
  const chapter = index > 0 ? chapters[index - 1] : null

  return (
    <div className="anniversary gradient-bg">
      <div className="anniversary-top">
        {/* After the week (or in preview) there's a way back to the regular site. */}
        {mode === 'regular' ? (
          <Link to="/" className="back-link">← Home</Link>
        ) : (
          <span />
        )}
        {profile?.is_builder && (
          <Link to="/anniversary/edit" className="button button-soft button-small">
            Edit
          </Link>
        )}
      </div>

      <AnimatePresence mode="wait" custom={direction} initial={false}>
        <motion.section
          key={chapter?.key ?? 'cover'}
          className="chapter"
          custom={direction}
          initial={{ opacity: 0, x: direction * 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction * -40 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {chapter === null ? (
            <Cover
              title={title}
              body={content.greeting?.body ?? null}
              empty={chapters.length === 0}
              onBegin={() => {
                setRain((n) => n + 1)
                go(1)
              }}
            />
          ) : (
            <>
              <p className="chapter-number">
                Chapter {index} of {chapters.length}
              </p>
              <h2 className="chapter-title">{chapter.title}</h2>
              <ChapterBody chapterKey={chapter.key} content={content} />
            </>
          )}
        </motion.section>
      </AnimatePresence>

      {index > 0 && (
        <nav className="chapter-nav" aria-label="Chapters">
          <button type="button" className="chapter-arrow" onClick={() => go(index - 1)} aria-label="Previous chapter">
            ←
          </button>
          <div className="chapter-dots">
            {chapters.map((c, i) => (
              <button
                key={c.key}
                type="button"
                className={`chapter-dot${i + 1 === index ? ' is-active' : ''}`}
                onClick={() => go(i + 1)}
                aria-label={c.title}
              />
            ))}
          </div>
          <button
            type="button"
            className="chapter-arrow"
            onClick={() => go(index + 1)}
            disabled={index === chapters.length}
            aria-label="Next chapter"
          >
            →
          </button>
        </nav>
      )}

      {/* A new key each time "Begin" is tapped restarts the shower. */}
      {rain > 0 && <HeartRain key={rain} onDone={stopRain} />}

      {showWelcome && (
        <EnvelopeWelcome title={title} body={content.greeting?.body ?? null} onDone={finishWelcome} />
      )}
    </div>
  )
}

function chapterHasContent(content: AnniversaryContent, key: ChapterKey) {
  return key === 'slides' ? content.slides.length > 0 : content.items[key].length > 0
}

function Cover({ title, body, empty, onBegin }: { title: string; body: string | null; empty: boolean; onBegin: () => void }) {
  return (
    <div className="cover">
      <h1 className="cover-title">{title}</h1>
      {body && <p className="cover-body">{body}</p>}
      {empty ? (
        <p className="muted">Nothing here yet.</p>
      ) : (
        <button type="button" className="button" onClick={onBegin}>
          Begin
        </button>
      )}
    </div>
  )
}

function ChapterBody({ chapterKey, content }: { chapterKey: ChapterKey; content: AnniversaryContent }) {
  if (chapterKey === 'slides') return <Slideshow slides={content.slides} />
  const items = content.items[chapterKey]
  if (chapterKey === 'letter') return <Letter items={items} />
  if (chapterKey === 'reason') return <Reasons items={items} />
  if (chapterKey === 'looking_forward') return <ScatteredNotes items={items} />
  return <ItemCards items={items} moments={content.moments} />
}

function Letter({ items }: { items: AnniversaryItem[] }) {
  return (
    <div className="letter">
      {items.map((item) => (
        <article key={item.id} className="letter-paper">
          {item.title && <h3 className="letter-title">{item.title}</h3>}
          <p className="letter-body">{item.body}</p>
        </article>
      ))}
    </div>
  )
}

function Reasons({ items }: { items: AnniversaryItem[] }) {
  return (
    <ol className="reasons">
      {items.map((item, i) => (
        <motion.li
          key={item.id}
          className="reason"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5, delay: Math.min(i, 3) * 0.08 }}
        >
          <span className="reason-number">{i + 1}</span>
          <div>
            {item.title && <h3>{item.title}</h3>}
            {item.body && <p>{item.body}</p>}
          </div>
        </motion.li>
      ))}
    </ol>
  )
}

function ItemCards({ items, moments }: { items: AnniversaryItem[]; moments: AnniversaryContent['moments'] }) {
  const urls = useSignedUrls(
    items.map((item) => item.photo_path ?? (item.moment_id ? moments[item.moment_id]?.cover?.thumb_path : null)),
  )
  return (
    <div className="item-cards">
      {items.map((item, i) => {
        const moment = item.moment_id ? moments[item.moment_id] : undefined
        const photo = item.photo_path ?? moment?.cover?.thumb_path
        const heading = item.title || moment?.title
        return (
          <motion.article
            key={item.id}
            className="item-card"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, delay: Math.min(i, 2) * 0.08 }}
          >
            {photo && urls[photo] && <img src={urls[photo]} alt="" loading="lazy" />}
            <div className="item-card-text">
              {heading && <h3>{heading}</h3>}
              {moment && (
                <p className="muted item-card-meta">
                  {formatDate(moment.date)}
                  {moment.location_name && ` · ${moment.location_name}`}
                </p>
              )}
              {item.body && <p>{item.body}</p>}
            </div>
          </motion.article>
        )
      })}
    </div>
  )
}

const NOTE_TINTS = ['#ffffff', '#fff1f5', '#fdf0e6', '#f4eefb', '#fffaf0']

/** Small seeded random numbers from a string, so each note keeps its spot between visits. */
function seeded(id: string) {
  let h = 2166136261
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

/**
 * "Things I'm looking forward to": the same cards, but scattered at odd angles, sizes and
 * offsets, like notes dropped on a table. Tap one to straighten it.
 */
function ScatteredNotes({ items }: { items: AnniversaryItem[] }) {
  const urls = useSignedUrls(items.map((item) => item.photo_path))
  return (
    <div className="scatter">
      {items.map((item, i) => {
        const rand = seeded(item.id)
        // Alternate the lean so neighbours tip opposite ways, then vary the amount.
        const rotate = (i % 2 ? 1 : -1) * (2 + rand() * 6)
        const style = {
          '--w': `${52 + rand() * 30}%`,
          '--x': rand().toFixed(3),
          '--w-wide': `${210 + Math.round(rand() * 120)}px`,
          '--dy': `${Math.round(rand() * 90 - 45)}px`,
          '--dx': `${Math.round(rand() * 70 - 35)}px`,
          '--size': (0.95 + rand() * 0.25).toFixed(2),
          background: NOTE_TINTS[Math.floor(rand() * NOTE_TINTS.length)],
        } as CSSProperties
        return (
          <motion.article
            key={item.id}
            className="scatter-note"
            style={style}
            initial={{ opacity: 0, scale: 0.85, rotate: rotate * 2 }}
            whileInView={{ opacity: 1, scale: 1, rotate }}
            whileTap={{ rotate: 0, scale: 1.04, zIndex: 5 }}
            whileHover={{ rotate: 0, scale: 1.04, zIndex: 5 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ type: 'spring', stiffness: 140, damping: 16, delay: Math.min(i, 4) * 0.07 }}
          >
            {item.photo_path && urls[item.photo_path] && <img src={urls[item.photo_path]} alt="" loading="lazy" />}
            <div className="scatter-note-text">
              {item.title && <h3>{item.title}</h3>}
              {item.body && <p>{item.body}</p>}
            </div>
          </motion.article>
        )
      })}
    </div>
  )
}

/** Swipe-only slideshow: native scroll-snap, caption under each photo. */
function Slideshow({ slides }: { slides: AnniversarySlide[] }) {
  const urls = useSignedUrls(slides.map((s) => s.photo_path))
  const [current, setCurrent] = useState(0)
  return (
    <div className="slideshow">
      <div
        className="slideshow-track"
        onScroll={(e) => {
          const el = e.currentTarget
          setCurrent(Math.round(el.scrollLeft / el.clientWidth))
        }}
      >
        {slides.map((slide, i) => (
          <figure key={slide.id} className="slide">
            {Math.abs(i - current) <= 2 && urls[slide.photo_path] && <img src={urls[slide.photo_path]} alt="" />}
            {slide.caption && <figcaption>{slide.caption}</figcaption>}
          </figure>
        ))}
      </div>
      <p className="muted slideshow-count">
        {current + 1} / {slides.length}
        {current === 0 && slides.length > 1 && ' · swipe →'}
      </p>
    </div>
  )
}

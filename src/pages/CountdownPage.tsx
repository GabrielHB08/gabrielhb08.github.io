import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { categoryLabel, formatWhen, listEvents, sortEvents, type EventRow, type Occurrence } from '../lib/events'

/** Re-renders every second so the countdowns tick. */
function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}

/** Live countdowns to upcoming events, soonest first; past one-time events tucked away. */
export default function CountdownPage() {
  const [events, setEvents] = useState<EventRow[] | null>(null)
  const [error, setError] = useState(false)
  const now = useNow()

  useEffect(() => {
    listEvents()
      .then(setEvents)
      .catch(() => setError(true))
  }, [])

  // Re-sort once a minute is plenty; the ticking itself doesn't change the order.
  const minute = Math.floor(now.getTime() / 60000)
  const sorted = useMemo(
    () => (events ? sortEvents(events, new Date(minute * 60000)) : null),
    [events, minute],
  )

  if (error) return <section className="page muted">Couldn’t load the countdowns. Please try again.</section>
  if (!sorted) return <section className="page muted">Loading…</section>

  const [next, ...rest] = sorted.upcoming

  return (
    <section className="page countdown-page">
      <h1>Countdown</h1>

      {!next && (
        <div className="empty">
          <p>Nothing to count down to yet.</p>
          <Link to="/countdown/new" className="button">Add an event</Link>
        </div>
      )}

      {next && <EventCard occurrence={next} now={now} hero />}

      {rest.length > 0 && (
        <div className="countdown-list">
          {rest.map((o, i) => (
            <motion.div
              key={o.event.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: Math.min(i, 6) * 0.05 }}
            >
              <EventCard occurrence={o} now={now} />
            </motion.div>
          ))}
        </div>
      )}

      {sorted.past.length > 0 && (
        <details className="countdown-past">
          <summary>Past events ({sorted.past.length})</summary>
          <div className="countdown-list">
            {sorted.past.map((o) => (
              <EventCard key={o.event.id} occurrence={o} now={now} />
            ))}
          </div>
        </details>
      )}

      <Link to="/countdown/new" className="fab" aria-label="Add an event" />
    </section>
  )
}

function EventCard({ occurrence: o, now, hero }: { occurrence: Occurrence; now: Date; hero?: boolean }) {
  const { event } = o
  return (
    <Link
      to={`/countdown/${event.id}/edit`}
      className={`event-card cat-${event.category}${hero ? ' is-hero' : ''}`}
    >
      <div className="event-head">
        <span className="event-chip">{categoryLabel(event.category)}</span>
        {event.repeats_yearly && <span className="event-repeat">every year</span>}
      </div>
      <h2 className="event-title">
        {event.emoji && <span className="event-emoji">{event.emoji}</span>}
        {event.title}
      </h2>
      <p className="event-when">{formatWhen(o)}</p>
      <TimeLeft occurrence={o} now={now} />
      {hero && event.notes && <p className="event-notes">{event.notes}</p>}
    </Link>
  )
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Big days with small h/m/s underneath; under a day the h/m/s go big. */
function TimeLeft({ occurrence: o, now }: { occurrence: Occurrence; now: Date }) {
  if (o.end <= now) {
    const days = Math.floor((now.getTime() - o.start.getTime()) / 86400000)
    return <p className="time-left is-past">{days <= 1 ? 'Yesterday' : `${days} days ago`}</p>
  }
  if (o.start <= now) return <p className="time-left"><span className="time-big">It’s today!</span></p>

  const total = Math.floor((o.start.getTime() - now.getTime()) / 1000)
  const days = Math.floor(total / 86400)
  const hms = `${Math.floor((total % 86400) / 3600)}h ${pad(Math.floor((total % 3600) / 60))}m ${pad(total % 60)}s`

  if (days === 0) {
    return (
      <p className="time-left">
        <span className="time-big">{hms}</span>
        <span className="time-small">to go</span>
      </p>
    )
  }
  return (
    <p className="time-left">
      <span className="time-big">
        {days} {days === 1 ? 'day' : 'days'}
      </span>
      <span className="time-small">{hms}</span>
    </p>
  )
}

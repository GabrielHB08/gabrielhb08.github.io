import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../lib/auth'
import { ANNIVERSARY_END } from '../lib/mode'
import { useProfile } from '../lib/profile'
import { listMoments, monthLabel, formatDate, type MomentWithCover } from '../lib/moments'
import { useSignedUrls } from '../lib/storage'
import { supabase } from '../lib/supabase'

/**
 * Regular-mode home: pastel hero, then the montage of moments grouped by month.
 * The hero is a placeholder until the visual pass (photo collage + scroll transition).
 */
export default function HomePage() {
  const [moments, setMoments] = useState<MomentWithCover[] | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState(false)
  const { signOut } = useAuth()
  const profile = useProfile()
  const anniversaryOver = Date.now() >= ANNIVERSARY_END

  useEffect(() => {
    listMoments()
      .then(setMoments)
      .catch(() => setError(true))
    supabase
      .from('messages')
      .select('text')
      .then(({ data }) => {
        if (data?.length) setMessage(data[Math.floor(Math.random() * data.length)].text)
      })
  }, [])

  const covers = useSignedUrls((moments ?? []).map((m) => m.cover?.thumb_path))
  const groups = useMemo(() => groupByMonth(moments ?? []), [moments])

  return (
    <>
      <header className="hero gradient-bg">
        <h1 className="hero-title">Our time together</h1>
        {message && <p className="hero-message">{message}</p>}
      </header>

      <section className="page montage-page">
        {error && <p className="form-error">Couldn’t load moments. Pull to refresh or try again.</p>}
        {moments === null && !error && <p className="muted">Loading…</p>}
        {moments?.length === 0 && (
          <div className="empty">
            <p className="muted">No moments yet.</p>
            <Link to="/moments/new" className="button">Add the first one</Link>
          </div>
        )}

        {groups.map(([label, items]) => (
          <section key={label} className="month">
            <h2 className="month-label">{label}</h2>
            <div className="masonry">
              {items.map((moment) => (
                <Link key={moment.id} to={`/moments/${moment.id}`} className="moment-card">
                  {moment.cover && (
                    <div
                      className="moment-card-photo"
                      style={{ aspectRatio: `${moment.cover.width} / ${moment.cover.height}` }}
                    >
                      {covers[moment.cover.thumb_path] && (
                        <img src={covers[moment.cover.thumb_path]} alt="" loading="lazy" />
                      )}
                    </div>
                  )}
                  <div className="moment-card-text">
                    <h3>{moment.title}</h3>
                    <p className="muted">
                      {formatDate(moment.date)}
                      {moment.location_name && ` · ${moment.location_name}`}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}

        <div className="home-footer">
          {/* Before the week only the builder sees these; afterwards the anniversary
              stays reachable for both, but quietly. */}
          {(profile?.is_builder || anniversaryOver) && <Link to="/anniversary">Our anniversary</Link>}
          {profile?.is_builder && <Link to="/anniversary/edit">Edit anniversary</Link>}
          <button type="button" className="logout" onClick={signOut}>
            Log out
          </button>
        </div>
      </section>

      <Link to="/moments/new" className="fab" aria-label="Add a moment" />
    </>
  )
}

function groupByMonth(moments: MomentWithCover[]) {
  const groups = new Map<string, MomentWithCover[]>()
  for (const moment of moments) {
    const label = monthLabel(moment.date)
    groups.set(label, [...(groups.get(label) ?? []), moment])
  }
  return [...groups.entries()]
}

import { useEffect, useState } from 'react'
import { searchPlaces, type Place } from '../lib/geocode'

type Props = {
  name: string
  hasCoordinates: boolean
  onChange: (value: { name: string; lat: number | null; lng: number | null }) => void
}

/** Type a place, pick a match to pin it on the map. Typing again clears the pin. */
export default function LocationField({ name, hasCoordinates, onChange }: Props) {
  const [query, setQuery] = useState<string | null>(null) // null = not searching
  const [results, setResults] = useState<Place[]>([])
  const [status, setStatus] = useState<'idle' | 'searching' | 'error'>('idle')

  useEffect(() => {
    if (query === null || query.trim().length < 3) {
      setResults([])
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(() => {
      setStatus('searching')
      searchPlaces(query, controller.signal)
        .then((places) => {
          setResults(places)
          setStatus('idle')
        })
        .catch((error) => {
          if (error.name !== 'AbortError') setStatus('error')
        })
    }, 600)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  function pick(place: Place) {
    onChange({ name: place.name, lat: place.lat, lng: place.lng })
    setQuery(null)
    setResults([])
  }

  return (
    <div className="field location-field">
      <span>Location</span>
      <input
        value={query ?? name}
        placeholder="Search for a place"
        onChange={(e) => {
          setQuery(e.target.value)
          onChange({ name: e.target.value, lat: null, lng: null })
        }}
        autoComplete="off"
      />
      {hasCoordinates && query === null && <small className="muted">📍 Pinned on the map</small>}
      {status === 'searching' && <small className="muted">Searching…</small>}
      {status === 'error' && <small className="muted">Place search isn’t working right now.</small>}
      {results.length > 0 && (
        <ul className="location-results">
          {results.map((place) => (
            <li key={`${place.lat},${place.lng}`}>
              <button type="button" onClick={() => pick(place)}>
                {place.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

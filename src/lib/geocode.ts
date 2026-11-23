export type Place = { name: string; lat: number; lng: number }

/**
 * Place search via OpenStreetMap Nominatim (free, no key). Their usage policy allows
 * light use like this: at most ~1 request per second, so callers debounce input.
 */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim()
  if (q.length < 3) return []
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.searchParams.set('q', q)
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('limit', '5')
  url.searchParams.set('accept-language', 'en')

  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Place search failed (${res.status})`)
  const rows: { display_name: string; lat: string; lon: string }[] = await res.json()
  return rows.map((r) => ({
    name: shorten(r.display_name),
    lat: Number(r.lat),
    lng: Number(r.lon),
  }))
}

/** "Eiffel Tower, 5, Avenue …, Paris, Île-de-France, France" → first two and last part. */
function shorten(displayName: string) {
  const parts = displayName.split(',').map((p) => p.trim())
  if (parts.length <= 3) return parts.join(', ')
  return [parts[0], parts[parts.length - 3], parts[parts.length - 1]].join(', ')
}

import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

export type SiteMode = 'anniversary' | 'regular'

// Dec 10 00:00 → Dec 17 23:59:59 America/Chicago (CST, UTC−6) in 2026.
// The end is exclusive: Dec 18 00:00 Chicago time.
const WINDOW_START = Date.parse('2026-12-10T06:00:00Z')
const WINDOW_END = Date.parse('2026-12-18T06:00:00Z')
export const ANNIVERSARY_END = WINDOW_END

const PREVIEW_KEY = 'preview-mode'

export function modeAt(now: number): SiteMode {
  return now >= WINDOW_START && now < WINDOW_END ? 'anniversary' : 'regular'
}

function readPreview(): SiteMode | null {
  try {
    const value = sessionStorage.getItem(PREVIEW_KEY)
    return value === 'anniversary' || value === 'regular' ? value : null
  } catch {
    return null
  }
}

/**
 * The current site mode. `?preview=anniversary` or `?preview=regular` overrides it for
 * this browser tab (`?preview=off` clears it). Only used behind login.
 */
export function useSiteMode(): SiteMode {
  const [params] = useSearchParams()
  const [now, setNow] = useState(() => Date.now())

  const param = params.get('preview')
  if (param) {
    try {
      if (param === 'anniversary' || param === 'regular') sessionStorage.setItem(PREVIEW_KEY, param)
      else if (param === 'off') sessionStorage.removeItem(PREVIEW_KEY)
    } catch {
      // Private browsing can block storage; the URL parameter still works for this page.
    }
  }

  // Re-check every minute so the switch at midnight happens without a reload.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(id)
  }, [])

  const preview =
    param === 'anniversary' || param === 'regular' ? param : param === 'off' ? null : readPreview()
  return preview ?? modeAt(now)
}

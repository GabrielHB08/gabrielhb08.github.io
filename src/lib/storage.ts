import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export const BUCKET = 'photos'

// Signed URLs are valid for 1 hour; reuse them for 50 minutes.
const URL_TTL_SECONDS = 60 * 60
const REUSE_MS = 50 * 60 * 1000
const cache = new Map<string, { url: string; expires: number }>()

/** Signed URLs for private photos, batched and cached. Unknown paths map to undefined. */
export async function signedUrls(paths: string[]): Promise<Record<string, string>> {
  const now = Date.now()
  const result: Record<string, string> = {}
  const missing: string[] = []
  for (const path of new Set(paths)) {
    const hit = cache.get(path)
    if (hit && hit.expires > now) result[path] = hit.url
    else missing.push(path)
  }
  if (missing.length) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(missing, URL_TTL_SECONDS)
    if (error) throw error
    for (const item of data) {
      if (item.path && item.signedUrl) {
        result[item.path] = item.signedUrl
        cache.set(item.path, { url: item.signedUrl, expires: now + REUSE_MS })
      }
    }
  }
  return result
}

/** React hook: signed URLs for a list of storage paths. */
export function useSignedUrls(paths: (string | null | undefined)[]) {
  const key = paths.filter(Boolean).join('|')
  const [urls, setUrls] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!key) return
    let cancelled = false
    signedUrls(key.split('|'))
      .then((next) => !cancelled && setUrls(next))
      .catch((error) => console.error('Could not sign photo URLs', error))
    return () => {
      cancelled = true
    }
  }, [key])

  return urls
}

export async function uploadFile(path: string, blob: Blob) {
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
  if (error) throw error
}

export async function removeFiles(paths: string[]) {
  if (!paths.length) return
  const { error } = await supabase.storage.from(BUCKET).remove(paths)
  if (error) throw error
  for (const path of paths) cache.delete(path)
}

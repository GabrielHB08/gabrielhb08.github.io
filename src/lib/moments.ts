import { mapLimit, type ProcessedPhoto } from './photos'
import { removeFiles, uploadFile } from './storage'
import { supabase, type Tables } from './supabase'

export type Moment = Tables<'moments'>
export type MomentPhoto = Tables<'moment_photos'>
export type MomentWithCover = Moment & {
  cover: Pick<MomentPhoto, 'id' | 'thumb_path' | 'width' | 'height'> | null
}
export type MomentDetails = Pick<
  Moment,
  'title' | 'description' | 'date' | 'location_name' | 'lat' | 'lng'
>

/** All moments, newest first, each with its cover (or first photo) for the montage. */
export async function listMoments(): Promise<MomentWithCover[]> {
  const { data, error } = await supabase
    .from('moments')
    .select('*, moment_photos!moment_photos_moment_id_fkey(id, thumb_path, width, height, taken_at, sort_order, created_at)')
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw error

  return data.map(({ moment_photos: photos, ...moment }) => {
    const sorted = [...photos].sort(comparePhotos)
    const cover = sorted.find((p) => p.id === moment.cover_photo_id) ?? sorted[0] ?? null
    return { ...moment, cover }
  })
}

export async function getMoment(id: string) {
  const [moment, photos] = await Promise.all([
    supabase.from('moments').select('*').eq('id', id).maybeSingle(),
    supabase
      .from('moment_photos')
      .select('*')
      .eq('moment_id', id)
      // Same order as comparePhotos: date taken, then the order they were picked in.
      .order('taken_at', { ascending: true, nullsFirst: false })
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ])
  if (moment.error) throw moment.error
  if (photos.error) throw photos.error
  return moment.data ? { moment: moment.data, photos: photos.data } : null
}

export async function createMoment(details: MomentDetails): Promise<Moment> {
  const { data, error } = await supabase.from('moments').insert(details).select().single()
  if (error) throw error
  return data
}

export async function updateMoment(id: string, changes: Partial<MomentDetails> & { cover_photo_id?: string | null }) {
  const { error } = await supabase.from('moments').update(changes).eq('id', id)
  if (error) throw error
}

/** Uploads processed photos to a moment. Returns how many failed. */
export async function addPhotos(
  momentId: string,
  photos: ProcessedPhoto[],
  onProgress?: (done: number, total: number) => void,
  /** sort_order of the first new photo (the number of photos the moment already has). */
  startOrder = 0,
) {
  let done = 0
  const results = await mapLimit(photos, 3, async (photo, index) => {
    const base = `moments/${momentId}/${photo.id}`
    const photoPath = `${base}.jpg`
    const thumbPath = `${base}_thumb.jpg`
    await uploadFile(photoPath, photo.full)
    await uploadFile(thumbPath, photo.thumb)
    const { error } = await supabase.from('moment_photos').insert({
      id: photo.id,
      moment_id: momentId,
      photo_path: photoPath,
      thumb_path: thumbPath,
      width: photo.width,
      height: photo.height,
      taken_at: photo.takenAt?.toISOString() ?? null,
      sort_order: startOrder + index,
    })
    if (error) {
      await removeFiles([photoPath, thumbPath]).catch(() => {})
      throw error
    }
    onProgress?.(++done, photos.length)
  })
  return results.filter((r) => r.status === 'rejected').length
}

export async function deletePhoto(photo: Pick<MomentPhoto, 'id' | 'photo_path' | 'thumb_path'>) {
  await removeFiles([photo.photo_path, photo.thumb_path])
  const { error } = await supabase.from('moment_photos').delete().eq('id', photo.id)
  if (error) throw error
}

/** Deletes a moment, its photo rows (cascade) and its files in storage. */
export async function deleteMoment(id: string) {
  const { data: files, error: listError } = await supabase.storage
    .from('photos')
    .list(`moments/${id}`, { limit: 1000 })
  if (listError) throw listError
  await removeFiles(files.map((f) => `moments/${id}/${f.name}`))
  const { error } = await supabase.from('moments').delete().eq('id', id)
  if (error) throw error
}

type Sortable = Pick<MomentPhoto, 'taken_at' | 'sort_order' | 'created_at'>

function comparePhotos(a: Sortable, b: Sortable) {
  if (a.taken_at && b.taken_at && a.taken_at !== b.taken_at) return a.taken_at < b.taken_at ? -1 : 1
  if (a.taken_at && !b.taken_at) return -1
  if (!a.taken_at && b.taken_at) return 1
  if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order
  return a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0
}

/** "March 2026" style label for grouping, from a YYYY-MM-DD date. */
export function monthLabel(date: string) {
  const [y, m] = date.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

/** "March 14, 2026" from a YYYY-MM-DD date (no time zone shifting). */
export function formatDate(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

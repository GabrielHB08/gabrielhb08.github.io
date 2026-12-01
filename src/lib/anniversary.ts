import type { Database } from './database.types'
import { listMoments, type MomentWithCover } from './moments'
import { mapLimit, type ProcessedPhoto } from './photos'
import { removeFiles, uploadFile } from './storage'
import { supabase, type Tables } from './supabase'

export type AnniversarySection = Database['public']['Enums']['anniversary_section']
export type AnniversaryItem = Tables<'anniversary_items'>
export type AnniversarySlide = Tables<'anniversary_slides'>

/** Chapter order and the titles shown in the chapter view. */
export const CHAPTERS = [
  { key: 'letter', title: 'A letter for you' },
  { key: 'slides', title: 'Our photos' },
  { key: 'reason', title: 'Reasons I love you' },
  { key: 'favorite_moment', title: 'Favorite moments and trips' },
  { key: 'looking_forward', title: 'Things I’m looking forward to' },
] as const

export type ChapterKey = (typeof CHAPTERS)[number]['key']

export type AnniversaryContent = {
  greeting: AnniversaryItem | null
  items: Record<Exclude<AnniversarySection, 'greeting'>, AnniversaryItem[]>
  slides: AnniversarySlide[]
  /** Moments referenced by items, by id (for their cover photo, title and date). */
  moments: Record<string, MomentWithCover>
}

export async function loadAnniversary(): Promise<AnniversaryContent> {
  const [items, slides] = await Promise.all([
    supabase.from('anniversary_items').select('*').order('sort_order').order('created_at'),
    supabase.from('anniversary_slides').select('*').order('sort_order').order('created_at'),
  ])
  if (items.error) throw items.error
  if (slides.error) throw slides.error

  const grouped: AnniversaryContent['items'] = {
    letter: [],
    reason: [],
    favorite_moment: [],
    looking_forward: [],
    trip: [],
  }
  let greeting: AnniversaryItem | null = null
  for (const item of items.data) {
    if (item.section === 'greeting') greeting ??= item
    // Trips were merged into favorite moments (migration 20261201120000); fold in any
    // stragglers so nothing is ever hidden.
    else if (item.section === 'trip') grouped.favorite_moment.push(item)
    else grouped[item.section].push(item)
  }

  const moments: Record<string, MomentWithCover> = {}
  if (items.data.some((i) => i.moment_id)) {
    for (const moment of await listMoments()) moments[moment.id] = moment
  }

  return { greeting, items: grouped, slides: slides.data, moments }
}

// ---------- Editing (builder only; RLS rejects everyone else) ----------

export type ItemFields = Pick<AnniversaryItem, 'title' | 'body' | 'photo_path' | 'moment_id'>

export async function addItem(section: AnniversarySection, fields: ItemFields, sortOrder: number) {
  const { data, error } = await supabase
    .from('anniversary_items')
    .insert({ section, ...fields, sort_order: sortOrder })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateItem(id: string, fields: Partial<ItemFields>) {
  const { error } = await supabase.from('anniversary_items').update(fields).eq('id', id)
  if (error) throw error
}

export async function deleteItem(item: AnniversaryItem) {
  if (item.photo_path) await removeFiles([item.photo_path])
  const { error } = await supabase.from('anniversary_items').delete().eq('id', item.id)
  if (error) throw error
}

/** Rewrites sort_order so it matches the given order. */
export async function saveOrder(table: 'anniversary_items' | 'anniversary_slides', ids: string[]) {
  const results = await Promise.all(
    ids.map((id, index) => supabase.from(table).update({ sort_order: index }).eq('id', id)),
  )
  const failed = results.find((r) => r.error)
  if (failed?.error) throw failed.error
}

export async function uploadAnniversaryPhoto(photo: ProcessedPhoto) {
  const path = `anniversary/${photo.id}.jpg`
  await uploadFile(path, photo.full)
  return path
}

export async function addSlides(photos: ProcessedPhoto[], startOrder: number) {
  const results = await mapLimit(photos, 3, async (photo, index) => {
    const path = await uploadAnniversaryPhoto(photo)
    const { error } = await supabase
      .from('anniversary_slides')
      .insert({ id: photo.id, photo_path: path, sort_order: startOrder + index })
    if (error) {
      await removeFiles([path]).catch(() => {})
      throw error
    }
  })
  return results.filter((r) => r.status === 'rejected').length
}

export async function updateSlideCaption(id: string, caption: string | null) {
  const { error } = await supabase.from('anniversary_slides').update({ caption }).eq('id', id)
  if (error) throw error
}

export async function deleteSlide(slide: AnniversarySlide) {
  await removeFiles([slide.photo_path])
  const { error } = await supabase.from('anniversary_slides').delete().eq('id', slide.id)
  if (error) throw error
}

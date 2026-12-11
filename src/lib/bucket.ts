import { toDateInput } from './photos'
import { supabase, type Tables } from './supabase'

export type BucketItem = Tables<'bucket_items'>
export type BucketFields = Pick<BucketItem, 'title' | 'notes' | 'moment_id' | 'done_on'>

export async function listBucketItems() {
  const { data, error } = await supabase.from('bucket_items').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function addBucketItem(title: string) {
  const { data, error } = await supabase.from('bucket_items').insert({ title }).select().single()
  if (error) throw error
  return data
}

export async function updateBucketItem(id: string, fields: Partial<BucketFields>) {
  const { data, error } = await supabase.from('bucket_items').update(fields).eq('id', id).select().single()
  if (error) throw error
  return data
}

/** Checking off stamps today's date (viewer's own time zone); unchecking clears it. */
export async function setBucketDone(id: string, done: boolean) {
  const { data, error } = await supabase
    .from('bucket_items')
    .update({ done, done_on: done ? toDateInput(new Date()) : null })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteBucketItem(id: string) {
  const { error } = await supabase.from('bucket_items').delete().eq('id', id)
  if (error) throw error
}

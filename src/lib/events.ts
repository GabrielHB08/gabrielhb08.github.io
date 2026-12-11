import type { Database } from './database.types'
import { supabase, type Tables } from './supabase'

export type EventRow = Tables<'events'>
export type EventCategory = Database['public']['Enums']['event_category']
export type EventFields = Pick<
  EventRow,
  'title' | 'date' | 'start_time' | 'category' | 'repeats_yearly' | 'emoji' | 'notes'
>

/** Fixed categories; each has its own soft tint (see countdown.css `.cat-*`). */
export const CATEGORIES: { value: EventCategory; label: string }[] = [
  { value: 'birthday', label: 'Birthday' },
  { value: 'anniversary', label: 'Anniversary' },
  { value: 'holiday', label: 'Holiday' },
  { value: 'trip', label: 'Trip' },
  { value: 'other', label: 'Other' },
]

export const categoryLabel = (c: EventCategory) => CATEGORIES.find((x) => x.value === c)?.label ?? c

export async function listEvents() {
  const { data, error } = await supabase.from('events').select('*').order('date')
  if (error) throw error
  return data
}

export async function getEvent(id: string) {
  const { data, error } = await supabase.from('events').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export async function createEvent(fields: EventFields) {
  const { error } = await supabase.from('events').insert(fields)
  if (error) throw error
}

export async function updateEvent(id: string, fields: EventFields) {
  const { error } = await supabase.from('events').update(fields).eq('id', id)
  if (error) throw error
}

export async function deleteEvent(id: string) {
  const { error } = await supabase.from('events').delete().eq('id', id)
  if (error) throw error
}

// ---------- Occurrences (all in the viewer's own time zone) ----------

export type Occurrence = {
  event: EventRow
  /** When the countdown reaches zero: the start time, or midnight if there is none. */
  start: Date
  /** Midnight after the event's day; until then it counts as "today". */
  end: Date
}

function occurrenceIn(event: EventRow, year: number): Occurrence {
  const [, month, day] = event.date.split('-').map(Number)
  const [hours = 0, minutes = 0] = (event.start_time ?? '').split(':').map(Number)
  // Feb 29 falls back to Feb 28 in other years.
  const lastDay = new Date(year, month, 0).getDate()
  const d = Math.min(day, lastDay)
  return {
    event,
    start: new Date(year, month - 1, d, hours, minutes),
    end: new Date(year, month - 1, d + 1),
  }
}

/**
 * The next (or current) occurrence. Yearly events roll over to next year once their day
 * is over; one-time events return their only occurrence, even when it has passed.
 */
export function occurrence(event: EventRow, now: Date): Occurrence {
  const year = Number(event.date.slice(0, 4))
  const first = occurrenceIn(event, year)
  if (!event.repeats_yearly || first.end > now) return first
  const thisYear = occurrenceIn(event, now.getFullYear())
  return thisYear.end > now ? thisYear : occurrenceIn(event, now.getFullYear() + 1)
}

/** Splits events into upcoming (soonest first) and past one-time events (latest first). */
export function sortEvents(events: EventRow[], now: Date) {
  const all = events.map((e) => occurrence(e, now))
  const upcoming = all.filter((o) => o.end > now).sort((a, b) => a.start.getTime() - b.start.getTime())
  const past = all.filter((o) => o.end <= now).sort((a, b) => b.start.getTime() - a.start.getTime())
  return { upcoming, past }
}

export function formatWhen(o: Occurrence) {
  const date = o.start.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: o.start.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  })
  if (!o.event.start_time) return date
  return `${date} · ${o.start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
}

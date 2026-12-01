import { useEffect, useState } from 'react'
import { useAuth } from './auth'
import { supabase, type Tables } from './supabase'

export type Profile = Tables<'profiles'>

/** The logged-in user's profile (null while loading or if it doesn't exist). */
export function useProfile() {
  const { session } = useAuth()
  const userId = session?.user.id
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => {
    if (!userId) return
    let active = true
    supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setProfile(data)
      })
    return () => {
      active = false
    }
  }, [userId])

  return profile
}

/** Records that this user has seen the anniversary welcome, so it only plays once. */
export async function markWelcomeSeen(userId: string) {
  await supabase
    .from('profiles')
    .update({ first_seen_anniversary_at: new Date().toISOString() })
    .eq('id', userId)
}

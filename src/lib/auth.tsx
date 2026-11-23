import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './supabase'

type AuthContextValue = {
  session: Session | null
  loading: boolean
  /** Returns an error message, or null on success. */
  signIn: (username: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

const GENERIC_ERROR = 'That username and password don’t match.'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  async function signIn(username: string, password: string) {
    // Usernames map to real emails inside Supabase; the repo never contains them.
    const { data: email, error } = await supabase.rpc('email_for_username', {
      p_username: username,
    })
    if (error) return 'Something went wrong. Please try again.'
    if (!email) return GENERIC_ERROR

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email as string,
      password,
    })
    return signInError ? GENERIC_ERROR : null
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ session, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}

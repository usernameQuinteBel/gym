import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null)
      return
    }
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    setProfile(data ?? null)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      await loadProfile(data.session?.user.id)
      setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      // niet awaiten binnen de callback (aanbevolen door Supabase)
      setTimeout(() => loadProfile(newSession?.user.id), 0)
    })

    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  async function signUp({ email, password, username }) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username, display_name: username },
        emailRedirectTo: window.location.origin,
      },
    })
    if (error) throw mapAuthError(error)
    return data
  }

  async function signIn({ email, password }) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw mapAuthError(error)
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  async function updateProfile(changes) {
    const { data, error } = await supabase
      .from('profiles')
      .update(changes)
      .eq('id', session.user.id)
      .select()
      .single()
    if (error) throw error
    setProfile(data)
  }

  const value = { session, user: session?.user ?? null, profile, loading, signUp, signIn, signOut, updateProfile }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

function mapAuthError(error) {
  const msg = error.message ?? ''
  if (msg.includes('Invalid login credentials')) return new Error('E-mail of wachtwoord is fout.')
  if (msg.includes('Email not confirmed')) return new Error('Bevestig eerst je e-mail via de link in je inbox.')
  if (msg.includes('User already registered')) return new Error('Er bestaat al een account met dit e-mailadres.')
  if (msg.includes('Database error saving new user')) return new Error('Deze gebruikersnaam is al bezet.')
  if (msg.includes('Password should be')) return new Error('Wachtwoord moet minstens 6 tekens hebben.')
  return new Error(msg || 'Er ging iets mis.')
}

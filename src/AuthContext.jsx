import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

const AuthContext = createContext(null)

// Wraps the whole app. Keeps track of who's logged in (session) and
// their profile row (which has the role: staff / parent / student).
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  // True right after someone clicks a "reset password" email link — we
  // need to show a "set new password" screen instead of their normal
  // dashboard until they've done that.
  const [passwordRecovery, setPasswordRecovery] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)
      setSession(newSession)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  function loadProfile(userId) {
    setLoading(true)
    return supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
      .then(({ data }) => {
        setProfile(data)
        setLoading(false)
      })
  }

  useEffect(() => {
    if (!session) {
      setProfile(null)
      setLoading(false)
      return
    }

    loadProfile(session.user.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session])

  function refreshProfile() {
    if (session) return loadProfile(session.user.id)
  }

  return (
    <AuthContext.Provider
      value={{ session, profile, loading, refreshProfile, passwordRecovery, setPasswordRecovery }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

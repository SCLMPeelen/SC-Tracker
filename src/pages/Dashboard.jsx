import { useAuth } from '../AuthContext'
import { supabase } from '../supabaseClient'

// Placeholder for now — the real staff / parent / student screens get
// built in the next two steps. This just proves login + role lookup works.
export default function Dashboard() {
  const { profile } = useAuth()

  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>Welcome, {profile.full_name}</h1>
      <p>
        Logged in as: <strong>{profile.role}</strong>
      </p>
      <button onClick={() => supabase.auth.signOut()}>Sign out</button>
    </div>
  )
}

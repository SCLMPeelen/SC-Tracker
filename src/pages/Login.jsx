import { useState } from 'react'
import { supabase } from '../supabaseClient'
import AppHeader from '../components/AppHeader'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
    setLoading(false)
  }

  return (
    <div>
      <AppHeader />
      <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 1rem' }}>
        <form onSubmit={handleSubmit} className="card" style={{ width: '100%', maxWidth: 360 }}>
          <h2 style={{ marginBottom: '1.25rem' }}>Sign in</h2>

          <div style={{ marginBottom: '1rem' }}>
            <label className="field-label" htmlFor="email">Email</label>
            <input
              id="email"
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div style={{ marginBottom: '1.25rem' }}>
            <label className="field-label" htmlFor="password">Password</label>
            <input
              id="password"
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <p style={{ color: 'crimson', marginBottom: '1rem' }}>{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { supabase } from '../supabaseClient'
import AppHeader from '../components/AppHeader'

export default function Login() {
  const [mode, setMode] = useState('signin') // 'signin' | 'forgot'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
    setLoading(false)
  }

  async function handleForgotPassword(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    setLoading(false)
    setResetSent(true)
  }

  return (
    <div>
      <AppHeader />
      <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 1rem' }}>
        <div className="card" style={{ width: '100%', maxWidth: 360 }}>
          {mode === 'signin' ? (
            <form onSubmit={handleSubmit}>
              <h2 style={{ marginBottom: '1.25rem' }}>Sign in</h2>

              <div style={{ marginBottom: '1rem' }}>
                <label className="field-label" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  className="input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div style={{ marginBottom: '0.5rem' }}>
                <label className="field-label" htmlFor="password">
                  Password
                </label>
                <input
                  id="password"
                  className="input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setMode('forgot')
                  setError('')
                  setResetSent(false)
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'var(--color-primary-light)',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  marginBottom: '1.25rem',
                }}
              >
                Forgot password?
              </button>

              {error && <p style={{ color: 'crimson', marginBottom: '1rem' }}>{error}</p>}

              <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleForgotPassword}>
              <h2 style={{ marginBottom: '1.25rem' }}>Reset password</h2>

              {resetSent ? (
                <p>
                  If an account exists for that email, a password reset link has been sent. Check
                  your inbox.
                </p>
              ) : (
                <>
                  <div style={{ marginBottom: '1.25rem' }}>
                    <label className="field-label" htmlFor="reset-email">
                      Email
                    </label>
                    <input
                      id="reset-email"
                      className="input"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  {error && <p style={{ color: 'crimson', marginBottom: '1rem' }}>{error}</p>}

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading}
                    style={{ width: '100%', marginBottom: '0.75rem' }}
                  >
                    {loading ? 'Sending...' : 'Send reset link'}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  setMode('signin')
                  setError('')
                  setResetSent(false)
                }}
                className="btn btn-secondary"
                style={{ width: '100%' }}
              >
                Back to sign in
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

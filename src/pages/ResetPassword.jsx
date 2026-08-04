import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'
import AppHeader from '../components/AppHeader'

export default function ResetPassword() {
  const { setPasswordRecovery } = useAuth()
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSaving(true)
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })

    if (updateError) {
      setError(updateError.message)
      setSaving(false)
      return
    }

    setSaving(false)
    setPasswordRecovery(false)
  }

  return (
    <div>
      <AppHeader />
      <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 1rem' }}>
        <form onSubmit={handleSubmit} className="card" style={{ width: '100%', maxWidth: 360 }}>
          <h2 style={{ marginBottom: '1.25rem' }}>Set a new password</h2>

          <div className="field-group">
            <label className="field-label" htmlFor="reset-new-password">
              New password
            </label>
            <input
              id="reset-new-password"
              className="input"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="reset-confirm-password">
              Confirm new password
            </label>
            <input
              id="reset-confirm-password"
              className="input"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          {error && <p style={{ color: 'crimson', marginBottom: '1rem' }}>{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={saving} style={{ width: '100%' }}>
            {saving ? 'Saving...' : 'Save new password'}
          </button>
        </form>
      </div>
    </div>
  )
}

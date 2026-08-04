import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import { useAuth } from '../../AuthContext'

export default function AccountSettings() {
  const { session, profile, refreshProfile } = useAuth()
  const [fullName, setFullName] = useState(profile.full_name)
  const [savingName, setSavingName] = useState(false)
  const [nameSaved, setNameSaved] = useState(false)
  const [nameError, setNameError] = useState('')

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordSaved, setPasswordSaved] = useState(false)
  const [passwordError, setPasswordError] = useState('')

  async function handleSaveName(e) {
    e.preventDefault()
    setSavingName(true)
    setNameError('')
    setNameSaved(false)

    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName })
      .eq('id', profile.id)

    if (error) {
      setNameError(error.message)
      setSavingName(false)
      return
    }

    await refreshProfile()
    setSavingName(false)
    setNameSaved(true)
  }

  async function handleChangePassword(e) {
    e.preventDefault()
    setPasswordError('')
    setPasswordSaved(false)

    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.')
      return
    }

    setSavingPassword(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })

    if (error) {
      setPasswordError(error.message)
      setSavingPassword(false)
      return
    }

    setSavingPassword(false)
    setPasswordSaved(true)
    setNewPassword('')
    setConfirmPassword('')
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>Account details</h3>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
          Email: {session.user.email}
        </p>

        <form onSubmit={handleSaveName}>
          <div className="field-group">
            <label className="field-label" htmlFor="account-name">
              Full name
            </label>
            <input
              id="account-name"
              className="input"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          {nameError && <p style={{ color: 'crimson' }}>{nameError}</p>}

          <button type="submit" className="btn btn-primary" disabled={savingName}>
            {savingName ? 'Saving...' : 'Save name'}
          </button>
          {nameSaved && (
            <span style={{ color: 'var(--color-primary-light)', fontSize: '0.85rem', marginLeft: '0.75rem' }}>
              Saved!
            </span>
          )}
        </form>
      </div>

      <div className="card">
        <h3>Change password</h3>

        <form onSubmit={handleChangePassword}>
          <div className="field-group">
            <label className="field-label" htmlFor="new-password">
              New password
            </label>
            <input
              id="new-password"
              className="input"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="confirm-password">
              Confirm new password
            </label>
            <input
              id="confirm-password"
              className="input"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          {passwordError && <p style={{ color: 'crimson' }}>{passwordError}</p>}

          <button type="submit" className="btn btn-primary" disabled={savingPassword}>
            {savingPassword ? 'Saving...' : 'Change password'}
          </button>
          {passwordSaved && (
            <span style={{ color: 'var(--color-primary-light)', fontSize: '0.85rem', marginLeft: '0.75rem' }}>
              Password changed!
            </span>
          )}
        </form>
      </div>
    </div>
  )
}

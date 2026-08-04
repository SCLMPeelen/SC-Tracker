import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

// Lets staff set (or clear) which account is the student's own login.
// This is what makes an older student "take over" from their parent —
// nothing about the parent's link changes, we're just pointing
// student_profile_id at the student's own account.
export default function LinkStudentAccountForm({
  studentId,
  currentStudentProfileId,
  onSaved,
  onCancel,
}) {
  const [studentProfiles, setStudentProfiles] = useState([])
  const [selectedId, setSelectedId] = useState(currentStudentProfileId ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    supabase
      .from('profiles')
      .select('id, full_name')
      .eq('role', 'student')
      .order('full_name')
      .then(({ data }) => setStudentProfiles(data ?? []))
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const { error: updateError } = await supabase
      .from('students')
      .update({ student_profile_id: selectedId || null })
      .eq('id', studentId)

    if (updateError) {
      setError(updateError.message)
      setSaving(false)
      return
    }

    setSaving(false)
    onSaved()
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="field-group">
        <label className="field-label" htmlFor="student-login-select">
          Student's own login
        </label>
        <select
          id="student-login-select"
          className="input"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          <option value="">Not linked yet (parent manages this account)</option>
          {studentProfiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name}
            </option>
          ))}
        </select>
      </div>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving ? 'Saving...' : 'Save'}
      </button>
      <button type="button" className="btn btn-secondary" onClick={onCancel} style={{ marginLeft: '0.5rem' }}>
        Cancel
      </button>
    </form>
  )
}

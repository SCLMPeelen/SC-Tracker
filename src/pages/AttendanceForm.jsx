import { useState } from 'react'
import { supabase } from '../supabaseClient'

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10)
}

// One row per student per session_date, so saving again for the same
// date just overwrites that day's status instead of creating a duplicate.
export default function AttendanceForm({ studentId, onSaved, onCancel }) {
  const [sessionDate, setSessionDate] = useState(todayIsoDate())
  const [status, setStatus] = useState('present')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const {
      data: { user },
    } = await supabase.auth.getUser()

    const { error: upsertError } = await supabase.from('attendance').upsert(
      {
        student_id: studentId,
        session_date: sessionDate,
        status,
        recorded_by: user.id,
      },
      { onConflict: 'student_id,session_date' }
    )

    if (upsertError) {
      setError(upsertError.message)
      setSaving(false)
      return
    }

    setSaving(false)
    onSaved()
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="field-group">
        <label className="field-label" htmlFor="attendance-date">
          Date
        </label>
        <input
          id="attendance-date"
          className="input"
          type="date"
          value={sessionDate}
          onChange={(e) => setSessionDate(e.target.value)}
          required
          style={{ maxWidth: 200 }}
        />
      </div>

      <div className="field-group" style={{ display: 'flex', gap: '1.25rem' }}>
        <label className="checkbox-row">
          <input
            type="radio"
            name="status"
            value="present"
            checked={status === 'present'}
            onChange={() => setStatus('present')}
          />
          Present
        </label>
        <label className="checkbox-row">
          <input
            type="radio"
            name="status"
            value="absent"
            checked={status === 'absent'}
            onChange={() => setStatus('absent')}
          />
          Absent
        </label>
      </div>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving ? 'Saving...' : 'Save attendance'}
      </button>
      <button type="button" className="btn btn-secondary" onClick={onCancel} style={{ marginLeft: '0.5rem' }}>
        Cancel
      </button>
    </form>
  )
}

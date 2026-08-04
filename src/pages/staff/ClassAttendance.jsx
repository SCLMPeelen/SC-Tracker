import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import ClassAttendanceImport from './ClassAttendanceImport'

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10)
}

// Marks the whole class's attendance for one scheduled session date at
// once, rather than one student at a time. Dates come from class_sessions
// (set up on the Schedule tab, or via CSV import) so attendance can only
// be taken against a date the class is actually meeting.
export default function ClassAttendance({ programId }) {
  const [sessionDates, setSessionDates] = useState([])
  const [sessionDate, setSessionDate] = useState('')
  const [roster, setRoster] = useState([]) // enrolled students, independent of the selected date
  const [statusByStudentId, setStatusByStudentId] = useState({})
  const [loadingDates, setLoadingDates] = useState(true)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [lastSaved, setLastSaved] = useState(null)

  function loadSessionDates() {
    setLoadingDates(true)
    return supabase
      .from('class_sessions')
      .select('session_date')
      .eq('program_id', programId)
      .order('session_date')
      .then(({ data }) => {
        const dates = (data ?? []).map((d) => d.session_date)
        setSessionDates(dates)
        setSessionDate((current) => {
          if (dates.includes(current)) return current
          const today = todayIsoDate()
          return dates.includes(today) ? today : (dates[0] ?? '')
        })
        setLoadingDates(false)
      })
  }

  function loadRoster() {
    return supabase
      .from('student_programs')
      .select('students ( id, name )')
      .eq('program_id', programId)
      .eq('status', 'enrolled')
      .then(({ data }) => {
        const rosterStudents = (data ?? [])
          .map((e) => e.students)
          .sort((a, b) => a.name.localeCompare(b.name))
        setRoster(rosterStudents)
      })
  }

  useEffect(() => {
    loadSessionDates()
    loadRoster()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programId])

  useEffect(() => {
    if (sessionDate) loadStatuses()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionDate, roster])

  async function loadStatuses() {
    setLoading(true)
    setSaved(false)

    const { data: existing } = await supabase
      .from('attendance')
      .select('student_id, status, updated_at, recorder:profiles!recorded_by ( full_name )')
      .eq('program_id', programId)
      .eq('session_date', sessionDate)

    const map = {}
    roster.forEach((s) => {
      map[s.id] = 'present'
    })
    ;(existing ?? []).forEach((row) => {
      map[row.student_id] = row.status
    })

    const mostRecent = (existing ?? [])
      .filter((row) => row.updated_at)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0]
    setLastSaved(
      mostRecent
        ? { by: mostRecent.recorder?.full_name ?? 'Staff', at: mostRecent.updated_at }
        : null
    )

    setStatusByStudentId(map)
    setLoading(false)
  }

  function toggleStatus(studentId) {
    setStatusByStudentId((current) => ({
      ...current,
      [studentId]: current[studentId] === 'present' ? 'absent' : 'present',
    }))
  }

  async function handleSave() {
    setSaving(true)
    setError('')
    setSaved(false)

    const {
      data: { user },
    } = await supabase.auth.getUser()

    const rows = roster.map((s) => ({
      student_id: s.id,
      program_id: programId,
      session_date: sessionDate,
      status: statusByStudentId[s.id] ?? 'present',
      recorded_by: user.id,
      updated_at: new Date().toISOString(),
    }))

    const { error: upsertError } = await supabase
      .from('attendance')
      .upsert(rows, { onConflict: 'student_id,program_id,session_date' })

    if (upsertError) {
      setError(upsertError.message)
      setSaving(false)
      return
    }

    setSaving(false)
    setSaved(true)
  }

  function handleImported() {
    setShowImport(false)
    loadSessionDates()
    loadRoster()
  }

  const importToggle = (
    <button
      className="btn btn-secondary btn-sm"
      onClick={() => setShowImport((v) => !v)}
      style={{ marginBottom: '1rem' }}
    >
      {showImport ? 'Cancel import' : 'Import from CSV'}
    </button>
  )

  if (showImport) {
    return (
      <ClassAttendanceImport
        programId={programId}
        students={roster}
        onImported={handleImported}
        onCancel={() => setShowImport(false)}
      />
    )
  }

  if (loadingDates) {
    return (
      <div className="card">
        <p>Loading schedule...</p>
      </div>
    )
  }

  if (sessionDates.length === 0) {
    return (
      <div>
        {importToggle}
        <div className="card">
          <p>
            No meeting dates set up for this class yet. Add some on the <strong>Schedule</strong>{' '}
            tab, or import a CSV with dates already in it, then come back here to take attendance.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div>
      {importToggle}
      <div className="card">
        <div className="field-group" style={{ maxWidth: 240 }}>
          <label className="field-label" htmlFor="session-date">
            Class date
          </label>
          <select
            id="session-date"
            className="input"
            value={sessionDate}
            onChange={(e) => setSessionDate(e.target.value)}
          >
            {sessionDates.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {lastSaved && (
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
            Last saved by {lastSaved.by} on {new Date(lastSaved.at).toLocaleString()}
          </p>
        )}

        {loading ? (
          <p>Loading roster...</p>
        ) : roster.length === 0 ? (
          <p>No students enrolled in this class yet.</p>
        ) : (
          <>
            {roster.map((s) => (
              <div
                key={s.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.5rem 0',
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                <span>{s.name}</span>
                <button
                  type="button"
                  onClick={() => toggleStatus(s.id)}
                  className={`badge ${statusByStudentId[s.id] === 'present' ? 'badge-green' : 'badge-pink'}`}
                  style={{
                    border: 'none',
                    cursor: 'pointer',
                    padding: '0.6rem 1.25rem',
                    fontSize: '0.9rem',
                    minWidth: '96px',
                  }}
                >
                  {statusByStudentId[s.id] === 'present' ? 'Present' : 'Absent'}
                </button>
              </div>
            ))}

            {error && <p style={{ color: 'crimson', marginTop: '0.75rem' }}>{error}</p>}
            {saved && <p style={{ color: 'var(--color-primary-light)', marginTop: '0.75rem' }}>Saved!</p>}

            <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{ marginTop: '1rem' }}>
              {saving ? 'Saving...' : 'Save attendance'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

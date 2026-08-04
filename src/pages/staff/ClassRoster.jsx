import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

// Lets staff enroll existing students into this class, or remove them.
// When the class has a capacity set and is full, new adds land on a
// waitlist instead of the active roster.
export default function ClassRoster({ programId, programName, capacity }) {
  const [enrolled, setEnrolled] = useState([])
  const [allStudents, setAllStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function load() {
    setLoading(true)
    Promise.all([
      supabase
        .from('student_programs')
        .select('student_id, status, students ( id, name )')
        .eq('program_id', programId),
      supabase.from('students').select('id, name').order('name'),
    ]).then(([enrollmentsRes, studentsRes]) => {
      setEnrolled(
        (enrollmentsRes.data ?? [])
          .map((e) => ({ ...e.students, status: e.status }))
          .sort((a, b) => a.name.localeCompare(b.name))
      )
      setAllStudents(studentsRes.data ?? [])
      setLoading(false)
    })
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programId])

  const enrolledIds = new Set(enrolled.map((s) => s.id))
  const availableStudents = allStudents.filter((s) => !enrolledIds.has(s.id))
  const searchMatches =
    search.trim() === ''
      ? []
      : availableStudents.filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()))

  const activeCount = enrolled.filter((s) => s.status === 'enrolled').length
  const waitlistedCount = enrolled.filter((s) => s.status === 'waitlisted').length
  const isFull = capacity && activeCount >= capacity

  async function handleAdd(studentId) {
    setSaving(true)
    setError('')

    const status = isFull ? 'waitlisted' : 'enrolled'

    const { error: insertError } = await supabase
      .from('student_programs')
      .insert({ student_id: studentId, program_id: programId, status })

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
      return
    }

    setSearch('')
    setSaving(false)
    load()
  }

  async function handleRemove(studentId) {
    setSaving(true)
    setError('')

    const { error: deleteError } = await supabase
      .from('student_programs')
      .delete()
      .eq('student_id', studentId)
      .eq('program_id', programId)

    if (deleteError) {
      setError(deleteError.message)
      setSaving(false)
      return
    }

    setSaving(false)
    load()
  }

  async function handleSetStatus(studentId, status) {
    setSaving(true)
    setError('')

    const { error: updateError } = await supabase
      .from('student_programs')
      .update({ status })
      .eq('student_id', studentId)
      .eq('program_id', programId)

    if (updateError) {
      setError(updateError.message)
      setSaving(false)
      return
    }

    setSaving(false)
    load()
  }

  const activeRoster = enrolled.filter((s) => s.status === 'enrolled')

  return (
    <div className="card">
      <div
        className="no-print"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
      >
        <h3>Roster</h3>
        {activeRoster.length > 0 && (
          <button className="btn btn-secondary btn-sm" onClick={() => window.print()}>
            Print sign-in sheet
          </button>
        )}
      </div>

      <div className="print-only">
        <h2>{programName}</h2>
        <p>Date: ________________________</p>
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Present</th>
              <th>Absent</th>
            </tr>
          </thead>
          <tbody>
            {activeRoster.map((s) => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td style={{ width: '80px' }}></td>
                <td style={{ width: '80px' }}></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="no-print">
      {capacity ? (
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
          {activeCount}/{capacity} enrolled
          {waitlistedCount > 0 && ` · ${waitlistedCount} waitlisted`}
          {isFull && ' · Class is full — new adds go to the waitlist'}
        </p>
      ) : (
        waitlistedCount > 0 && (
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
            {activeCount} enrolled · {waitlistedCount} waitlisted
          </p>
        )
      )}

      <div style={{ position: 'relative', marginBottom: '1.25rem' }}>
        <input
          type="text"
          className="input"
          placeholder="Search students to add..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          disabled={saving}
        />

        {searchMatches.length > 0 && (
          <div
            className="card"
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              marginTop: '0.25rem',
              padding: '0.25rem',
              zIndex: 1,
            }}
          >
            {searchMatches.map((s) => (
              <div
                key={s.id}
                onClick={() => handleAdd(s.id)}
                style={{
                  padding: '0.5rem 0.75rem',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--color-bg-page)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                {s.name}
              </div>
            ))}
          </div>
        )}

        {search.trim() !== '' && searchMatches.length === 0 && (
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginTop: '0.4rem' }}>
            No matching students.
          </p>
        )}
      </div>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      {loading ? (
        <p>Loading roster...</p>
      ) : enrolled.length === 0 ? (
        <p>No students enrolled in this class yet.</p>
      ) : (
        enrolled.map((s) => (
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
            <span>
              {s.name}
              {s.status === 'waitlisted' && (
                <span className="badge badge-orange" style={{ marginLeft: '0.5rem' }}>
                  Waitlisted
                </span>
              )}
            </span>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              {s.status === 'waitlisted' ? (
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={saving}
                  onClick={() => handleSetStatus(s.id, 'enrolled')}
                >
                  Enroll
                </button>
              ) : (
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={saving}
                  onClick={() => handleSetStatus(s.id, 'waitlisted')}
                >
                  Waitlist
                </button>
              )}
              <button
                className="btn btn-secondary btn-sm"
                disabled={saving}
                onClick={() => handleRemove(s.id)}
              >
                Remove
              </button>
            </div>
          </div>
        ))
      )}
      </div>
    </div>
  )
}

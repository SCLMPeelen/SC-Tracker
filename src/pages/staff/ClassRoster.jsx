import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

// Lets staff enroll existing students into this class, or remove them.
export default function ClassRoster({ programId }) {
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
        .select('student_id, students ( id, name )')
        .eq('program_id', programId),
      supabase.from('students').select('id, name').order('name'),
    ]).then(([enrollmentsRes, studentsRes]) => {
      setEnrolled(
        (enrollmentsRes.data ?? [])
          .map((e) => e.students)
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

  async function handleAdd(studentId) {
    setSaving(true)
    setError('')

    const { error: insertError } = await supabase
      .from('student_programs')
      .insert({ student_id: studentId, program_id: programId })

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

  return (
    <div className="card">
      <h3>Roster</h3>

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
            <span>{s.name}</span>
            <button
              className="btn btn-secondary btn-sm"
              disabled={saving}
              onClick={() => handleRemove(s.id)}
            >
              Remove
            </button>
          </div>
        ))
      )}
    </div>
  )
}

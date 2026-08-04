import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

export default function AddStudentForm({ onAdded, onCancel }) {
  const [name, setName] = useState('')
  const [programs, setPrograms] = useState([])
  const [selectedProgramIds, setSelectedProgramIds] = useState([])
  const [parents, setParents] = useState([])
  const [parentProfileId, setParentProfileId] = useState('')
  const [school, setSchool] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    supabase
      .from('programs')
      .select('id, name')
      .order('name')
      .then(({ data }) => setPrograms(data ?? []))

    supabase
      .from('profiles')
      .select('id, full_name')
      .eq('role', 'parent')
      .order('full_name')
      .then(({ data }) => setParents(data ?? []))
  }, [])

  function toggleProgram(id) {
    setSelectedProgramIds((current) =>
      current.includes(id) ? current.filter((p) => p !== id) : [...current, id]
    )
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const { data: student, error: insertError } = await supabase
      .from('students')
      .insert({ name, parent_profile_id: parentProfileId || null, school: school || null })
      .select()
      .single()

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
      return
    }

    if (selectedProgramIds.length > 0) {
      const { error: enrollError } = await supabase.from('student_programs').insert(
        selectedProgramIds.map((programId) => ({
          student_id: student.id,
          program_id: programId,
        }))
      )
      if (enrollError) {
        setError(enrollError.message)
        setSaving(false)
        return
      }
    }

    setSaving(false)
    onAdded()
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="field-group">
        <label className="field-label" htmlFor="student-name">
          Name
        </label>
        <input
          id="student-name"
          className="input"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="student-parent">
          Parent account (optional)
        </label>
        <select
          id="student-parent"
          className="input"
          value={parentProfileId}
          onChange={(e) => setParentProfileId(e.target.value)}
        >
          <option value="">No parent linked yet</option>
          {parents.map((parent) => (
            <option key={parent.id} value={parent.id}>
              {parent.full_name}
            </option>
          ))}
        </select>
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="student-school">
          School (optional)
        </label>
        <input
          id="student-school"
          className="input"
          type="text"
          value={school}
          onChange={(e) => setSchool(e.target.value)}
          placeholder="e.g. Lincoln Middle School"
        />
        <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.3rem' }}>
          Lets that school's administrator account see this student's records.
        </p>
      </div>

      <div className="field-group">
        <p className="field-label" style={{ marginBottom: '0.4rem' }}>
          Programs
        </p>
        {programs.map((program) => (
          <label key={program.id} className="checkbox-row">
            <input
              type="checkbox"
              checked={selectedProgramIds.includes(program.id)}
              onChange={() => toggleProgram(program.id)}
            />
            {program.name}
          </label>
        ))}
      </div>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving ? 'Saving...' : 'Add student'}
      </button>
      <button type="button" className="btn btn-secondary" onClick={onCancel} style={{ marginLeft: '0.5rem' }}>
        Cancel
      </button>
    </form>
  )
}

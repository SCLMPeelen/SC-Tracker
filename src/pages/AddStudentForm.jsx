import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

export default function AddStudentForm({ onAdded, onCancel }) {
  const [name, setName] = useState('')
  const [programs, setPrograms] = useState([])
  const [selectedProgramIds, setSelectedProgramIds] = useState([])
  const [parents, setParents] = useState([])
  const [parentProfileId, setParentProfileId] = useState('')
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
      .insert({ name, parent_profile_id: parentProfileId || null })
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
    <form
      onSubmit={handleSubmit}
      style={{ marginBottom: '2rem', padding: '1rem', border: '1px solid #ddd' }}
    >
      <h2>Add student</h2>

      <div style={{ marginBottom: '1rem' }}>
        <label>
          Name
          <br />
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{ width: '100%' }}
          />
        </label>
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <label>
          Parent account (optional)
          <br />
          <select
            value={parentProfileId}
            onChange={(e) => setParentProfileId(e.target.value)}
            style={{ width: '100%' }}
          >
            <option value="">No parent linked yet</option>
            {parents.map((parent) => (
              <option key={parent.id} value={parent.id}>
                {parent.full_name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <p style={{ marginBottom: '0.25rem' }}>Programs</p>
        {programs.map((program) => (
          <label key={program.id} style={{ display: 'block' }}>
            <input
              type="checkbox"
              checked={selectedProgramIds.includes(program.id)}
              onChange={() => toggleProgram(program.id)}
            />{' '}
            {program.name}
          </label>
        ))}
      </div>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      <button type="submit" disabled={saving}>
        {saving ? 'Saving...' : 'Add student'}
      </button>
      <button type="button" onClick={onCancel} style={{ marginLeft: '0.5rem' }}>
        Cancel
      </button>
    </form>
  )
}

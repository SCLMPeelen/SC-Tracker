import { useState } from 'react'
import { supabase } from '../../supabaseClient'

export default function AddProgramForm({ onAdded, onCancel }) {
  const [name, setName] = useState('')
  const [gradeType, setGradeType] = useState('pass_fail')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const { error: insertError } = await supabase
      .from('programs')
      .insert({ name, grade_type: gradeType })

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
      return
    }

    setSaving(false)
    onAdded()
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="field-group">
        <label className="field-label" htmlFor="class-name">
          Class name
        </label>
        <input
          id="class-name"
          className="input"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>

      <div className="field-group">
        <p className="field-label" style={{ marginBottom: '0.4rem' }}>
          Grading style
        </p>
        <label className="checkbox-row">
          <input
            type="radio"
            name="gradeType"
            checked={gradeType === 'pass_fail'}
            onChange={() => setGradeType('pass_fail')}
          />
          Pass / Fail
        </label>
        <label className="checkbox-row">
          <input
            type="radio"
            name="gradeType"
            checked={gradeType === 'letter'}
            onChange={() => setGradeType('letter')}
          />
          Letter grade (A–F)
        </label>
      </div>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving ? 'Saving...' : 'Add class'}
      </button>
      <button type="button" className="btn btn-secondary" onClick={onCancel} style={{ marginLeft: '0.5rem' }}>
        Cancel
      </button>
    </form>
  )
}

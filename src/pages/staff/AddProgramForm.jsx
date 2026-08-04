import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

export default function AddProgramForm({ onAdded, onCancel }) {
  const [name, setName] = useState('')
  const [gradeType, setGradeType] = useState('pass_fail')
  const [templates, setTemplates] = useState([])
  const [templateId, setTemplateId] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    supabase
      .from('programs')
      .select('id, name, grade_type')
      .order('name')
      .then(({ data }) => setTemplates(data ?? []))
  }, [])

  function handleTemplateChange(id) {
    setTemplateId(id)
    const template = templates.find((t) => t.id === id)
    if (template) setGradeType(template.grade_type)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const { data: newProgram, error: insertError } = await supabase
      .from('programs')
      .insert({ name, grade_type: gradeType })
      .select()
      .single()

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
      return
    }

    if (templateId) {
      const { data: templateAssignments } = await supabase
        .from('assignments')
        .select('name, sort_order')
        .eq('program_id', templateId)

      if (templateAssignments && templateAssignments.length > 0) {
        const { error: copyError } = await supabase.from('assignments').insert(
          templateAssignments.map((a) => ({
            program_id: newProgram.id,
            name: a.name,
            sort_order: a.sort_order,
          }))
        )
        if (copyError) {
          setError(copyError.message)
          setSaving(false)
          return
        }
      }
    }

    setSaving(false)
    onAdded()
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="field-group">
        <label className="field-label" htmlFor="class-template">
          Start from template (optional)
        </label>
        <select
          id="class-template"
          className="input"
          value={templateId}
          onChange={(e) => handleTemplateChange(e.target.value)}
        >
          <option value="">Start from scratch</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        {templateId && (
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.3rem' }}>
            Copies this class's assignments and grading style. Roster, schedule, and grades stay
            with the original — this just gives you a head start.
          </p>
        )}
      </div>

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

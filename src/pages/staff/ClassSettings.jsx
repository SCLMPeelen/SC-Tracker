import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import { useAuth } from '../../AuthContext'
import { downloadCsv } from '../../utils/csv'

export default function ClassSettings({ program, onUpdated, onDeleted }) {
  const { profile } = useAuth()
  const isAdmin = profile.staff_tier === 'admin'
  const [name, setName] = useState(program.name)
  const [gradeType, setGradeType] = useState(program.grade_type)
  const [curriculum, setCurriculum] = useState(program.curriculum ?? '')
  const [capacity, setCapacity] = useState(program.capacity ?? '')
  const [registrationUrl, setRegistrationUrl] = useState(program.registration_url ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  async function handleExportAttendance() {
    setExporting(true)
    setExportError('')

    const { data, error: fetchError } = await supabase
      .from('attendance')
      .select('session_date, status, students ( name )')
      .eq('program_id', program.id)
      .order('session_date')

    if (fetchError) {
      setExportError(fetchError.message)
      setExporting(false)
      return
    }

    const rows = (data ?? []).map((r) => ({
      Student: r.students.name,
      Date: r.session_date,
      Status: r.status,
    }))

    downloadCsv(`${program.name} - attendance.csv`, ['Student', 'Date', 'Status'], rows)
    setExporting(false)
  }

  async function handleExportGrades() {
    setExporting(true)
    setExportError('')

    const { data, error: fetchError } = await supabase
      .from('assignment_grades')
      .select('grade, students ( name ), assignments!inner ( name, program_id )')
      .eq('assignments.program_id', program.id)

    if (fetchError) {
      setExportError(fetchError.message)
      setExporting(false)
      return
    }

    const rows = (data ?? []).map((r) => ({
      Student: r.students.name,
      Assignment: r.assignments.name,
      Grade: r.grade,
    }))

    downloadCsv(`${program.name} - grades.csv`, ['Student', 'Assignment', 'Grade'], rows)
    setExporting(false)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSaved(false)

    const { error: updateError } = await supabase
      .from('programs')
      .update({
        name,
        grade_type: gradeType,
        curriculum,
        capacity: capacity === '' ? null : Number(capacity),
        registration_url: registrationUrl || null,
      })
      .eq('id', program.id)

    if (updateError) {
      setError(updateError.message)
      setSaving(false)
      return
    }

    setSaving(false)
    setSaved(true)
    onUpdated()
  }

  async function handleDelete() {
    setDeleting(true)
    setError('')

    const { error: deleteError } = await supabase.from('programs').delete().eq('id', program.id)

    if (deleteError) {
      setError(deleteError.message)
      setDeleting(false)
      return
    }

    onDeleted()
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>Class details</h3>
        <form onSubmit={handleSave}>
          <div className="field-group">
            <label className="field-label" htmlFor="settings-name">
              Class name
            </label>
            <input
              id="settings-name"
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
                name="settings-grade-type"
                checked={gradeType === 'pass_fail'}
                onChange={() => setGradeType('pass_fail')}
              />
              Pass / Fail
            </label>
            <label className="checkbox-row">
              <input
                type="radio"
                name="settings-grade-type"
                checked={gradeType === 'letter'}
                onChange={() => setGradeType('letter')}
              />
              Letter grade (A–F)
            </label>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="settings-capacity">
              Capacity (optional)
            </label>
            <input
              id="settings-capacity"
              className="input"
              type="number"
              min="0"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="Leave blank for unlimited"
              style={{ maxWidth: 160 }}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="settings-registration">
              Registration link (optional)
            </label>
            <input
              id="settings-registration"
              className="input"
              type="url"
              value={registrationUrl}
              onChange={(e) => setRegistrationUrl(e.target.value)}
              placeholder="https://..."
            />
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.3rem' }}>
              Shown to parents/students browsing programs to sign up for.
            </p>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="settings-curriculum">
              Curriculum notes (instructor reference)
            </label>
            <textarea
              id="settings-curriculum"
              className="input"
              rows={6}
              value={curriculum}
              onChange={(e) => setCurriculum(e.target.value)}
              placeholder="Lesson outline, topics to cover, links to materials, etc."
            />
          </div>

          {error && <p style={{ color: 'crimson' }}>{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save changes'}
          </button>
          {saved && (
            <span style={{ color: 'var(--color-primary-light)', fontSize: '0.85rem', marginLeft: '0.75rem' }}>
              Saved!
            </span>
          )}
        </form>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>Export data</h3>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
          Download this class's records as spreadsheet-friendly CSV files.
        </p>
        <button className="btn btn-secondary" onClick={handleExportAttendance} disabled={exporting}>
          Export attendance (CSV)
        </button>
        <button
          className="btn btn-secondary"
          onClick={handleExportGrades}
          disabled={exporting}
          style={{ marginLeft: '0.5rem' }}
        >
          Export grades (CSV)
        </button>
        {exportError && <p style={{ color: 'crimson', marginTop: '0.75rem' }}>{exportError}</p>}
      </div>

      {isAdmin ? (
      <div className="card">
        <h3>Delete class</h3>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
          This permanently deletes the class along with its roster, schedule, assignments,
          grades, and attendance history. This can't be undone.
        </p>

        {!confirmingDelete ? (
          <button className="btn btn-secondary" onClick={() => setConfirmingDelete(true)}>
            Delete class
          </button>
        ) : (
          <div>
            <p style={{ fontWeight: 600, marginBottom: '0.75rem' }}>
              Are you sure? This will permanently delete "{program.name}" and all its data.
            </p>
            <button
              className="btn btn-primary"
              style={{ background: '#a32d2d' }}
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : 'Yes, delete permanently'}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setConfirmingDelete(false)}
              style={{ marginLeft: '0.5rem' }}
              disabled={deleting}
            >
              Cancel
            </button>
          </div>
        )}
      </div>
      ) : (
        <div className="card">
          <h3>Delete class</h3>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', margin: 0 }}>
            Only admin staff can delete a class.
          </p>
        </div>
      )}
    </div>
  )
}

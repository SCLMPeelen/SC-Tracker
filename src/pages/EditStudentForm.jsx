import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'

export default function EditStudentForm({ student, onSaved, onDeleted, onCancel }) {
  const { profile } = useAuth()
  const isAdmin = profile.staff_tier === 'admin'
  const [name, setName] = useState(student.name)
  const [parents, setParents] = useState([])
  const [parentProfileId, setParentProfileId] = useState(student.parent_profile_id ?? '')
  const [school, setSchool] = useState(student.school ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    supabase
      .from('profiles')
      .select('id, full_name')
      .eq('role', 'parent')
      .order('full_name')
      .then(({ data }) => setParents(data ?? []))
  }, [])

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSaved(false)

    const { error: updateError } = await supabase
      .from('students')
      .update({ name, parent_profile_id: parentProfileId || null, school: school || null })
      .eq('id', student.id)

    if (updateError) {
      setError(updateError.message)
      setSaving(false)
      return
    }

    setSaving(false)
    setSaved(true)
    onSaved()
  }

  async function handleDelete() {
    setDeleting(true)
    setError('')

    const { error: deleteError } = await supabase.from('students').delete().eq('id', student.id)

    if (deleteError) {
      setError(deleteError.message)
      setDeleting(false)
      return
    }

    onDeleted()
  }

  return (
    <div>
      <form onSubmit={handleSave}>
        <div className="field-group">
          <label className="field-label" htmlFor="edit-student-name">
            Name
          </label>
          <input
            id="edit-student-name"
            className="input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="edit-student-parent">
            Parent account
          </label>
          <select
            id="edit-student-parent"
            className="input"
            value={parentProfileId}
            onChange={(e) => setParentProfileId(e.target.value)}
          >
            <option value="">No parent linked</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="edit-student-school">
            School (optional)
          </label>
          <input
            id="edit-student-school"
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

        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
          Class enrollment is managed from each class's Roster tab.
        </p>

        {error && <p style={{ color: 'crimson' }}>{error}</p>}

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save changes'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel} style={{ marginLeft: '0.5rem' }}>
          Cancel
        </button>
        {saved && (
          <span style={{ color: 'var(--color-primary-light)', fontSize: '0.85rem', marginLeft: '0.75rem' }}>
            Saved!
          </span>
        )}
      </form>

      <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid var(--color-border)' }}>
        {!isAdmin ? (
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            Only admin staff can delete a student.
          </p>
        ) : !confirmingDelete ? (
          <button className="btn btn-secondary" onClick={() => setConfirmingDelete(true)}>
            Delete student
          </button>
        ) : (
          <div>
            <p style={{ fontWeight: 600, marginBottom: '0.75rem' }}>
              Are you sure? This permanently deletes "{student.name}" and all their attendance,
              grades, and skill records.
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
    </div>
  )
}

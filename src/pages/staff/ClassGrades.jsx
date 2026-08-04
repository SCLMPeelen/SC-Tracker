import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

const LETTER_GRADES = ['A', 'B', 'C', 'D', 'F']

export default function ClassGrades({ programId, gradeType }) {
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newAssignmentName, setNewAssignmentName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null)
  const [editingAssignmentId, setEditingAssignmentId] = useState(null)
  const [editName, setEditName] = useState('')
  const [deletingAssignmentId, setDeletingAssignmentId] = useState(null)

  function loadAssignments() {
    setLoading(true)
    supabase
      .from('assignments')
      .select('id, name')
      .eq('program_id', programId)
      .order('sort_order')
      .then(({ data }) => {
        setAssignments(data ?? [])
        setLoading(false)
      })
  }

  useEffect(() => {
    loadAssignments()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programId])

  async function handleAddAssignment(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const { error: insertError } = await supabase
      .from('assignments')
      .insert({ program_id: programId, name: newAssignmentName, sort_order: assignments.length })

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
      return
    }

    setNewAssignmentName('')
    setShowAddForm(false)
    setSaving(false)
    loadAssignments()
  }

  function startEditing(assignment) {
    setEditingAssignmentId(assignment.id)
    setEditName(assignment.name)
  }

  async function handleRename(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const { error: updateError } = await supabase
      .from('assignments')
      .update({ name: editName })
      .eq('id', editingAssignmentId)

    if (updateError) {
      setError(updateError.message)
      setSaving(false)
      return
    }

    setEditingAssignmentId(null)
    setSaving(false)
    loadAssignments()
  }

  async function handleDelete(assignmentId) {
    setSaving(true)
    setError('')

    const { error: deleteError } = await supabase.from('assignments').delete().eq('id', assignmentId)

    if (deleteError) {
      setError(deleteError.message)
      setSaving(false)
      return
    }

    setDeletingAssignmentId(null)
    setSaving(false)
    loadAssignments()
  }

  if (selectedAssignmentId) {
    const assignment = assignments.find((a) => a.id === selectedAssignmentId)
    return (
      <AssignmentGrading
        programId={programId}
        assignment={assignment}
        gradeType={gradeType}
        onBack={() => setSelectedAssignmentId(null)}
      />
    )
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
        }}
      >
        <h3 style={{ margin: 0 }}>Assignments</h3>
        {!showAddForm && (
          <button className="btn btn-primary btn-sm" onClick={() => setShowAddForm(true)}>
            + Add assignment
          </button>
        )}
      </div>

      {showAddForm && (
        <form onSubmit={handleAddAssignment} className="card" style={{ marginBottom: '1rem' }}>
          <div className="field-group">
            <label className="field-label" htmlFor="assignment-name">
              Assignment name
            </label>
            <input
              id="assignment-name"
              className="input"
              type="text"
              value={newAssignmentName}
              onChange={(e) => setNewAssignmentName(e.target.value)}
              required
            />
          </div>
          {error && <p style={{ color: 'crimson' }}>{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Add assignment'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowAddForm(false)}
            style={{ marginLeft: '0.5rem' }}
          >
            Cancel
          </button>
        </form>
      )}

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <p style={{ padding: '1.5rem' }}>Loading assignments...</p>
        ) : assignments.length === 0 ? (
          <p style={{ padding: '1.5rem' }}>No assignments yet.</p>
        ) : (
          <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Assignment</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((a) =>
                editingAssignmentId === a.id ? (
                  <tr key={a.id}>
                    <td colSpan={2}>
                      <form
                        onSubmit={handleRename}
                        style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}
                      >
                        <input
                          className="input"
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          required
                          autoFocus
                        />
                        <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                          Save
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setEditingAssignmentId(null)}
                        >
                          Cancel
                        </button>
                      </form>
                    </td>
                  </tr>
                ) : deletingAssignmentId === a.id ? (
                  <tr key={a.id}>
                    <td colSpan={2}>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <span>Delete "{a.name}" and all its grades?</span>
                        <button
                          className="btn btn-primary btn-sm"
                          style={{ background: '#a32d2d' }}
                          onClick={() => handleDelete(a.id)}
                          disabled={saving}
                        >
                          Yes, delete
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setDeletingAssignmentId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={a.id}>
                    <td>{a.name}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedAssignmentId(a.id)}
                        >
                          Grade
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => startEditing(a)}>
                          Rename
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setDeletingAssignmentId(a.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>
  )
}

function AssignmentGrading({ programId, assignment, gradeType, onBack }) {
  const [students, setStudents] = useState([])
  const [gradeByStudentId, setGradeByStudentId] = useState({})
  const [metaByStudentId, setMetaByStudentId] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const gradeOptions = gradeType === 'letter' ? LETTER_GRADES : ['pass', 'fail']

  useEffect(() => {
    loadRoster()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignment.id])

  async function loadRoster() {
    setLoading(true)

    const { data: enrollments } = await supabase
      .from('student_programs')
      .select('students ( id, name )')
      .eq('program_id', programId)
      .eq('status', 'enrolled')

    const rosterStudents = (enrollments ?? [])
      .map((e) => e.students)
      .sort((a, b) => a.name.localeCompare(b.name))

    const { data: existing } = await supabase
      .from('assignment_grades')
      .select('student_id, grade, graded_at, grader:profiles!graded_by ( full_name )')
      .eq('assignment_id', assignment.id)

    const map = {}
    const meta = {}
    ;(existing ?? []).forEach((row) => {
      map[row.student_id] = row.grade
      meta[row.student_id] = {
        gradedAt: row.graded_at,
        gradedBy: row.grader?.full_name ?? null,
      }
    })

    setStudents(rosterStudents)
    setGradeByStudentId(map)
    setMetaByStudentId(meta)
    setLoading(false)
  }

  function setGrade(studentId, grade) {
    setGradeByStudentId((current) => ({ ...current, [studentId]: grade }))
  }

  async function handleSave() {
    setSaving(true)
    setError('')
    setSaved(false)

    const {
      data: { user },
    } = await supabase.auth.getUser()

    const rows = students
      .filter((s) => gradeByStudentId[s.id])
      .map((s) => ({
        student_id: s.id,
        assignment_id: assignment.id,
        grade: gradeByStudentId[s.id],
        graded_by: user.id,
        graded_at: new Date().toISOString(),
      }))

    if (rows.length === 0) {
      setSaving(false)
      return
    }

    const { error: upsertError } = await supabase
      .from('assignment_grades')
      .upsert(rows, { onConflict: 'student_id,assignment_id' })

    if (upsertError) {
      setError(upsertError.message)
      setSaving(false)
      return
    }

    setSaving(false)
    setSaved(true)
  }

  return (
    <div className="card">
      <button className="btn btn-secondary btn-sm" onClick={onBack} style={{ marginBottom: '1rem' }}>
        ← Back to assignments
      </button>
      <h3>{assignment.name}</h3>

      {loading ? (
        <p>Loading roster...</p>
      ) : students.length === 0 ? (
        <p>No students enrolled in this class yet.</p>
      ) : (
        <>
          {students.map((s) => (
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
              <div>
                <span>{s.name}</span>
                {metaByStudentId[s.id] && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                    {metaByStudentId[s.id].gradedBy ?? 'Staff'} ·{' '}
                    {new Date(metaByStudentId[s.id].gradedAt).toLocaleDateString()}
                  </div>
                )}
              </div>
              <select
                className="input"
                style={{ width: 'auto' }}
                value={gradeByStudentId[s.id] ?? ''}
                onChange={(e) => setGrade(s.id, e.target.value)}
              >
                <option value="">Not graded</option>
                {gradeOptions.map((g) => (
                  <option key={g} value={g}>
                    {gradeType === 'letter' ? g : g[0].toUpperCase() + g.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          ))}

          {error && <p style={{ color: 'crimson', marginTop: '0.75rem' }}>{error}</p>}
          {saved && <p style={{ color: 'var(--color-primary-light)', marginTop: '0.75rem' }}>Saved!</p>}

          <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{ marginTop: '1rem' }}>
            {saving ? 'Saving...' : 'Save grades'}
          </button>
        </>
      )}
    </div>
  )
}

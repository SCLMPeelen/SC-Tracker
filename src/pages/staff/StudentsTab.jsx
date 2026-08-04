import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import AddStudentForm from '../AddStudentForm'
import LinkStudentAccountForm from '../LinkStudentAccountForm'
import EditStudentForm from '../EditStudentForm'
import StudentTranscript from './StudentTranscript'

export default function StudentsTab() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [linkAccountStudentId, setLinkAccountStudentId] = useState(null)
  const [editStudentId, setEditStudentId] = useState(null)
  const [transcriptStudentId, setTranscriptStudentId] = useState(null)
  const [search, setSearch] = useState('')

  function loadStudents() {
    setLoading(true)
    supabase
      .from('students')
      .select(
        `id, name, school, student_profile_id, parent_profile_id,
         parent:profiles!parent_profile_id ( full_name ),
         student_login:profiles!student_profile_id ( full_name ),
         student_programs ( programs ( id, name ) )`
      )
      .order('name')
      .then(({ data }) => {
        setStudents(data ?? [])
        setLoading(false)
      })
  }

  useEffect(() => {
    loadStudents()
  }, [])

  const activeStudent = students.find((s) => s.id === linkAccountStudentId)
  const editingStudent = students.find((s) => s.id === editStudentId)

  if (transcriptStudentId) {
    return (
      <StudentTranscript
        studentId={transcriptStudentId}
        onBack={() => setTranscriptStudentId(null)}
      />
    )
  }

  const filteredStudents = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
        }}
      >
        <h1>Students</h1>
        {!showAddForm && (
          <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>
            + Add student
          </button>
        )}
      </div>

      {showAddForm && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>Add student</h3>
          <AddStudentForm
            onAdded={() => {
              setShowAddForm(false)
              loadStudents()
            }}
            onCancel={() => setShowAddForm(false)}
          />
        </div>
      )}

      {students.length > 0 && (
        <input
          type="text"
          className="input"
          placeholder="Search students..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 320, marginBottom: '1rem' }}
        />
      )}

      <div className="card" style={{ padding: 0, marginBottom: '1.5rem' }}>
        {loading ? (
          <p style={{ padding: '1.5rem' }}>Loading students...</p>
        ) : students.length === 0 ? (
          <p style={{ padding: '1.5rem' }}>No students yet.</p>
        ) : filteredStudents.length === 0 ? (
          <p style={{ padding: '1.5rem' }}>No students match "{search}".</p>
        ) : (
          <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>School</th>
                <th>Programs</th>
                <th>Parent / student login</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((student) => (
                <tr key={student.id}>
                  <td>
                    <button
                      onClick={() => setTranscriptStudentId(student.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        fontWeight: 600,
                        color: 'var(--color-primary-light)',
                        fontSize: 'inherit',
                        textAlign: 'left',
                      }}
                    >
                      {student.name}
                    </button>
                  </td>
                  <td style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                    {student.school || '—'}
                  </td>
                  <td>
                    {student.student_programs.length === 0 ? (
                      <span className="badge badge-outline">None</span>
                    ) : (
                      student.student_programs.map((sp) => (
                        <span
                          key={sp.programs.id}
                          className="badge badge-outline"
                          style={{ marginRight: '0.35rem' }}
                        >
                          {sp.programs.name}
                        </span>
                      ))
                    )}
                  </td>
                  <td style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                    Parent: {student.parent?.full_name ?? 'none'}
                    <br />
                    Student: {student.student_login?.full_name ?? 'not set'}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setEditStudentId(student.id)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setLinkAccountStudentId(student.id)}
                      >
                        Manage login
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>

      {editStudentId && editingStudent && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>Edit student — {editingStudent.name}</h3>
          <EditStudentForm
            student={editingStudent}
            onSaved={() => {
              setEditStudentId(null)
              loadStudents()
            }}
            onDeleted={() => {
              setEditStudentId(null)
              loadStudents()
            }}
            onCancel={() => setEditStudentId(null)}
          />
        </div>
      )}

      {linkAccountStudentId && activeStudent && (
        <div className="card">
          <h3>Manage student login — {activeStudent.name}</h3>
          <LinkStudentAccountForm
            studentId={activeStudent.id}
            currentStudentProfileId={activeStudent.student_profile_id}
            onSaved={() => {
              setLinkAccountStudentId(null)
              loadStudents()
            }}
            onCancel={() => setLinkAccountStudentId(null)}
          />
        </div>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import AddStudentForm from '../AddStudentForm'
import LinkStudentAccountForm from '../LinkStudentAccountForm'

export default function StudentsTab() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [linkAccountStudentId, setLinkAccountStudentId] = useState(null)

  function loadStudents() {
    setLoading(true)
    supabase
      .from('students')
      .select(
        `id, name, student_profile_id,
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

      <div className="card" style={{ padding: 0, marginBottom: '1.5rem' }}>
        {loading ? (
          <p style={{ padding: '1.5rem' }}>Loading students...</p>
        ) : students.length === 0 ? (
          <p style={{ padding: '1.5rem' }}>No students yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Programs</th>
                <th>Parent / student login</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td style={{ fontWeight: 600 }}>{student.name}</td>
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
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setLinkAccountStudentId(student.id)}
                    >
                      Manage login
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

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

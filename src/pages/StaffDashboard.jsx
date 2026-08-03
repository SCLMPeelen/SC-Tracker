import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import AddStudentForm from './AddStudentForm'

export default function StaffDashboard() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)

  function loadStudents() {
    setLoading(true)
    supabase
      .from('students')
      .select('id, name, student_programs ( programs ( name ) )')
      .order('name')
      .then(({ data }) => {
        setStudents(data ?? [])
        setLoading(false)
      })
  }

  useEffect(() => {
    loadStudents()
  }, [])

  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>Students</h1>

      {showAddForm ? (
        <AddStudentForm
          onAdded={() => {
            setShowAddForm(false)
            loadStudents()
          }}
          onCancel={() => setShowAddForm(false)}
        />
      ) : (
        <button onClick={() => setShowAddForm(true)} style={{ marginBottom: '1rem' }}>
          + Add student
        </button>
      )}

      {loading ? (
        <p>Loading students...</p>
      ) : (
        <>
          {students.length === 0 && <p>No students yet.</p>}
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {students.map((student) => (
              <li
                key={student.id}
                style={{ padding: '0.75rem 0', borderBottom: '1px solid #ddd' }}
              >
                <strong>{student.name}</strong>
                <br />
                <span style={{ color: '#666' }}>
                  {student.student_programs.map((sp) => sp.programs.name).join(', ') ||
                    'Not enrolled in any program'}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

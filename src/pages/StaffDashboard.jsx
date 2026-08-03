import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'
import AddStudentForm from './AddStudentForm'
import AttendanceForm from './AttendanceForm'
import SkillProgressForm from './SkillProgressForm'

export default function StaffDashboard() {
  const { profile } = useAuth()
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [attendanceStudentId, setAttendanceStudentId] = useState(null)
  const [skillsStudentId, setSkillsStudentId] = useState(null)

  function loadStudents() {
    setLoading(true)
    supabase
      .from('students')
      .select('id, name, student_programs ( programs ( id, name ) )')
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
      <button onClick={() => supabase.auth.signOut()} style={{ marginBottom: '1.5rem' }}>
        Sign out ({profile.full_name})
      </button>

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
                <br />

                {attendanceStudentId === student.id ? (
                  <AttendanceForm
                    studentId={student.id}
                    onSaved={() => setAttendanceStudentId(null)}
                    onCancel={() => setAttendanceStudentId(null)}
                  />
                ) : (
                  <button onClick={() => setAttendanceStudentId(student.id)}>
                    Mark attendance
                  </button>
                )}

                {skillsStudentId === student.id ? (
                  <SkillProgressForm
                    studentId={student.id}
                    programIds={student.student_programs.map((sp) => sp.programs.id)}
                    onClose={() => setSkillsStudentId(null)}
                  />
                ) : (
                  <button
                    onClick={() => setSkillsStudentId(student.id)}
                    style={{ marginLeft: '0.5rem' }}
                  >
                    Update skills
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

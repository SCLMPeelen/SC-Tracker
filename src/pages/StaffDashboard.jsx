import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'
import AddStudentForm from './AddStudentForm'
import AttendanceForm from './AttendanceForm'
import SkillProgressForm from './SkillProgressForm'
import LinkStudentAccountForm from './LinkStudentAccountForm'
import TopBar from '../components/TopBar'
import WelcomeBanner from '../components/WelcomeBanner'

const PANEL_TITLES = {
  attendance: 'Mark attendance',
  skills: 'Update skills',
  link: 'Manage student login',
}

export default function StaffDashboard() {
  const { profile } = useAuth()
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [activePanel, setActivePanel] = useState(null) // { studentId, type }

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

  function closePanel() {
    setActivePanel(null)
  }

  const activeStudent = students.find((s) => s.id === activePanel?.studentId)

  return (
    <div>
      <TopBar>
        <button className="btn btn-secondary" onClick={() => supabase.auth.signOut()}>
          Sign out ({profile.full_name})
        </button>
      </TopBar>

      <WelcomeBanner title={`Welcome, ${profile.full_name}`} subtitle="Staff dashboard" />

      <div className="page-container">
        <div className="dashboard-grid">
          <div className="card" style={{ padding: 0 }}>
            <div className="card-header">
              <h3>Students</h3>
            </div>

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
                    <th>Actions</th>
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
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              setActivePanel({ studentId: student.id, type: 'attendance' })
                            }
                          >
                            Attendance
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              setActivePanel({ studentId: student.id, type: 'skills' })
                            }
                          >
                            Skills
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setActivePanel({ studentId: student.id, type: 'link' })}
                          >
                            Login
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="card">
            <h3>Quick actions</h3>
            <button
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => setShowAddForm(true)}
            >
              + Add student
            </button>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginTop: '1rem' }}>
              {students.length} student{students.length === 1 ? '' : 's'} total
            </p>
          </div>
        </div>

        {showAddForm && (
          <div className="card" style={{ marginTop: '1.5rem' }}>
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

        {activePanel && activeStudent && (
          <div className="card" style={{ marginTop: '1.5rem' }}>
            <h3>
              {PANEL_TITLES[activePanel.type]} — {activeStudent.name}
            </h3>

            {activePanel.type === 'attendance' && (
              <AttendanceForm
                studentId={activeStudent.id}
                onSaved={closePanel}
                onCancel={closePanel}
              />
            )}

            {activePanel.type === 'skills' && (
              <SkillProgressForm
                studentId={activeStudent.id}
                programIds={activeStudent.student_programs.map((sp) => sp.programs.id)}
                onClose={closePanel}
              />
            )}

            {activePanel.type === 'link' && (
              <LinkStudentAccountForm
                studentId={activeStudent.id}
                currentStudentProfileId={activeStudent.student_profile_id}
                onSaved={() => {
                  closePanel()
                  loadStudents()
                }}
                onCancel={closePanel}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}

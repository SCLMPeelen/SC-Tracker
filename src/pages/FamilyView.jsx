import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'
import TopBar from '../components/TopBar'
import WelcomeBanner from '../components/WelcomeBanner'

const STATUS_LABELS = {
  not_started: 'Not started',
  in_progress: 'In progress',
  mastered: 'Mastered',
}

const STATUS_BADGE_CLASS = {
  not_started: 'badge-gray',
  in_progress: 'badge-orange',
  mastered: 'badge-green',
}

// Read-only view for parents and students. RLS on the students table
// already limits results to whichever student(s) this account is linked
// to (as parent_profile_id or student_profile_id) — no extra filtering
// needed here.
export default function FamilyView() {
  const { profile } = useAuth()
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('students')
      .select(
        `id, name,
         student_programs ( programs ( name ) ),
         skill_progress ( status, updated_at, skills ( name ) ),
         attendance ( session_date, status )`
      )
      .order('name')
      .then(({ data }) => {
        setStudents(data ?? [])
        setLoading(false)
      })
  }, [])

  return (
    <div>
      <TopBar>
        <button className="btn btn-secondary" onClick={() => supabase.auth.signOut()}>
          Sign out ({profile.full_name})
        </button>
      </TopBar>

      <WelcomeBanner title={`Welcome, ${profile.full_name}`} subtitle="Progress overview" />

      <div className="page-container">
        {loading && <p>Loading...</p>}
        {!loading && students.length === 0 && <p>No students linked to this account yet.</p>}

        {students.map((student) => {
          const skills = [...student.skill_progress].sort((a, b) =>
            a.skills.name.localeCompare(b.skills.name)
          )
          const attendance = [...student.attendance].sort((a, b) =>
            b.session_date.localeCompare(a.session_date)
          )

          return (
            <div key={student.id} style={{ marginBottom: '2rem' }}>
              <h2>{student.name}</h2>
              <p style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
                {student.student_programs.map((sp) => sp.programs.name).join(', ') ||
                  'Not enrolled in any program'}
              </p>

              <div className="dashboard-grid">
                <div className="card" style={{ padding: 0 }}>
                  <div className="card-header">
                    <h3>Skills</h3>
                  </div>
                  {skills.length === 0 ? (
                    <p style={{ padding: '1.25rem' }}>No skill progress recorded yet.</p>
                  ) : (
                    <ul style={{ listStyle: 'none', padding: '0.5rem 1.25rem', margin: 0 }}>
                      {skills.map((sp, i) => (
                        <li
                          key={i}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '0.6rem 0',
                            borderBottom: i < skills.length - 1 ? '1px solid var(--color-border)' : 'none',
                          }}
                        >
                          <span>{sp.skills.name}</span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span
                              style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}
                            >
                              {new Date(sp.updated_at).toLocaleDateString()}
                            </span>
                            <span className={`badge ${STATUS_BADGE_CLASS[sp.status]}`}>
                              {STATUS_LABELS[sp.status]}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="card" style={{ padding: 0 }}>
                  <div className="card-header">
                    <h3>Attendance</h3>
                  </div>
                  {attendance.length === 0 ? (
                    <p style={{ padding: '1.25rem' }}>No attendance recorded yet.</p>
                  ) : (
                    <ul style={{ listStyle: 'none', padding: '0.5rem 1.25rem', margin: 0 }}>
                      {attendance.map((a, i) => (
                        <li
                          key={i}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '0.6rem 0',
                            borderBottom:
                              i < attendance.length - 1 ? '1px solid var(--color-border)' : 'none',
                          }}
                        >
                          <span>{a.session_date}</span>
                          <span
                            className={`badge ${a.status === 'present' ? 'badge-green' : 'badge-pink'}`}
                          >
                            {a.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

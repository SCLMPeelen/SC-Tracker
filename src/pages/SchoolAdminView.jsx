import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'
import TopBar from '../components/TopBar'
import WelcomeBanner from '../components/WelcomeBanner'

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10)
}

// Same per-class grouping approach used in the parent/student and staff
// transcript views.
function groupByClass(student) {
  const classes = {}

  student.student_programs.forEach((sp) => {
    classes[sp.programs.id] = {
      ...sp.programs,
      attendance: [],
      grades: [],
    }
  })

  student.attendance.forEach((a) => {
    if (classes[a.program_id]) classes[a.program_id].attendance.push(a)
  })

  student.assignment_grades.forEach((g) => {
    const programId = g.assignments.program_id
    if (classes[programId]) {
      classes[programId].grades.push({ name: g.assignments.name, grade: g.grade })
    }
  })

  return Object.values(classes)
}

function nextSessionDate(classSessions) {
  const today = todayIsoDate()
  const upcoming = classSessions
    .map((s) => s.session_date)
    .filter((d) => d >= today)
    .sort()
  return upcoming[0] ?? null
}

function formatDateWithWeekday(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
}

// Read-only view for school administrators. RLS on `students` already
// limits results to whichever students share this account's `school` —
// no extra filtering needed here. Unlike FamilyView (usually 1-3 kids),
// a school could have dozens of students, so this leads with a
// searchable roster and drills into one student at a time.
export default function SchoolAdminView() {
  const { profile } = useAuth()
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState(null)

  useEffect(() => {
    supabase
      .from('students')
      .select(
        `id, name,
         student_programs ( programs ( id, name, grade_type,
           class_sessions ( session_date ),
           class_announcements ( id, message, created_at )
         ) ),
         attendance ( session_date, status, program_id ),
         assignment_grades ( grade, assignments ( name, program_id ) )`
      )
      .order('name')
      .then(({ data }) => {
        setStudents(data ?? [])
        setLoading(false)
      })
  }, [])

  const selectedStudent = students.find((s) => s.id === selectedStudentId)
  const filteredStudents = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <TopBar>
        <button className="btn btn-secondary" onClick={() => supabase.auth.signOut()}>
          Sign out ({profile.full_name})
        </button>
      </TopBar>

      <WelcomeBanner
        title={`Welcome, ${profile.full_name}`}
        subtitle={profile.school ? `${profile.school} — student records` : 'Student records'}
      />

      <div className="page-container">
        {loading && <p>Loading...</p>}

        {!loading && !profile.school && (
          <p style={{ color: 'var(--color-text-muted)' }}>
            Your account isn't linked to a school yet — contact STEM Coliseum staff to get that
            set up.
          </p>
        )}

        {!loading && profile.school && students.length === 0 && (
          <p>No students from {profile.school} are on record yet.</p>
        )}

        {!selectedStudent && students.length > 0 && (
          <>
            <input
              type="text"
              className="input"
              placeholder="Search students..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ maxWidth: 320, marginBottom: '1rem' }}
            />

            <div className="card" style={{ padding: 0 }}>
              {filteredStudents.length === 0 ? (
                <p style={{ padding: '1.5rem' }}>No students match "{search}".</p>
              ) : (
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Classes</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudents.map((s) => {
                        const classes = groupByClass(s)
                        return (
                          <tr
                            key={s.id}
                            style={{ cursor: 'pointer' }}
                            onClick={() => setSelectedStudentId(s.id)}
                          >
                            <td style={{ fontWeight: 600 }}>{s.name}</td>
                            <td>
                              {classes.length === 0 ? (
                                <span className="badge badge-outline">None</span>
                              ) : (
                                classes.map((c) => (
                                  <span
                                    key={c.id}
                                    className="badge badge-outline"
                                    style={{ marginRight: '0.35rem' }}
                                  >
                                    {c.name}
                                  </span>
                                ))
                              )}
                            </td>
                            <td>
                              <button className="btn btn-secondary btn-sm">View</button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {selectedStudent &&
          (() => {
            const student = selectedStudent
            const classes = groupByClass(student).sort((a, b) => a.name.localeCompare(b.name))

            return (
              <div>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSelectedStudentId(null)}
                  style={{ marginBottom: '1rem' }}
                >
                  ← Back to students
                </button>

                <h2>{student.name}</h2>

                {classes.length === 0 && (
                  <p style={{ color: 'var(--color-text-muted)' }}>Not enrolled in any class yet.</p>
                )}

                {classes.map((cls) => {
                  const attendance = [...cls.attendance].sort((a, b) =>
                    b.session_date.localeCompare(a.session_date)
                  )
                  const presentCount = attendance.filter((a) => a.status === 'present').length
                  const attendanceRate =
                    attendance.length === 0
                      ? null
                      : Math.round((presentCount / attendance.length) * 100)
                  const nextDate = nextSessionDate(cls.class_sessions)

                  return (
                    <div key={cls.id} style={{ marginBottom: '1.5rem' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                          marginBottom: '0.5rem',
                        }}
                      >
                        <h3 style={{ margin: 0 }}>{cls.name}</h3>
                        <span className="badge badge-outline">
                          {cls.grade_type === 'letter' ? 'Letter grade' : 'Pass / Fail'}
                        </span>
                      </div>
                      <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                        {nextDate
                          ? `Next class: ${formatDateWithWeekday(nextDate)}`
                          : 'No upcoming class dates scheduled'}
                      </p>

                      {attendanceRate !== null && (
                        <div style={{ marginBottom: '0.75rem', maxWidth: 280 }}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '0.8rem',
                              color: 'var(--color-text-muted)',
                              marginBottom: '0.25rem',
                            }}
                          >
                            <span>Attendance</span>
                            <span>{attendanceRate}%</span>
                          </div>
                          <div className="progress-track">
                            <div className="progress-fill" style={{ width: `${attendanceRate}%` }} />
                          </div>
                        </div>
                      )}

                      {cls.class_announcements.length > 0 && (
                        <div className="card" style={{ marginBottom: '1rem' }}>
                          {[...cls.class_announcements]
                            .sort((a, b) => b.created_at.localeCompare(a.created_at))
                            .map((a, i, arr) => (
                              <div
                                key={a.id}
                                style={{
                                  paddingBottom: i < arr.length - 1 ? '0.75rem' : 0,
                                  marginBottom: i < arr.length - 1 ? '0.75rem' : 0,
                                  borderBottom: i < arr.length - 1 ? '1px solid var(--color-border)' : 'none',
                                }}
                              >
                                <p style={{ margin: 0 }}>{a.message}</p>
                                <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                                  {new Date(a.created_at).toLocaleDateString()}
                                </span>
                              </div>
                            ))}
                        </div>
                      )}

                      <div className="dashboard-grid">
                        <div className="card" style={{ padding: 0 }}>
                          <div className="card-header">
                            <h3>Grades</h3>
                          </div>
                          {cls.grades.length === 0 ? (
                            <p style={{ padding: '1.25rem' }}>No grades recorded yet.</p>
                          ) : (
                            <ul style={{ listStyle: 'none', padding: '0.5rem 1.25rem', margin: 0 }}>
                              {cls.grades.map((g, i) => (
                                <li
                                  key={i}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '0.6rem 0',
                                    borderBottom:
                                      i < cls.grades.length - 1 ? '1px solid var(--color-border)' : 'none',
                                  }}
                                >
                                  <span>{g.name}</span>
                                  <span
                                    className={`badge ${
                                      cls.grade_type === 'letter'
                                        ? 'badge-outline'
                                        : g.grade === 'pass'
                                          ? 'badge-green'
                                          : 'badge-pink'
                                    }`}
                                  >
                                    {cls.grade_type === 'letter'
                                      ? g.grade
                                      : g.grade[0].toUpperCase() + g.grade.slice(1)}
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
            )
          })()}
      </div>
    </div>
  )
}

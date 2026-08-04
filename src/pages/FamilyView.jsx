import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'
import TopBar from '../components/TopBar'
import WelcomeBanner from '../components/WelcomeBanner'
import AccountSettings from './AccountSettings'
import BrowsePrograms from './BrowsePrograms'

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10)
}

// Groups a student's flat attendance/grades/enrollment rows by class,
// since each of those tables just links back to a program_id.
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

// Parses as a local date (not UTC) so "2026-08-11" doesn't shift a day
// when formatted, then renders like "Tuesday, Aug 11".
function formatDateWithWeekday(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
}

// Read-only view for parents and students. RLS on the students table
// already limits results to whichever student(s) this account is linked
// to (as parent_profile_id or student_profile_id) — no extra filtering
// needed here.
export default function FamilyView() {
  const { profile } = useAuth()
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedStudentId, setSelectedStudentId] = useState(null)
  const [showAccountSettings, setShowAccountSettings] = useState(false)
  const [teammatesByProgramId, setTeammatesByProgramId] = useState({})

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
        setSelectedStudentId(data?.[0]?.id ?? null)
        setLoading(false)
      })
  }, [])

  const selectedStudent = students.find((s) => s.id === selectedStudentId)

  useEffect(() => {
    if (!selectedStudent) return

    const programIds = selectedStudent.student_programs.map((sp) => sp.programs.id)
    if (programIds.length === 0) {
      setTeammatesByProgramId({})
      return
    }

    supabase
      .from('student_programs')
      .select('program_id, status, students ( id, name )')
      .in('program_id', programIds)
      .eq('status', 'enrolled')
      .then(({ data }) => {
        const byProgram = {}
        ;(data ?? []).forEach((row) => {
          if (row.students.id === selectedStudent.id) return
          if (!byProgram[row.program_id]) byProgram[row.program_id] = []
          byProgram[row.program_id].push(row.students.name)
        })
        setTeammatesByProgramId(byProgram)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStudentId])

  return (
    <div>
      <TopBar>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-secondary"
            onClick={() => setShowAccountSettings((v) => !v)}
          >
            {showAccountSettings ? 'Back to progress' : 'Account settings'}
          </button>
          <button className="btn btn-secondary" onClick={() => supabase.auth.signOut()}>
            Sign out ({profile.full_name})
          </button>
        </div>
      </TopBar>

      <WelcomeBanner title={`Welcome, ${profile.full_name}`} subtitle="Progress overview" />

      <div className="page-container">
        {showAccountSettings && <AccountSettings />}
        {!showAccountSettings && (
          <>
        {loading && <p>Loading...</p>}
        {!loading && students.length === 0 && <p>No students linked to this account yet.</p>}

        {students.length > 1 && (
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            {students.map((s) => (
              <button
                key={s.id}
                className={s.id === selectedStudentId ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                onClick={() => setSelectedStudentId(s.id)}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}

        {selectedStudent &&
          (() => {
            const student = selectedStudent
            const classes = groupByClass(student).sort((a, b) => a.name.localeCompare(b.name))

            const allGrades = classes.flatMap((c) =>
              c.grades.map((g) => ({ ...g, gradeType: c.grade_type }))
            )
            const passedCount = allGrades.filter((g) =>
              g.gradeType === 'letter' ? g.grade !== 'F' : g.grade === 'pass'
            ).length
            const allAttendance = classes.flatMap((c) => c.attendance)
            const overallPresent = allAttendance.filter((a) => a.status === 'present').length
            const overallRate =
              allAttendance.length === 0
                ? null
                : Math.round((overallPresent / allAttendance.length) * 100)

            return (
              <div key={student.id}>
                <h2>{student.name}</h2>

                {profile.role === 'student' && classes.length > 0 && (
                  <div
                    className="dashboard-grid"
                    style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: '1.5rem' }}
                  >
                    <div className="card stat-tile">
                      <div className="stat-number">{classes.length}</div>
                      <div className="stat-label">Class{classes.length === 1 ? '' : 'es'}</div>
                    </div>
                    <div className="card stat-tile">
                      <div className="stat-number">{passedCount}</div>
                      <div className="stat-label">
                        Assignment{passedCount === 1 ? '' : 's'} passed
                      </div>
                    </div>
                    <div className="card stat-tile">
                      <div className="stat-number">{overallRate !== null ? `${overallRate}%` : '—'}</div>
                      <div className="stat-label">Overall attendance</div>
                    </div>
                  </div>
                )}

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

                    {teammatesByProgramId[cls.id]?.length > 0 && (
                      <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                        Teammates: {teammatesByProgramId[cls.id].sort().join(', ')}
                      </p>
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

          <div style={{ marginTop: '2rem' }}>
            <BrowsePrograms />
          </div>
          </>
        )}
      </div>
    </div>
  )
}

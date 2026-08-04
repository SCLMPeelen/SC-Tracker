import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import { downloadCsv } from '../../utils/csv'

// Same per-class grouping approach as the parent/student view, just
// fetched fresh here so this screen works standalone from the Students tab.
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

export default function StudentTranscript({ studentId, onBack }) {
  const [student, setStudent] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('students')
      .select(
        `id, name,
         student_programs ( programs ( id, name, grade_type ) ),
         attendance ( session_date, status, program_id ),
         assignment_grades ( grade, assignments ( name, program_id ) )`
      )
      .eq('id', studentId)
      .single()
      .then(({ data }) => {
        setStudent(data)
        setLoading(false)
      })
  }, [studentId])

  if (loading) return <p>Loading transcript...</p>
  if (!student) return <p>Student not found.</p>

  const classes = groupByClass(student).sort((a, b) => a.name.localeCompare(b.name))

  function handleExportAttendance() {
    const rows = classes.flatMap((cls) =>
      cls.attendance.map((a) => ({
        Class: cls.name,
        Date: a.session_date,
        Status: a.status,
      }))
    )
    downloadCsv(`${student.name} - attendance.csv`, ['Class', 'Date', 'Status'], rows)
  }

  function handleExportGrades() {
    const rows = classes.flatMap((cls) =>
      cls.grades.map((g) => ({
        Class: cls.name,
        Assignment: g.name,
        Grade: g.grade,
      }))
    )
    downloadCsv(`${student.name} - grades.csv`, ['Class', 'Assignment', 'Grade'], rows)
  }

  return (
    <div>
      <button
        className="btn btn-secondary btn-sm no-print"
        onClick={onBack}
        style={{ marginBottom: '1rem' }}
      >
        ← Back to students
      </button>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.5rem',
        }}
      >
        <h1 style={{ margin: 0 }}>{student.name}</h1>
        <div className="no-print">
          <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
            Print
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleExportAttendance}
            style={{ marginLeft: '0.5rem' }}
          >
            Export attendance (CSV)
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleExportGrades}
            style={{ marginLeft: '0.5rem' }}
          >
            Export grades (CSV)
          </button>
        </div>
      </div>

      {classes.length === 0 && (
        <p style={{ color: 'var(--color-text-muted)' }}>Not enrolled in any class yet.</p>
      )}

      {classes.map((cls) => {
        const attendance = [...cls.attendance].sort((a, b) =>
          b.session_date.localeCompare(a.session_date)
        )
        const presentCount = attendance.filter((a) => a.status === 'present').length
        const attendanceRate =
          attendance.length === 0 ? null : Math.round((presentCount / attendance.length) * 100)

        return (
          <div key={cls.id} style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
              <h3 style={{ margin: 0 }}>{cls.name}</h3>
              <span className="badge badge-outline">
                {cls.grade_type === 'letter' ? 'Letter grade' : 'Pass / Fail'}
              </span>
            </div>
            {attendanceRate !== null && (
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                Attendance: {attendanceRate}% ({presentCount}/{attendance.length} sessions)
              </p>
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
                          borderBottom: i < cls.grades.length - 1 ? '1px solid var(--color-border)' : 'none',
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
                          {cls.grade_type === 'letter' ? g.grade : g.grade[0].toUpperCase() + g.grade.slice(1)}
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
                          borderBottom: i < attendance.length - 1 ? '1px solid var(--color-border)' : 'none',
                        }}
                      >
                        <span>{a.session_date}</span>
                        <span className={`badge ${a.status === 'present' ? 'badge-green' : 'badge-pink'}`}>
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
}

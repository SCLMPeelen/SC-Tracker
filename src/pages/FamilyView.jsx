import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'

const STATUS_LABELS = {
  not_started: 'Not started',
  in_progress: 'In progress',
  mastered: 'Mastered',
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
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>Progress</h1>
      <button onClick={() => supabase.auth.signOut()} style={{ marginBottom: '1.5rem' }}>
        Sign out ({profile.full_name})
      </button>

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
            <p style={{ color: '#666' }}>
              {student.student_programs.map((sp) => sp.programs.name).join(', ') ||
                'Not enrolled in any program'}
            </p>

            <h3>Skills</h3>
            {skills.length === 0 && <p>No skill progress recorded yet.</p>}
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {skills.map((sp, i) => (
                <li key={i} style={{ padding: '0.4rem 0', borderBottom: '1px solid #eee' }}>
                  {sp.skills.name} — <strong>{STATUS_LABELS[sp.status]}</strong>{' '}
                  <span style={{ color: '#999' }}>
                    ({new Date(sp.updated_at).toLocaleDateString()})
                  </span>
                </li>
              ))}
            </ul>

            <h3>Attendance</h3>
            {attendance.length === 0 && <p>No attendance recorded yet.</p>}
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {attendance.map((a, i) => (
                <li key={i} style={{ padding: '0.4rem 0', borderBottom: '1px solid #eee' }}>
                  {a.session_date} — <strong>{a.status}</strong>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}

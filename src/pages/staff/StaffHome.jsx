import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10)
}

export default function StaffHome({ onGoToClasses }) {
  const [todayClasses, setTodayClasses] = useState([])
  const [classCount, setClassCount] = useState(0)
  const [studentCount, setStudentCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const today = todayIsoDate()
    Promise.all([
      supabase
        .from('class_sessions')
        .select('program_id, programs ( name )')
        .eq('session_date', today),
      supabase.from('programs').select('id', { count: 'exact', head: true }),
      supabase.from('students').select('id', { count: 'exact', head: true }),
    ]).then(([sessionsRes, programsRes, studentsRes]) => {
      setTodayClasses(sessionsRes.data ?? [])
      setClassCount(programsRes.count ?? 0)
      setStudentCount(studentsRes.count ?? 0)
      setLoading(false)
    })
  }, [])

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Home</h1>

      <div className="dashboard-grid">
        <div className="card" style={{ padding: 0 }}>
          <div className="card-header">
            <h3>Today's classes</h3>
          </div>
          {loading ? (
            <p style={{ padding: '1.5rem' }}>Loading...</p>
          ) : todayClasses.length === 0 ? (
            <p style={{ padding: '1.5rem' }}>No classes scheduled today.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: '0.5rem 1.25rem', margin: 0 }}>
              {todayClasses.map((c, i) => (
                <li
                  key={i}
                  style={{
                    padding: '0.6rem 0',
                    borderBottom: i < todayClasses.length - 1 ? '1px solid var(--color-border)' : 'none',
                  }}
                >
                  {c.programs.name}
                </li>
              ))}
            </ul>
          )}
          <div style={{ padding: '1.25rem', paddingTop: 0 }}>
            <button className="btn btn-secondary" onClick={onGoToClasses}>
              Go to Classes
            </button>
          </div>
        </div>

        <div className="card">
          <h3>Overview</h3>
          <p style={{ color: 'var(--color-text-muted)' }}>{classCount} classes</p>
          <p style={{ color: 'var(--color-text-muted)' }}>{studentCount} students</p>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import { useAuth } from '../../AuthContext'
import ClassDetail from './ClassDetail'
import AccountSettings from '../AccountSettings'
import ManageStaff from './ManageStaff'
import ManageSchoolAdmins from './ManageSchoolAdmins'

const GRADE_TYPE_LABELS = {
  pass_fail: 'Pass / Fail',
  letter: 'Letter grade',
}

// "Templates" here just means: any class, opened for editing (name,
// grading style, assignments) without going through the Classes list.
export default function SettingsTab() {
  const { profile } = useAuth()
  const [programs, setPrograms] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selectedProgramId, setSelectedProgramId] = useState(null)

  function loadPrograms() {
    setLoading(true)
    setLoadError('')
    supabase
      .from('programs')
      .select('id, name, grade_type, start_date, end_date, curriculum, capacity, registration_url, assignments ( id )')
      .order('name')
      .then(({ data, error }) => {
        if (error) setLoadError(error.message)
        setPrograms(data ?? [])
        setLoading(false)
      })
  }

  useEffect(() => {
    loadPrograms()
  }, [])

  if (selectedProgramId) {
    const program = programs.find((p) => p.id === selectedProgramId)
    return (
      <ClassDetail
        program={program}
        onBack={() => setSelectedProgramId(null)}
        onUpdated={loadPrograms}
        onDeleted={() => {
          setSelectedProgramId(null)
          loadPrograms()
        }}
      />
    )
  }

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Settings</h1>

      <div style={{ marginBottom: '1.5rem' }}>
        <AccountSettings />
      </div>

      {profile.staff_tier === 'admin' && (
        <div style={{ marginBottom: '1.5rem' }}>
          <ManageStaff />
        </div>
      )}

      {profile.staff_tier === 'admin' && (
        <div style={{ marginBottom: '1.5rem' }}>
          <ManageSchoolAdmins />
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        <div className="card-header">
          <h3>Templates</h3>
        </div>
        <p style={{ padding: '1rem 1.25rem 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
          Every class doubles as a template — pick one below to rename it, change its grading
          style, or edit its assignments.
        </p>

        {loading ? (
          <p style={{ padding: '1.5rem' }}>Loading templates...</p>
        ) : loadError ? (
          <p style={{ padding: '1.5rem', color: 'crimson' }}>Error loading templates: {loadError}</p>
        ) : programs.length === 0 ? (
          <p style={{ padding: '1.5rem' }}>No classes yet.</p>
        ) : (
          <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Class</th>
                <th>Grading</th>
                <th>Assignments</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {programs.map((program) => (
                <tr
                  key={program.id}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedProgramId(program.id)}
                >
                  <td style={{ fontWeight: 600 }}>{program.name}</td>
                  <td>
                    <span className="badge badge-outline">
                      {GRADE_TYPE_LABELS[program.grade_type]}
                    </span>
                  </td>
                  <td>{program.assignments.length}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import AddProgramForm from './AddProgramForm'
import ClassDetail from './ClassDetail'

const GRADE_TYPE_LABELS = {
  pass_fail: 'Pass / Fail',
  letter: 'Letter grade',
}

export default function ClassesTab() {
  const [programs, setPrograms] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [selectedProgramId, setSelectedProgramId] = useState(null)
  const [search, setSearch] = useState('')

  function loadPrograms() {
    setLoading(true)
    setLoadError('')
    supabase
      .from('programs')
      .select(
        'id, name, grade_type, start_date, end_date, curriculum, capacity, registration_url, assignments ( id ), student_programs ( student_id, status )'
      )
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

  const filteredPrograms = programs.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
        }}
      >
        <h1>Classes</h1>
        {!showAddForm && (
          <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>
            + Add class
          </button>
        )}
      </div>

      {showAddForm && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>Add class</h3>
          <AddProgramForm
            onAdded={() => {
              setShowAddForm(false)
              loadPrograms()
            }}
            onCancel={() => setShowAddForm(false)}
          />
        </div>
      )}

      {programs.length > 0 && (
        <input
          type="text"
          className="input"
          placeholder="Search classes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 320, marginBottom: '1rem' }}
        />
      )}

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <p style={{ padding: '1.5rem' }}>Loading classes...</p>
        ) : loadError ? (
          <p style={{ padding: '1.5rem', color: 'crimson' }}>Error loading classes: {loadError}</p>
        ) : programs.length === 0 ? (
          <p style={{ padding: '1.5rem' }}>No classes yet.</p>
        ) : filteredPrograms.length === 0 ? (
          <p style={{ padding: '1.5rem' }}>No classes match "{search}".</p>
        ) : (
          <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Class</th>
                <th>Grading</th>
                <th>Students</th>
                <th>Assignments</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredPrograms.map((program) => (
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
                  <td>
                    {program.student_programs.filter((sp) => sp.status === 'enrolled').length}
                    {program.capacity ? ` / ${program.capacity}` : ''}
                    {program.student_programs.some((sp) => sp.status === 'waitlisted') &&
                      ` (+${program.student_programs.filter((sp) => sp.status === 'waitlisted').length} waitlisted)`}
                  </td>
                  <td>{program.assignments.length}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm">Open</button>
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

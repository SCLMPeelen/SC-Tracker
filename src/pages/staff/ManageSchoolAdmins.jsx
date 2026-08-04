import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

// Only shown to admin-tier staff. School administrator accounts are
// created the same way parent/student accounts are (self-signup or a
// direct invite) — this panel just lets admin staff tag which school
// each one belongs to, since that's what scopes their read-only access
// (see migration 0013_school_admin_role.sql).
export default function ManageSchoolAdmins() {
  const [admins, setAdmins] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState(null)
  const [draftSchool, setDraftSchool] = useState({})

  function load() {
    setLoading(true)
    supabase
      .from('profiles')
      .select('id, full_name, school')
      .eq('role', 'school_admin')
      .order('full_name')
      .then(({ data }) => {
        setAdmins(data ?? [])
        setLoading(false)
      })
  }

  useEffect(() => {
    load()
  }, [])

  async function handleSave(adminId) {
    setSavingId(adminId)
    setError('')

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ school: draftSchool[adminId]?.trim() || null })
      .eq('id', adminId)

    if (updateError) {
      setError(updateError.message)
      setSavingId(null)
      return
    }

    setSavingId(null)
    load()
  }

  return (
    <div className="card" style={{ padding: 0 }}>
      <div className="card-header">
        <h3>School administrators</h3>
      </div>
      <p style={{ padding: '1rem 1.25rem 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
        Read-only accounts for partner schools. Whatever school you set here controls which
        students that account can see — tag a student with the same school (from Students →
        Edit) to make them visible.
      </p>

      {error && <p style={{ padding: '0 1.25rem', color: 'crimson' }}>{error}</p>}

      {loading ? (
        <p style={{ padding: '1.5rem' }}>Loading school administrators...</p>
      ) : admins.length === 0 ? (
        <p style={{ padding: '1.5rem' }}>
          No school administrator accounts yet. Once someone signs up with that role, they'll
          show up here so you can assign their school.
        </p>
      ) : (
        <ul style={{ listStyle: 'none', padding: '0.5rem 1.25rem', margin: 0 }}>
          {admins.map((a, i) => (
            <li
              key={a.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                flexWrap: 'wrap',
                padding: '0.75rem 0',
                borderBottom: i < admins.length - 1 ? '1px solid var(--color-border)' : 'none',
              }}
            >
              <span>{a.full_name}</span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  className="input"
                  type="text"
                  placeholder="School name"
                  value={draftSchool[a.id] ?? a.school ?? ''}
                  onChange={(e) => setDraftSchool((d) => ({ ...d, [a.id]: e.target.value }))}
                  style={{ width: 'auto' }}
                />
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={savingId === a.id}
                  onClick={() => handleSave(a.id)}
                >
                  {savingId === a.id ? 'Saving...' : 'Save'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

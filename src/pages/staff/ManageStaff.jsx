import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import { useAuth } from '../../AuthContext'

const TIER_LABELS = {
  admin: 'Admin',
  assistant: 'Assistant',
}

// Only shown to admin-tier staff. Assistants can do everything
// day-to-day (attendance, grades, roster, announcements) but can't
// delete a class or student, and can't change anyone's tier here.
export default function ManageStaff() {
  const { profile: myProfile } = useAuth()
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState(null)

  function load() {
    setLoading(true)
    supabase
      .from('profiles')
      .select('id, full_name, staff_tier')
      .eq('role', 'staff')
      .order('full_name')
      .then(({ data }) => {
        setStaff(data ?? [])
        setLoading(false)
      })
  }

  useEffect(() => {
    load()
  }, [])

  async function handleTierChange(staffId, tier) {
    setSavingId(staffId)
    setError('')

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ staff_tier: tier })
      .eq('id', staffId)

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
        <h3>Staff</h3>
      </div>
      <p style={{ padding: '1rem 1.25rem 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
        Admins can delete classes and students; assistants can do everything else (attendance,
        grades, roster, announcements).
      </p>

      {error && <p style={{ padding: '0 1.25rem', color: 'crimson' }}>{error}</p>}

      {loading ? (
        <p style={{ padding: '1.5rem' }}>Loading staff...</p>
      ) : staff.length === 0 ? (
        <p style={{ padding: '1.5rem' }}>No staff accounts yet.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: '0.5rem 1.25rem', margin: 0 }}>
          {staff.map((s, i) => (
            <li
              key={s.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem 0',
                borderBottom: i < staff.length - 1 ? '1px solid var(--color-border)' : 'none',
              }}
            >
              <span>
                {s.full_name}
                {s.id === myProfile.id && (
                  <span style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}> (you)</span>
                )}
              </span>
              <select
                className="input"
                style={{ width: 'auto' }}
                value={s.staff_tier ?? 'assistant'}
                disabled={savingId === s.id}
                onChange={(e) => handleTierChange(s.id, e.target.value)}
              >
                {Object.entries(TIER_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

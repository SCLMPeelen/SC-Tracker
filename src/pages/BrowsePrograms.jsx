import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

// Lists every program that has a registration link set, regardless of
// whether the current family is already enrolled — this is for
// discovering/signing up for new programs, not managing existing ones.
export default function BrowsePrograms() {
  const [programs, setPrograms] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('programs')
      .select('id, name, registration_url')
      .not('registration_url', 'is', null)
      .order('name')
      .then(({ data }) => {
        setPrograms(data ?? [])
        setLoading(false)
      })
  }, [])

  return (
    <div className="card" style={{ padding: 0 }}>
      <div className="card-header">
        <h3>Programs open for registration</h3>
      </div>
      {loading ? (
        <p style={{ padding: '1.5rem' }}>Loading...</p>
      ) : programs.length === 0 ? (
        <p style={{ padding: '1.5rem' }}>No programs currently open for registration.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: '0.5rem 1.25rem', margin: 0 }}>
          {programs.map((p, i) => (
            <li
              key={p.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem 0',
                borderBottom: i < programs.length - 1 ? '1px solid var(--color-border)' : 'none',
              }}
            >
              <span>{p.name}</span>
              <a
                href={p.registration_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-sm"
              >
                Register
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

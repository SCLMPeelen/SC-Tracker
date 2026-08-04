import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

export default function ClassAnnouncements({ programId }) {
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function load() {
    setLoading(true)
    supabase
      .from('class_announcements')
      .select('id, message, created_at')
      .eq('program_id', programId)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setAnnouncements(data ?? [])
        setLoading(false)
      })
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programId])

  async function handleAdd(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const {
      data: { user },
    } = await supabase.auth.getUser()

    const { error: insertError } = await supabase
      .from('class_announcements')
      .insert({ program_id: programId, message, created_by: user.id })

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
      return
    }

    setMessage('')
    setSaving(false)
    load()
  }

  async function handleDelete(id) {
    setSaving(true)
    setError('')

    const { error: deleteError } = await supabase.from('class_announcements').delete().eq('id', id)

    if (deleteError) {
      setError(deleteError.message)
      setSaving(false)
      return
    }

    setSaving(false)
    load()
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>Post an announcement</h3>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
          Visible to parents and students linked to this class.
        </p>
        <form onSubmit={handleAdd}>
          <div className="field-group">
            <textarea
              className="input"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Bring safety glasses next week"
              required
            />
          </div>
          {error && <p style={{ color: 'crimson' }}>{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Posting...' : 'Post announcement'}
          </button>
        </form>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <p style={{ padding: '1.5rem' }}>Loading announcements...</p>
        ) : announcements.length === 0 ? (
          <p style={{ padding: '1.5rem' }}>No announcements yet.</p>
        ) : (
          announcements.map((a) => (
            <div
              key={a.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '1rem',
                padding: '1rem 1.25rem',
                borderBottom: '1px solid var(--color-border)',
              }}
            >
              <div>
                <p style={{ margin: 0 }}>{a.message}</p>
                <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                  {new Date(a.created_at).toLocaleDateString()}
                </span>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                disabled={saving}
                onClick={() => handleDelete(a.id)}
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

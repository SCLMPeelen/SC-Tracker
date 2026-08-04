import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

const WEEKDAYS = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
]

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10)
}

// Parses/formats using local date parts (not toISOString/Date parsing,
// which interpret 'YYYY-MM-DD' as UTC and can shift the date by a day).
function parseIsoDate(str) {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function formatIsoDate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function generateDates(startStr, endStr, weekdays) {
  const start = parseIsoDate(startStr)
  const end = parseIsoDate(endStr)
  const dates = []
  const cursor = new Date(start)
  while (cursor <= end) {
    if (weekdays.includes(cursor.getDay())) {
      dates.push(formatIsoDate(cursor))
    }
    cursor.setDate(cursor.getDate() + 1)
  }
  return dates
}

export default function ClassSchedule({ program }) {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [newDate, setNewDate] = useState(todayIsoDate())
  const [startDate, setStartDate] = useState(program.start_date ?? '')
  const [endDate, setEndDate] = useState(program.end_date ?? '')
  const [selectedWeekdays, setSelectedWeekdays] = useState([])
  const [savingSession, setSavingSession] = useState(false)
  const [savingTerm, setSavingTerm] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [termSaved, setTermSaved] = useState(false)
  const [generatedCount, setGeneratedCount] = useState(null)

  function load() {
    setLoading(true)
    supabase
      .from('class_sessions')
      .select('id, session_date')
      .eq('program_id', program.id)
      .order('session_date')
      .then(({ data, error }) => {
        if (error) setError(error.message)
        setSessions(data ?? [])
        setLoading(false)
      })
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program.id])

  function toggleWeekday(value) {
    setSelectedWeekdays((current) =>
      current.includes(value) ? current.filter((d) => d !== value) : [...current, value]
    )
  }

  async function handleAddSession(e) {
    e.preventDefault()
    setSavingSession(true)
    setError('')

    const { error: insertError } = await supabase
      .from('class_sessions')
      .insert({ program_id: program.id, session_date: newDate })

    if (insertError) {
      setError(insertError.message)
      setSavingSession(false)
      return
    }

    setSavingSession(false)
    load()
  }

  async function handleRemoveSession(id) {
    setSavingSession(true)
    setError('')

    const { error: deleteError } = await supabase.from('class_sessions').delete().eq('id', id)

    if (deleteError) {
      setError(deleteError.message)
      setSavingSession(false)
      return
    }

    setSavingSession(false)
    load()
  }

  async function handleSaveTerm(e) {
    e.preventDefault()
    setSavingTerm(true)
    setError('')
    setTermSaved(false)

    const { error: updateError } = await supabase
      .from('programs')
      .update({ start_date: startDate || null, end_date: endDate || null })
      .eq('id', program.id)

    if (updateError) {
      setError(updateError.message)
      setSavingTerm(false)
      return
    }

    setSavingTerm(false)
    setTermSaved(true)
  }

  async function handleGenerate() {
    setGenerating(true)
    setError('')
    setGeneratedCount(null)

    const dates = generateDates(startDate, endDate, selectedWeekdays)

    const { error: upsertError } = await supabase
      .from('class_sessions')
      .upsert(
        dates.map((d) => ({ program_id: program.id, session_date: d })),
        { onConflict: 'program_id,session_date', ignoreDuplicates: true }
      )

    if (upsertError) {
      setError(upsertError.message)
      setGenerating(false)
      return
    }

    setGenerating(false)
    setGeneratedCount(dates.length)
    load()
  }

  const canGenerate = startDate && endDate && selectedWeekdays.length > 0

  return (
    <div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>Term dates</h3>
        <form
          onSubmit={handleSaveTerm}
          style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: '1.25rem' }}
        >
          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label" htmlFor="start-date">
              Start date
            </label>
            <input
              id="start-date"
              type="date"
              className="input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label" htmlFor="end-date">
              End date
            </label>
            <input
              id="end-date"
              type="date"
              className="input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={savingTerm}>
            {savingTerm ? 'Saving...' : 'Save'}
          </button>
          {termSaved && (
            <span style={{ color: 'var(--color-primary-light)', fontSize: '0.85rem' }}>Saved!</span>
          )}
        </form>

        <p className="field-label" style={{ marginBottom: '0.4rem' }}>
          Meets on
        </p>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          {WEEKDAYS.map((day) => (
            <label key={day.value} className="checkbox-row">
              <input
                type="checkbox"
                checked={selectedWeekdays.includes(day.value)}
                onChange={() => toggleWeekday(day.value)}
              />
              {day.label}
            </label>
          ))}
        </div>

        <button className="btn btn-primary" onClick={handleGenerate} disabled={!canGenerate || generating}>
          {generating ? 'Generating...' : 'Generate meeting dates'}
        </button>
        {generatedCount !== null && (
          <span style={{ color: 'var(--color-primary-light)', fontSize: '0.85rem', marginLeft: '0.75rem' }}>
            {generatedCount} date{generatedCount === 1 ? '' : 's'} added (duplicates skipped)
          </span>
        )}
      </div>

      <div className="card">
        <h3>Meeting dates</h3>

        <form onSubmit={handleAddSession} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <input
            type="date"
            className="input"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            style={{ maxWidth: 200 }}
          />
          <button type="submit" className="btn btn-primary" disabled={savingSession}>
            + Add date
          </button>
        </form>

        {error && <p style={{ color: 'crimson' }}>{error}</p>}

        {loading ? (
          <p>Loading schedule...</p>
        ) : sessions.length === 0 ? (
          <p>No meeting dates scheduled yet.</p>
        ) : (
          sessions.map((s) => (
            <div
              key={s.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.5rem 0',
                borderBottom: '1px solid var(--color-border)',
              }}
            >
              <span>{s.session_date}</span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={savingSession}
                onClick={() => handleRemoveSession(s.id)}
              >
                Remove
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

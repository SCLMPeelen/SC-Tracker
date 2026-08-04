import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import { parseCsv } from '../../utils/csv'

function normalizeDate(str) {
  const trimmed = (str ?? '').trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed
  const mdy = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (mdy) {
    const [, m, d, y] = mdy
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  }
  return null
}

function normalizeStatus(str) {
  const lower = (str ?? '').trim().toLowerCase()
  if (lower === 'present' || lower === 'p') return 'present'
  if (lower === 'absent' || lower === 'a') return 'absent'
  return null
}

// Expects a CSV with "Student", "Date", "Status" columns — the same
// shape our own attendance export uses — so staff can prep a
// spreadsheet from a paper roster and bring the history in at once.
export default function ClassAttendanceImport({ programId, students, onImported, onCancel }) {
  const [rows, setRows] = useState([])
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const [importing, setImporting] = useState(false)
  const [importedCount, setImportedCount] = useState(null)

  const studentByName = new Map(students.map((s) => [s.name.trim().toLowerCase(), s]))

  function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    setError('')
    setImportedCount(null)
    setFileName(file.name)

    const reader = new FileReader()
    reader.onload = () => {
      const parsed = parseCsv(String(reader.result))
      const withHeaderKeys = parsed.map((row) => {
        const get = (key) =>
          row[key] ?? row[Object.keys(row).find((k) => k.toLowerCase() === key.toLowerCase())]
        const studentName = get('Student') ?? get('Name')
        const date = normalizeDate(get('Date'))
        const status = normalizeStatus(get('Status'))
        const student = studentName ? studentByName.get(studentName.trim().toLowerCase()) : null

        return {
          studentName,
          date,
          status,
          studentId: student?.id ?? null,
          valid: Boolean(student && date && status),
        }
      })
      setRows(withHeaderKeys)
    }
    reader.readAsText(file)
  }

  const validRows = rows.filter((r) => r.valid)
  const invalidRows = rows.filter((r) => !r.valid)

  async function handleImport() {
    setImporting(true)
    setError('')

    const {
      data: { user },
    } = await supabase.auth.getUser()

    const uniqueDates = [...new Set(validRows.map((r) => r.date))]

    const { error: sessionError } = await supabase.from('class_sessions').upsert(
      uniqueDates.map((d) => ({ program_id: programId, session_date: d })),
      { onConflict: 'program_id,session_date', ignoreDuplicates: true }
    )

    if (sessionError) {
      setError(sessionError.message)
      setImporting(false)
      return
    }

    const attendanceRows = validRows.map((r) => ({
      student_id: r.studentId,
      program_id: programId,
      session_date: r.date,
      status: r.status,
      recorded_by: user.id,
      updated_at: new Date().toISOString(),
    }))

    const { error: upsertError } = await supabase
      .from('attendance')
      .upsert(attendanceRows, { onConflict: 'student_id,program_id,session_date' })

    if (upsertError) {
      setError(upsertError.message)
      setImporting(false)
      return
    }

    setImporting(false)
    setImportedCount(validRows.length)
    onImported()
  }

  return (
    <div className="card">
      <h3>Import attendance from CSV</h3>
      <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
        Columns: <strong>Student</strong> (must match a name on this class's roster exactly),{' '}
        <strong>Date</strong> (YYYY-MM-DD or MM/DD/YYYY), <strong>Status</strong> (present/absent).
      </p>

      <input type="file" accept=".csv" onChange={handleFile} style={{ marginBottom: '1rem' }} />

      {rows.length > 0 && (
        <>
          <p style={{ marginBottom: '0.5rem' }}>
            <strong>{fileName}</strong>: {validRows.length} row{validRows.length === 1 ? '' : 's'}{' '}
            ready to import
            {invalidRows.length > 0 && `, ${invalidRows.length} skipped (see below)`}
          </p>

          <div className="table-scroll" style={{ marginBottom: '1rem' }}>
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td>{r.studentName || '—'}</td>
                    <td>{r.date || '—'}</td>
                    <td>{r.status || '—'}</td>
                    <td>
                      {r.valid ? (
                        <span className="badge badge-green">OK</span>
                      ) : (
                        <span className="badge badge-pink">
                          {!r.studentId ? 'Student not found' : !r.date ? 'Bad date' : 'Bad status'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {importedCount !== null && (
        <p style={{ color: 'var(--color-primary-light)' }}>
          Imported {importedCount} attendance record{importedCount === 1 ? '' : 's'}!
        </p>
      )}

      <button
        className="btn btn-primary"
        onClick={handleImport}
        disabled={importing || validRows.length === 0}
      >
        {importing ? 'Importing...' : `Import ${validRows.length || ''} record${validRows.length === 1 ? '' : 's'}`}
      </button>
      <button type="button" className="btn btn-secondary" onClick={onCancel} style={{ marginLeft: '0.5rem' }}>
        Close
      </button>
    </div>
  )
}

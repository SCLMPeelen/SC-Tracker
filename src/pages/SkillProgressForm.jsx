import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

const STATUS_OPTIONS = ['not_started', 'in_progress', 'mastered']

// Saves each skill's status as soon as it's changed, rather than needing
// a separate submit button per skill.
export default function SkillProgressForm({ studentId, programIds, onClose }) {
  const [skills, setSkills] = useState([])
  const [progressBySkillId, setProgressBySkillId] = useState({})
  const [loading, setLoading] = useState(true)
  const [savingSkillId, setSavingSkillId] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      const { data: skillsData } = await supabase
        .from('skills')
        .select('id, name, program_id')
        .in('program_id', programIds)
        .order('sort_order')

      const { data: progressData } = await supabase
        .from('skill_progress')
        .select('skill_id, status')
        .eq('student_id', studentId)

      const map = {}
      ;(progressData ?? []).forEach((p) => {
        map[p.skill_id] = p.status
      })

      setSkills(skillsData ?? [])
      setProgressBySkillId(map)
      setLoading(false)
    }
    load()
  }, [studentId, programIds])

  async function handleStatusChange(skillId, status) {
    setSavingSkillId(skillId)
    setError('')

    const {
      data: { user },
    } = await supabase.auth.getUser()

    const { error: upsertError } = await supabase.from('skill_progress').upsert(
      {
        student_id: studentId,
        skill_id: skillId,
        status,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'student_id,skill_id' }
    )

    if (upsertError) {
      setError(upsertError.message)
    } else {
      setProgressBySkillId((current) => ({ ...current, [skillId]: status }))
    }
    setSavingSkillId(null)
  }

  if (loading) return <p>Loading skills...</p>

  return (
    <div>
      {skills.length === 0 && <p>No skills found for this student's programs.</p>}
      {skills.map((skill) => (
        <div
          key={skill.id}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            padding: '0.5rem 0',
          }}
        >
          <span>{skill.name}</span>
          <select
            className="input"
            value={progressBySkillId[skill.id] ?? 'not_started'}
            onChange={(e) => handleStatusChange(skill.id, e.target.value)}
            disabled={savingSkillId === skill.id}
            style={{ width: 'auto' }}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      ))}

      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      <button type="button" className="btn btn-secondary" onClick={onClose} style={{ marginTop: '0.75rem' }}>
        Done
      </button>
    </div>
  )
}

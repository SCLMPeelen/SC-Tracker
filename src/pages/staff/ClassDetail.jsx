import { useState } from 'react'
import ClassAttendance from './ClassAttendance'
import ClassGrades from './ClassGrades'
import ClassRoster from './ClassRoster'
import ClassSchedule from './ClassSchedule'
import ClassSettings from './ClassSettings'
import ClassAnnouncements from './ClassAnnouncements'

export default function ClassDetail({ program, onBack, onUpdated, onDeleted }) {
  const [tab, setTab] = useState('roster')

  return (
    <div>
      <button
        className="btn btn-secondary btn-sm no-print"
        onClick={onBack}
        style={{ marginBottom: '1rem' }}
      >
        ← Back to classes
      </button>

      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
        }}
      >
        <h1>{program.name}</h1>
        <span className="badge badge-outline">
          {program.grade_type === 'letter' ? 'Letter grade' : 'Pass / Fail'}
        </span>
      </div>

      <div
        className="no-print"
        style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}
      >
        <button
          className={tab === 'roster' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => setTab('roster')}
        >
          Roster
        </button>
        <button
          className={tab === 'schedule' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => setTab('schedule')}
        >
          Schedule
        </button>
        <button
          className={tab === 'attendance' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => setTab('attendance')}
        >
          Attendance
        </button>
        <button
          className={tab === 'grades' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => setTab('grades')}
        >
          Grades
        </button>
        <button
          className={tab === 'announcements' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => setTab('announcements')}
        >
          Announcements
        </button>
        <button
          className={tab === 'settings' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => setTab('settings')}
        >
          Settings
        </button>
      </div>

      {tab === 'roster' && (
        <ClassRoster programId={program.id} programName={program.name} capacity={program.capacity} />
      )}
      {tab === 'schedule' && <ClassSchedule program={program} />}
      {tab === 'attendance' && <ClassAttendance programId={program.id} />}
      {tab === 'grades' && <ClassGrades programId={program.id} gradeType={program.grade_type} />}
      {tab === 'announcements' && <ClassAnnouncements programId={program.id} />}
      {tab === 'settings' && (
        <ClassSettings program={program} onUpdated={onUpdated} onDeleted={onDeleted} />
      )}
    </div>
  )
}

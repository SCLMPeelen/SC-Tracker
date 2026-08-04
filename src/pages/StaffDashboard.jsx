import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'
import TopBar from '../components/TopBar'
import WelcomeBanner from '../components/WelcomeBanner'
import StaffHome from './staff/StaffHome'
import ClassesTab from './staff/ClassesTab'
import StudentsTab from './staff/StudentsTab'
import SettingsTab from './staff/SettingsTab'

export default function StaffDashboard() {
  const { profile } = useAuth()
  const [tab, setTab] = useState('home')

  return (
    <div>
      <TopBar>
        <button className="btn btn-secondary" onClick={() => supabase.auth.signOut()}>
          Sign out ({profile.full_name})
        </button>
      </TopBar>

      <WelcomeBanner title={`Welcome, ${profile.full_name}`} subtitle="Staff dashboard" />

      <div className="page-container">
        <div
          className="no-print"
          style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}
        >
          <button
            className={tab === 'home' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
            onClick={() => setTab('home')}
          >
            Home
          </button>
          <button
            className={tab === 'classes' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
            onClick={() => setTab('classes')}
          >
            Classes
          </button>
          <button
            className={tab === 'students' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
            onClick={() => setTab('students')}
          >
            Students
          </button>
          <button
            className={tab === 'settings' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
            onClick={() => setTab('settings')}
          >
            Settings
          </button>
        </div>

        {tab === 'home' && <StaffHome onGoToClasses={() => setTab('classes')} />}
        {tab === 'classes' && <ClassesTab />}
        {tab === 'students' && <StudentsTab />}
        {tab === 'settings' && <SettingsTab />}
      </div>
    </div>
  )
}

import { AuthProvider, useAuth } from './AuthContext'
import Login from './pages/Login'
import ResetPassword from './pages/ResetPassword'
import StaffDashboard from './pages/StaffDashboard'
import FamilyView from './pages/FamilyView'
import SchoolAdminView from './pages/SchoolAdminView'

function AppContent() {
  const { session, profile, loading, passwordRecovery } = useAuth()

  if (loading) return <p style={{ padding: '2rem' }}>Loading...</p>
  if (passwordRecovery) return <ResetPassword />
  if (!session) return <Login />
  if (!profile) return <p style={{ padding: '2rem' }}>Setting up your account...</p>

  if (profile.role === 'staff') return <StaffDashboard />
  if (profile.role === 'school_admin') return <SchoolAdminView />

  return <FamilyView />
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App

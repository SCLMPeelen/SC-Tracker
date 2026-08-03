import { AuthProvider, useAuth } from './AuthContext'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import StaffDashboard from './pages/StaffDashboard'

function AppContent() {
  const { session, profile, loading } = useAuth()

  if (loading) return <p style={{ padding: '2rem' }}>Loading...</p>
  if (!session) return <Login />
  if (!profile) return <p style={{ padding: '2rem' }}>Setting up your account...</p>

  if (profile.role === 'staff') return <StaffDashboard />

  return <Dashboard />
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App

import { AuthProvider, useAuth } from './AuthContext'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'

function AppContent() {
  const { session, profile, loading } = useAuth()

  if (loading) return <p style={{ padding: '2rem' }}>Loading...</p>
  if (!session) return <Login />
  if (!profile) return <p style={{ padding: '2rem' }}>Setting up your account...</p>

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

import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

function App() {
  const [status, setStatus] = useState('Checking connection...')

  useEffect(() => {
    supabase.auth.getSession().then(({ error }) => {
      if (error) {
        setStatus(`Connection failed: ${error.message}`)
      } else {
        setStatus('Connected to Supabase successfully!')
      }
    })
  }, [])

  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>STEM Coliseum Tracker</h1>
      <p>{status}</p>
    </div>
  )
}

export default App

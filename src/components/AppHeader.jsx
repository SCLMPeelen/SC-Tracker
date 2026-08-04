import logo from '../assets/logo.png'
import { colors } from '../theme'

// Shared teal header bar with the logo, used at the top of every screen.
// `children` (usually a sign-out button) render on the right.
export default function AppHeader({ children }) {
  return (
    <div
      style={{
        background: colors.primary,
        padding: '0.75rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
      }}
    >
      <img src={logo} alt="STEM Coliseum" style={{ height: '36px' }} />
      {children}
    </div>
  )
}

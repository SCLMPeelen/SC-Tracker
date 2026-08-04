import logo from '../assets/logo.png'

// Plain white utility bar: logo on the left, account controls on the right
// (mirrors the top bar pattern in Brightspace/PowerSchool-style dashboards).
export default function TopBar({ children }) {
  return (
    <div
      className="no-print"
      style={{
        background: 'white',
        borderBottom: '1px solid var(--color-border)',
        padding: '0.6rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
      }}
    >
      <img src={logo} alt="STEM Coliseum" style={{ height: '32px' }} />
      {children}
    </div>
  )
}

// Colored band under the top bar, standing in for the photo banner on
// sites like Brightspace — we use a brand-color gradient instead of a
// stock photo since we don't have STEM Coliseum photography to use here.
export default function WelcomeBanner({ title, subtitle }) {
  return (
    <div
      className="no-print"
      style={{
        background: 'linear-gradient(135deg, #012d2b 0%, #03968f 100%)',
        color: 'white',
        padding: '2.5rem 1.5rem',
      }}
    >
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <h1 style={{ color: 'white', margin: 0 }}>{title}</h1>
        {subtitle && (
          <p style={{ margin: '0.4rem 0 0', color: 'rgba(255,255,255,0.85)' }}>{subtitle}</p>
        )}
      </div>
    </div>
  )
}

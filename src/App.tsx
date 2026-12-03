export function App() {
  return (
    <main
      style={{
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        textAlign: 'center',
        padding: '1rem',
        background: 'radial-gradient(circle at 50% 40%, var(--dimming), var(--deepest) 70%)',
      }}
    >
      <div>
        <h1 style={{ color: 'var(--lantern)' }}>Lanterns Against the Dimming</h1>
        <p style={{ color: 'var(--text-dim)' }}>The first lantern is almost ready.</p>
      </div>
    </main>
  );
}

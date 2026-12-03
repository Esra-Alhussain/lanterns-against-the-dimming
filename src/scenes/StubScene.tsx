import type { ReactNode } from 'react';

/** Temporary frame used by scenes until their real content is built in later tasks. */
export function StubScene({ title, children }: { title: string; children?: ReactNode }) {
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
      <div style={{ display: 'grid', gap: '1rem', justifyItems: 'center' }}>
        <h1 style={{ color: 'var(--lantern)' }}>{title}</h1>
        {children}
      </div>
    </main>
  );
}

export function StubButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: 'var(--panel)',
        color: 'var(--text)',
        border: '1px solid var(--line)',
        borderRadius: 8,
        padding: '0.6rem 1rem',
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  );
}

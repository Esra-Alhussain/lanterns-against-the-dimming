/** Lanterns piling up on the floor. Shows at most 20. */
export function LanternPile({ count }: { count: number }) {
  const shown = Math.min(count, 20);
  return (
    <div className="lantern-pile" aria-hidden="true">
      {Array.from({ length: shown }, (_, i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            bottom: `${(i * 23) % 60}%`,
            transform: `rotate(${((i * 53) % 60) - 30}deg)`,
          }}
        />
      ))}
    </div>
  );
}

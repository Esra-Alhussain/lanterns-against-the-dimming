/** A short puff of purple smoke at a place in the scene. Give it a new `key` to play it again. */
export function SmokePuff({ x, y }: { x: number; y: number }) {
  return (
    <div className="smoke-puff" aria-hidden="true" style={{ left: `${x}%`, top: `${y}%` }}>
      <span />
      <span />
      <span />
    </div>
  );
}

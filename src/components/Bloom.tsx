/** A warm bloom of light that spreads from a point when the player succeeds. */
export function Bloom({ x, y }: { x: number; y: number }) {
  return <div className="bloom" aria-hidden="true" style={{ left: `${x}%`, top: `${y}%` }} />;
}

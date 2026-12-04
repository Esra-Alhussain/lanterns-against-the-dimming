import type { CSSProperties } from 'react';

/**
 * Things that make a scene feel alive: fog on the floor, smoke reaching toward the lantern,
 * and dust floating in its light. All of it is CSS, and it stops in calm mode and for reduced motion.
 */

/** Fog layers drifting slowly along the floor. Sits on the stage, between the picture and the objects. */
export function AmbientFog({ amount = 1 }: { amount?: number }) {
  if (amount <= 0) return null;
  return (
    <div className="fog" aria-hidden="true" style={{ opacity: Math.min(1, amount) }}>
      <div className="fog__layer fog__layer--far" />
      <div className="fog__layer fog__layer--mid" />
      <div className="fog__layer fog__layer--near" />
    </div>
  );
}

/** Where each wisp starts: x and y as a share of the screen (0 to 1), and how big it is. */
const WISPS = [
  { x: 0.04, y: 0.86, size: 22, delay: 0 },
  { x: 0.2, y: 0.95, size: 18, delay: 2.5 },
  { x: 0.42, y: 0.97, size: 26, delay: 5 },
  { x: 0.64, y: 0.94, size: 20, delay: 1.2 },
  { x: 0.82, y: 0.88, size: 24, delay: 3.8 },
  { x: 0.96, y: 0.7, size: 18, delay: 6.1 },
  { x: 0.02, y: 0.5, size: 16, delay: 4.4 },
];

/** Purple smoke that leans toward the lantern light. */
export function SmokeWisps({ amount = 1 }: { amount?: number }) {
  if (amount <= 0) return null;
  return (
    <div className="smoke-wisps" aria-hidden="true" style={{ opacity: Math.min(1, amount) }}>
      {WISPS.map((w, i) => (
        <span
          key={i}
          style={
            {
              '--ax': w.x,
              '--ay': w.y,
              left: `${w.x * 100}%`,
              top: `${w.y * 100}%`,
              width: `${w.size}vmin`,
              height: `${w.size}vmin`,
              animationDelay: `${w.delay}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** A fixed set of specks, spread over the screen. Only the part inside the lantern light is visible. */
const DUST = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 53) % 100,
  y: (i * 29 + 11) % 100,
  size: 1.5 + ((i * 7) % 4) * 0.8,
  duration: 9 + ((i * 5) % 9),
  delay: -((i * 3) % 11),
}));

/** Dust floating in the light. The mask hides every speck outside the lantern light. */
export function DustInLight() {
  return (
    <div className="dust-in-light" aria-hidden="true">
      {DUST.map((d, i) => (
        <span
          key={i}
          style={{
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: `${d.size}px`,
            height: `${d.size}px`,
            animationDuration: `${d.duration}s`,
            animationDelay: `${d.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

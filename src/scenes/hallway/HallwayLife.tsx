/** Things that move in the hallway painting. Positions are percents of the picture. */

export interface Candle {
  x: number;
  y: number;
  size: number;
  delay: number;
}

/** The flames of the wall candles in the hallway (painted at these places). */
export const HALLWAY_CANDLES: Candle[] = [
  { x: 38.8, y: 38.7, size: 7, delay: 0 },
  { x: 63.2, y: 38.4, size: 7, delay: 0.6 },
  { x: 53.1, y: 45.2, size: 3.6, delay: 1.1 },
];

/** Warm glow on each candle, flickering. */
export function CandleGlows({ candles = HALLWAY_CANDLES }: { candles?: Candle[] }) {
  return (
    <>
      {candles.map((c, i) => (
        <span
          key={i}
          className="candle-glow"
          aria-hidden="true"
          style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${c.size}%`, animationDelay: `${c.delay}s` }}
        />
      ))}
    </>
  );
}

/** The eyes of the two portraits near the camera. */
const EYES = [
  { x: 25.6, y: 31, delay: 2 },
  { x: 27.1, y: 31, delay: 2 },
  { x: 73.7, y: 31, delay: 7 },
  { x: 74.8, y: 31, delay: 7 },
];

/** The portraits' eyes glint now and then. */
export function EyeGlints() {
  return (
    <>
      {EYES.map((e, i) => (
        <span
          key={i}
          className="eye-glint"
          aria-hidden="true"
          style={{ left: `${e.x}%`, top: `${e.y}%`, animationDelay: `${e.delay}s` }}
        />
      ))}
    </>
  );
}

/** Every so often a soft shadow passes at the far end of the hallway. */
export function FarShadows() {
  return (
    <>
      <span className="far-shadow far-shadow--right" aria-hidden="true" />
      <span className="far-shadow far-shadow--left" aria-hidden="true" />
    </>
  );
}

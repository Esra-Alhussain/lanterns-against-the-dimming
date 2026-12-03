import { ArtImage } from './ArtImage';

interface PropProps {
  /** Art base name, for example "obj-machine". */
  art: string;
  /** Centre of the prop and its size, as a percent of the scene. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Warm pulsing glow, for example a machine that is ready. */
  glow?: boolean;
}

/** A decorative object placed by percent of the scene. It is not clickable. */
export function Prop({ art, x, y, width, height, glow = false }: PropProps) {
  return (
    <div
      className="prop"
      data-glow={glow}
      aria-hidden="true"
      style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%` }}
    >
      <ArtImage name={art} placeholder={<div className="prop__placeholder" />} />
    </div>
  );
}

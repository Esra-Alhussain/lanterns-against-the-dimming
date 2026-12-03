import { useRef, type ReactNode } from 'react';
import { ArtImage } from './ArtImage';
import { useLightReaction } from './useLightReaction';

interface PropProps {
  /** Art base name, for example "obj-machine". Leave out when you pass children instead. */
  art?: string;
  /** Centre of the prop and its size, as a percent of the scene. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Warm pulsing glow, for example a machine that is ready. */
  glow?: boolean;
  /** Pulse softly while the lantern light is on it. */
  reactsToLight?: boolean;
  children?: ReactNode;
}

/** A decorative object placed by percent of the scene. It is not clickable. */
export function Prop({ art, x, y, width, height, glow = false, reactsToLight = false, children }: PropProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLightReaction(ref, reactsToLight);

  return (
    <div
      ref={ref}
      className="prop"
      data-glow={glow}
      data-lit="false"
      aria-hidden="true"
      style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%` }}
    >
      {children ?? (art && <ArtImage name={art} placeholder={<div className="prop__placeholder" />} />)}
    </div>
  );
}

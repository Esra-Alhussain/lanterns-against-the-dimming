import { useEffect, useRef, type ReactNode } from 'react';
import { ArtImage } from './ArtImage';
import { useSceneFrame } from './sceneFrameContext';

interface LightObjectProps {
  /** Accessible name for the object. */
  label: string;
  /** Centre of the object, as a percent of the scene. */
  x: number;
  y: number;
  /** Size of the object, as a percent of the scene. */
  width: number;
  height: number;
  /** Art base name, for example "obj-jar". Omit to render children instead. */
  art?: string;
  onClick?: () => void;
  children?: ReactNode;
}

/**
 * A clickable object placed by percent of the scene. It glows when the lantern light
 * passes over it, and when it has keyboard focus (focus also moves the light to it).
 */
export function LightObject({ label, x, y, width, height, art, onClick, children }: LightObjectProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const frame = useSceneFrame();

  useEffect(() => {
    const el = ref.current;
    if (!el || !frame) return;
    return frame.register(el);
  }, [frame]);

  return (
    <button
      ref={ref}
      type="button"
      className="light-object"
      aria-label={label}
      data-lit="false"
      style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%` }}
      onClick={onClick}
      onFocus={(e) => frame?.lightAtElement(e.currentTarget)}
    >
      {art ? (
        <ArtImage name={art} placeholder={<div className="light-object__placeholder" />} />
      ) : (
        children
      )}
    </button>
  );
}

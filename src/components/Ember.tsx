import { useEffect, useRef } from 'react';
import { useSound } from '../audio/SoundContext';
import { ArtImage } from './ArtImage';

interface EmberProps {
  /** Where Ember hovers, as a percent of the scene (centre of the moth). Changing it makes Ember fly there. */
  x?: number;
  y?: number;
}

/**
 * Ember the moth. One image, animated in code: a gentle hover and a quick wing flutter.
 * Calm mode and reduced motion switch the animation off (see ui.css).
 */
export function Ember({ x = 10, y = 80 }: EmberProps) {
  const { flutter } = useSound();
  const first = useRef(true);

  // Soft wing sounds each time Ember flies somewhere new.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    flutter();
  }, [x, y, flutter]);

  return (
    <div className="ember" aria-hidden="true" style={{ left: `${x}%`, top: `${y}%` }}>
      <div className="ember__hover">
        <div className="ember__flutter">
          <ArtImage name="ember-idle" placeholder={<div className="ember__placeholder" />} />
        </div>
      </div>
    </div>
  );
}

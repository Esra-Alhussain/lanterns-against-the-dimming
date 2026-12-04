import { ArtImage } from './ArtImage';

/**
 * The player's hand holding the lantern.
 * The scene moves it (CSS) so the flame sits on the light point, with a lag and a swing.
 * The glow is the lantern light spilling out of the glass, flickering like a candle.
 */
export function Hand() {
  return (
    <div className="hand" aria-hidden="true">
      <div className="hand__sway">
        <ArtImage
          name="hand-lantern"
          fit="contain"
          style={{ objectPosition: 'right bottom' }}
          placeholder={<div className="hand__placeholder" />}
        />
        <span className="hand__glow" />
      </div>
    </div>
  );
}

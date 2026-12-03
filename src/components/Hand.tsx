import { ArtImage } from './ArtImage';

/**
 * The player's hand holding the lantern, bottom-right.
 * The outer box follows the pointer a little (the scene sets --hand-dx, --hand-dy, --hand-tilt).
 * The inner box sways gently.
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
      </div>
    </div>
  );
}

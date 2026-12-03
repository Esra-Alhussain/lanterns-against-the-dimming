import { ArtImage } from './ArtImage';

/** The player's hand holding the lantern, bottom-right, gently swaying. */
export function Hand() {
  return (
    <div className="hand" aria-hidden="true">
      <ArtImage
        name="hand-lantern"
        fit="contain"
        style={{ objectPosition: 'right bottom' }}
        placeholder={<div className="hand__placeholder" />}
      />
    </div>
  );
}

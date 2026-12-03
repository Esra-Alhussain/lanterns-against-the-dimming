import type { ReactNode } from 'react';

/** Navigation button for the top-left corner, with safe padding from the screen edges. */
export function CornerButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="corner-button" onClick={onClick}>
      {children}
    </button>
  );
}

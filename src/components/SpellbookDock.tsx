import { useId, useState } from 'react';
import type { CodeLine } from '../spellbook/generate';
import { Spellbook, type SpellbookCaption } from './Spellbook';
import './SpellbookDock.css';

interface SpellbookDockProps {
  lines: CodeLine[];
  captions?: SpellbookCaption[];
}

/**
 * Places the Spellbook in a scene. On desktop it sits on the right side.
 * On a phone it is a parchment bottom sheet that slides up when the player taps the Spellbook button.
 */
export function SpellbookDock({ lines, captions }: SpellbookDockProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <>
      <button
        type="button"
        className="spellbook-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? 'Close the Spellbook' : 'Open the Spellbook'}
      </button>
      <div id={panelId} className="spellbook-dock" data-open={open}>
        <Spellbook lines={lines} captions={captions} />
      </div>
    </>
  );
}

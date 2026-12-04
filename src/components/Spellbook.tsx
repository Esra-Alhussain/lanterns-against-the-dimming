import { useEffect, useRef, type CSSProperties } from 'react';
import { useSound } from '../audio/SoundContext';
import type { CodeLine } from '../spellbook/generate';
import { ArtImage } from './ArtImage';
import './Spellbook.css';

export interface SpellbookCaption {
  /** What the note says, for example "you built this with jars". */
  note: string;
  /** The line of code the note belongs to. */
  code?: string;
}

interface SpellbookProps {
  lines: CodeLine[];
  /** Notes shown on the right-hand page, for example the captions in the ending. */
  captions?: SpellbookCaption[];
  /**
   * Shrinks the code so the longest line fits on the page (used for real app code, whose lines
   * are longer than the short lines of the missions). Without it the code is at least 20px.
   */
  fit?: boolean;
}

const STATUS_LABEL: Record<CodeLine['status'], string> = {
  normal: '',
  ok: ' (correct)',
  error: ' (needs fixing)',
};

/**
 * The painted open book with code written on top. It only draws the lines it is given.
 * The lines come from the pure functions in `src/spellbook/generate.ts`.
 */
export function Spellbook({ lines, captions, fit = false }: SpellbookProps) {
  const { pageFlip } = useSound();
  const shown = lines.map((line) => `${line.status}:${line.text}`).join('\n');
  const previous = useRef(shown);

  // A page turns each time the code changes.
  useEffect(() => {
    if (previous.current !== shown) {
      previous.current = shown;
      pageFlip();
    }
  }, [shown, pageFlip]);
  const longest = Math.max(1, ...lines.map((line) => line.text.length));
  // The scene gives the page sizes to the CSS, so the code is scaled to fit the page, not the other way round.
  const style = fit ? ({ '--chars': longest, '--lines': Math.max(1, lines.length) } as CSSProperties) : undefined;

  return (
    <section className={`spellbook${fit ? ' spellbook--fit' : ''}`} style={style} aria-label="Spellbook">
      <div className="spellbook__art" aria-hidden="true">
        <ArtImage
          name="ui-spellbook"
          fit="contain"
          placeholder={<div className="spellbook__art-placeholder" />}
        />
      </div>
      <pre className="spellbook__code">
        <code>
          {lines.map((line, i) => (
            <span key={i} className="spellbook__line" data-status={line.status}>
              {line.text || ' '}
              {STATUS_LABEL[line.status] && <span className="sr-only">{STATUS_LABEL[line.status]}</span>}
              {line.status === 'error' && <span className="spellbook__wisp" aria-hidden="true" />}
            </span>
          ))}
        </code>
      </pre>
      {captions && captions.length > 0 && (
        <ul className="spellbook__captions">
          {captions.map((caption) => (
            <li key={caption.note}>
              {caption.code && <code>{caption.code}</code>}
              <span>{caption.note}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

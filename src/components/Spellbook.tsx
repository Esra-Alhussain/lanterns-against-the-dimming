import type { CodeLine } from '../spellbook/generate';
import { ArtImage } from './ArtImage';
import './Spellbook.css';

interface SpellbookProps {
  lines: CodeLine[];
  /** Short notes shown on the right-hand page, for example the captions in the ending. */
  captions?: string[];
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
export function Spellbook({ lines, captions }: SpellbookProps) {
  return (
    <section className="spellbook" aria-label="Spellbook">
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
            <li key={caption}>{caption}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

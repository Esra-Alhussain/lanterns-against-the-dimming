import { useArtUrl } from './useArtUrl';

/**
 * A small parchment ribbon with one hint. Ember shows hints here.
 * It uses the painted ribbon (ui-hint-ribbon) when it exists, and a CSS ribbon otherwise.
 */
export function HintRibbon({ text }: { text: string | null }) {
  const art = useArtUrl('ui-hint-ribbon');
  return (
    <div
      className="hint-ribbon"
      role="status"
      aria-live="polite"
      data-empty={!text}
      data-art={art !== null}
      style={art ? { backgroundImage: `url(${art})` } : undefined}
    >
      <span key={text ?? ''} className="hint-ribbon__text">
        {text}
      </span>
    </div>
  );
}

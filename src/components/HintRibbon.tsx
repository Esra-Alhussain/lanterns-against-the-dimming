/** A small parchment ribbon with one hint. Ember shows hints here. */
export function HintRibbon({ text }: { text: string | null }) {
  return (
    <div className="hint-ribbon" role="status" aria-live="polite" data-empty={!text}>
      {text}
    </div>
  );
}

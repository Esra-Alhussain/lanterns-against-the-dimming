import { useEffect, useRef } from 'react';

interface RevealCardProps {
  label: string;
  title: string;
  line: string;
  button: string;
  onContinue: () => void;
}

/** The name-reveal card. It is the only place where a programming word first appears. */
export function RevealCard({ label, title, line, button, onContinue }: RevealCardProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    buttonRef.current?.focus();
  }, []);

  return (
    <div className="reveal-backdrop">
      <div
        className="reveal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reveal-title"
        // The card has one button, so Tab keeps the focus on it (nothing behind the card can be reached).
        onKeyDown={(e) => {
          if (e.key === 'Tab') {
            e.preventDefault();
            buttonRef.current?.focus();
          }
        }}
      >
        <p className="reveal-card__label">{label}</p>
        <h2 id="reveal-title" className="reveal-card__title">
          {title}
        </h2>
        <p className="reveal-card__line">{line}</p>
        <button ref={buttonRef} type="button" className="reveal-card__button" onClick={onContinue}>
          {button}
        </button>
      </div>
    </div>
  );
}

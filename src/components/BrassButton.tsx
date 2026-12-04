interface BrassButtonProps {
  /** Spoken name, for example "Less oil". */
  label: string;
  /** The symbol drawn on the button. */
  symbol: string;
  /** Centre of the button, as a percent of the scene. */
  x: number;
  y: number;
  disabled?: boolean;
  onClick: () => void;
}

/** A round brass button. It sits above the darkness so it is always easy to find. */
export function BrassButton({ label, symbol, x, y, disabled = false, onClick }: BrassButtonProps) {
  return (
    <button
      type="button"
      className="brass-button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      style={{ left: `${x}%`, top: `var(--brass-button-y, ${y}%)` }}
    >
      <span aria-hidden="true">{symbol}</span>
    </button>
  );
}

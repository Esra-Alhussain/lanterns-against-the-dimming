/** Shows how much of the Dimming is left, as a bar. */
export function DarknessMeter({ percent }: { percent: number }) {
  return (
    <div
      className="darkness-meter"
      role="meter"
      aria-label="Darkness"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <span className="darkness-meter__label">Darkness {percent}%</span>
      <span className="darkness-meter__track">
        <span className="darkness-meter__fill" style={{ width: `${percent}%` }} />
      </span>
    </div>
  );
}

import { useState } from 'react';
import { START_STATE, addOil, isOilLow, light10 } from '../scenes/lanternMakerLogic';
import './PhoneMockup.css';

/** A phone showing the Lantern Maker app. The buttons really work, with the same rules as the Kotlin code. */
export function PhoneMockup() {
  const [state, setState] = useState(START_STATE);
  // The two buttons pulse softly until the player has tried one.
  const [tried, setTried] = useState(false);

  return (
    <div className="phone" role="group" aria-label="Lantern Maker app on a phone">
      <div className="phone__speaker" aria-hidden="true" />
      <div className="phone__screen">
        <p className="phone__title">Lantern Maker</p>
        <p className="phone__number" aria-live="polite">
          {state.lit}
        </p>
        <p className="phone__label">lanterns lit</p>
        <p className="phone__oil">Oil: {state.oil}</p>
        <div className="phone__buttons">
          <button
            type="button"
            className="phone__button"
            data-nudge={!tried}
            disabled={state.oil <= 0}
            onClick={() => {
              setTried(true);
              setState(light10);
            }}
          >
            Light 10
          </button>
          <button
            type="button"
            className="phone__button phone__button--soft"
            data-nudge={!tried}
            onClick={() => {
              setTried(true);
              setState(addOil);
            }}
          >
            Add oil
          </button>
        </div>
        {isOilLow(state) && (
          <p className="phone__chip" role="status">
            Oil running low!
          </p>
        )}
      </div>
    </div>
  );
}

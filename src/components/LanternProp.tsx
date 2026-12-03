import { ArtImage } from './ArtImage';
import { Prop } from './Prop';

interface LanternPropProps {
  /** Bright lantern (enough oil) or weak lantern. */
  bright: boolean;
  /** Purple smoke leaking out of a weak lantern. */
  leaking: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The lantern: weak and bright art cross-fade, the flame flickers, and smoke leaks when it is weak. */
export function LanternProp({ bright, leaking, x, y, width, height }: LanternPropProps) {
  return (
    <Prop x={x} y={y} width={width} height={height} reactsToLight>
      <div className="lantern-prop" data-bright={bright}>
        <div className="lantern-prop__layer lantern-prop__layer--weak">
          <ArtImage name="obj-lantern-weak" placeholder={<div className="lantern-prop__shape" />} />
        </div>
        <div className="lantern-prop__layer lantern-prop__layer--bright">
          <ArtImage name="obj-lantern-bright" placeholder={<div className="lantern-prop__shape lantern-prop__shape--bright" />} />
        </div>
        <span className="lantern-prop__flame" />
        {leaking && (
          <span className="lantern-prop__leak">
            <span />
            <span />
            <span />
          </span>
        )}
      </div>
    </Prop>
  );
}

import { ArtImage } from './ArtImage';
import { useArtUrl } from './useArtUrl';
import { Prop } from './Prop';

const OIL_MAX = 5;
const OIL_TARGET = 3;

interface OilJarProps {
  oil: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The jar. The oil level (0 to 5) is drawn in code, so the art only needs to show an empty jar. */
export function OilJar({ oil, x, y, width, height }: OilJarProps) {
  const spill = Math.max(0, oil - OIL_TARGET);
  // With the real jar picture the oil sits inside its glass. Without it, a CSS jar is drawn.
  const hasArt = useArtUrl('obj-jar') !== null;
  return (
    <Prop x={x} y={y} width={width} height={height} reactsToLight>
      <div className="oil-jar" data-spilling={spill > 0} data-art={hasArt}>
        <ArtImage name="obj-jar" placeholder={<div className="oil-jar__glass" />} />
        <div className="oil-jar__inside">
          <div className="oil-jar__oil" style={{ height: `${(oil / OIL_MAX) * 100}%` }} />
          <div className="oil-jar__mark" style={{ bottom: `${(OIL_TARGET / OIL_MAX) * 100}%` }} />
        </div>
        {spill > 0 && (
          <>
            <span className="oil-jar__drip oil-jar__drip--left" />
            <span className="oil-jar__drip oil-jar__drip--right" />
            <span className="oil-jar__puddle" style={{ width: `${60 + spill * 45}%` }} />
          </>
        )}
      </div>
    </Prop>
  );
}

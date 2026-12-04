import { useRef } from 'react';
import { useArtUrl } from '../../components/useArtUrl';
import { useLightReaction } from '../../components/useLightReaction';
import { useSceneFrame } from '../../components/sceneFrameContext';
import { boundsOf, clipPathFor, type Door } from '../hallwayDoors';

interface DoorHotspotProps {
  door: Door;
  /** A locked door shows the same message when it is clicked, and its chains rattle in the light. */
  unlocked: boolean;
  onOpen: (door: Door) => void;
  /** Called with the door when the pointer or keyboard is on it, and with null when it leaves. */
  onActive: (door: Door | null) => void;
}

/**
 * The clickable shape of a painted door. The shape is the four corners of the door (perspective),
 * not a rectangle. It lies under the darkness, so it glows only where the lantern light touches it.
 * A locked door also holds a copy of the painting that shakes while the light is on it:
 * the chains rattle.
 */
export function DoorHotspot({ door, unlocked, onOpen, onActive }: DoorHotspotProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const frame = useSceneFrame();
  const art = useArtUrl('room-hallway');
  useLightReaction(ref);

  const box = boundsOf(door.corners);
  const copyStyle =
    art && !unlocked
      ? {
          backgroundImage: `url(${art})`,
          backgroundSize: `${10000 / box.width}% ${10000 / box.height}%`,
          backgroundPosition: `${(box.left / (100 - box.width)) * 100}% ${(box.top / (100 - box.height)) * 100}%`,
        }
      : undefined;

  return (
    <button
      ref={ref}
      type="button"
      className="door-hotspot"
      data-lit="false"
      data-locked={!unlocked}
      aria-label={`Door ${door.number}: ${door.name}${unlocked ? '' : '. This door waits for more light.'}`}
      style={{
        left: `${box.left}%`,
        top: `${box.top}%`,
        width: `${box.width}%`,
        height: `${box.height}%`,
        clipPath: clipPathFor(door.corners, box),
      }}
      onClick={() => onOpen(door)}
      onFocus={(e) => {
        frame?.lightAtElement(e.currentTarget);
        onActive(door);
      }}
      onBlur={() => onActive(null)}
      onPointerEnter={() => onActive(door)}
      onPointerLeave={() => onActive(null)}
    >
      {copyStyle && <span className="door-copy" style={copyStyle} />}
      <span className="door-fill" />
    </button>
  );
}

import { boundsOf, clipPathFor, type Door } from '../hallwayDoors';

/** Amber glow on a door that can be opened. It follows the four corners of the painted door. */
export function DoorAura({ door }: { door: Door }) {
  const box = boundsOf(door.corners);
  return (
    <div
      className="door-aura"
      aria-hidden="true"
      style={{ left: `${box.left}%`, top: `${box.top}%`, width: `${box.width}%`, height: `${box.height}%` }}
    >
      <div className="door-aura__shape" style={{ clipPath: clipPathFor(door.corners, box) }} />
    </div>
  );
}

/** The brass number badge of a door. */
export function DoorBadge({ door }: { door: Door }) {
  return (
    <span className="door-badge" aria-hidden="true" style={{ left: `${door.badge[0]}%`, top: `${door.badge[1]}%` }}>
      {door.number}
    </span>
  );
}

/** The name of a door, shown above it while the pointer or keyboard is on it. */
export function DoorLabel({ door }: { door: Door }) {
  const box = boundsOf(door.corners);
  return (
    <span
      className="door-label"
      aria-hidden="true"
      style={{ left: `${box.left + box.width / 2}%`, top: `${box.top}%` }}
    >
      {door.name}
    </span>
  );
}

/** Fog seeping out from under a locked door. */
export function DoorSeep({ door }: { door: Door }) {
  const [, , br, bl] = door.corners;
  const x = (br[0] + bl[0]) / 2;
  const y = Math.max(br[1], bl[1]);
  const width = Math.max(4, Math.abs(br[0] - bl[0]) * 1.1);
  return (
    <span className="seep" aria-hidden="true" style={{ left: `${x}%`, top: `${y}%`, width: `${width}%` }}>
      <span />
      <span />
      <span />
    </span>
  );
}

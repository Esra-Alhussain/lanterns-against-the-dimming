import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { doorsToText, movePoint, type Door, type Point } from '../hallwayDoors';

const CORNER_NAMES = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];

interface DoorEditorProps {
  doors: Door[];
  onChange: (doors: Door[]) => void;
}

/**
 * Hidden tool (open the game with ?edit=doors). It draws every door shape on the painting,
 * with a round handle on each corner and on the number badge. Drag a handle to move it.
 */
export function DoorEditor({ doors, onChange }: DoorEditorProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const dragging = useRef<{ number: number; which: number } | null>(null);

  const toPercent = (clientX: number, clientY: number): Point => {
    const rect = boxRef.current!.getBoundingClientRect();
    return [((clientX - rect.left) / rect.width) * 100, ((clientY - rect.top) / rect.height) * 100];
  };

  const down = (e: PointerEvent<HTMLButtonElement>, number: number, which: number) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = { number, which };
  };

  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const drag = dragging.current;
    if (!drag) return;
    onChange(movePoint(doors, drag.number, drag.which, toPercent(e.clientX, e.clientY)));
  };

  const up = (e: PointerEvent<HTMLButtonElement>) => {
    dragging.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  // Arrow keys nudge the handle that has focus (Shift = bigger steps).
  const key = (e: KeyboardEvent<HTMLButtonElement>, number: number, which: number, at: Point) => {
    const step = e.shiftKey ? 1 : 0.1;
    const delta: Record<string, Point> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const d = delta[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    onChange(movePoint(doors, number, which, [at[0] + d[0], at[1] + d[1]]));
  };

  return (
    <div ref={boxRef} className="door-editor">
      <svg className="door-editor__shapes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {doors.map((door) => (
          <polygon
            key={door.number}
            points={door.corners.map(([x, y]) => `${x},${y}`).join(' ')}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {doors.map((door) => (
        <div key={door.number}>
          {door.corners.map((corner, i) => (
            <button
              key={i}
              type="button"
              className={`editor-handle editor-handle--c${i}`}
              title={`Door ${door.number}: ${CORNER_NAMES[i]}`}
              style={{ left: `${corner[0]}%`, top: `${corner[1]}%` }}
              aria-label={`Door ${door.number}, ${CORNER_NAMES[i]} corner`}
              onPointerDown={(e) => down(e, door.number, i)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onKeyDown={(e) => key(e, door.number, i, corner)}
            >
            </button>
          ))}
          <button
            type="button"
            className="editor-handle editor-handle--badge"
            style={{ left: `${door.badge[0]}%`, top: `${door.badge[1]}%` }}
            aria-label={`Door ${door.number}, number badge`}
            onPointerDown={(e) => down(e, door.number, -1)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onKeyDown={(e) => key(e, door.number, -1, door.badge)}
          >
            {door.number}
          </button>
        </div>
      ))}
    </div>
  );
}

interface EditorPanelProps {
  doors: Door[];
  onReset: () => void;
}

const PANEL_START = { x: 12, y: 64 };

/**
 * A small panel with the "Copy positions" button. Drag its title bar to move it out of the way,
 * or press Hide to shrink it to one button.
 */
export function EditorPanel({ doors, onReset }: EditorPanelProps) {
  const [copied, setCopied] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [pos, setPos] = useState(PANEL_START);
  const grab = useRef<{ dx: number; dy: number } | null>(null);
  const text = doorsToText(doors);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Older browsers: select the text so Ctrl+C works.
      document.querySelector<HTMLTextAreaElement>('.editor-panel textarea')?.select();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
  };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (!grab.current) return;
    const x = Math.min(window.innerWidth - 60, Math.max(0, e.clientX - grab.current.dx));
    const y = Math.min(window.innerHeight - 40, Math.max(0, e.clientY - grab.current.dy));
    setPos({ x, y });
  };
  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    grab.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return (
    <aside className="editor-panel" data-hidden={hidden} style={{ left: pos.x, top: pos.y }}>
      <div
        className="editor-panel__bar"
        onPointerDown={startDrag}
        onPointerMove={drag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <span>Door editor (drag me)</span>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setHidden((h) => !h)}
          aria-expanded={!hidden}
        >
          {hidden ? 'Show' : 'Hide'}
        </button>
      </div>
      {!hidden && (
        <div className="editor-panel__body">
          <div className="editor-panel__buttons">
            <button type="button" onClick={copy}>
              {copied ? 'Copied!' : 'Copy positions'}
            </button>
            <button type="button" onClick={onReset}>
              Reset
            </button>
          </div>
          <details>
            <summary>How to use</summary>
            <p>
              Drag each small dot onto a corner of its painted door. Colours: red = top-left, orange = top-right,
              green = bottom-right, blue = bottom-left. Drag the gold number to where the badge should sit. Arrow
              keys nudge the dot that has focus (Shift = bigger steps). Then press Copy positions and paste the text
              to me.
            </p>
          </details>
          <textarea readOnly value={text} rows={4} aria-label="Door positions" onFocus={(e) => e.currentTarget.select()} />
        </div>
      )}
    </aside>
  );
}
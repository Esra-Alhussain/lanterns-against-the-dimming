import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { doorsToText, movePoint, type Door, type Point } from '../hallwayDoors';

const CORNER_NAMES = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];
const SHORT_NAMES = ['TL', 'TR', 'BR', 'BL'];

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
              className="editor-handle"
              style={{ left: `${corner[0]}%`, top: `${corner[1]}%` }}
              aria-label={`Door ${door.number}, ${CORNER_NAMES[i]} corner`}
              onPointerDown={(e) => down(e, door.number, i)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onKeyDown={(e) => key(e, door.number, i, corner)}
            >
              <span>{SHORT_NAMES[i]}</span>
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

/** Instructions, the "Copy positions" button and the text that gets copied. */
export function EditorPanel({ doors, onReset }: EditorPanelProps) {
  const [copied, setCopied] = useState(false);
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

  return (
    <aside className="editor-panel">
      <h2>Door editor</h2>
      <p>
        Drag the round handles onto the four corners of each painted door: top-left (TL), top-right (TR), bottom-right
        (BR), bottom-left (BL). Drag the gold number to where its badge should sit. Arrow keys nudge the handle that
        has focus (Shift = bigger steps).
      </p>
      <div className="editor-panel__buttons">
        <button type="button" onClick={copy}>
          {copied ? 'Copied!' : 'Copy positions'}
        </button>
        <button type="button" onClick={onReset}>
          Reset
        </button>
      </div>
      <textarea readOnly value={text} rows={6} aria-label="Door positions" onFocus={(e) => e.currentTarget.select()} />
      <p className="editor-panel__note">Your changes are kept in this browser. Paste the copied text to me when you are done.</p>
    </aside>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSound } from '../audio/SoundContext';
import { DarknessMeter } from '../components/DarknessMeter';
import { Ember } from '../components/Ember';
import { HintRibbon } from '../components/HintRibbon';
import { useQueuedHint } from '../components/useQueuedHint';
import { SceneFrame } from '../components/SceneFrame';
import { darknessOf, isDoorUnlocked, missionsDone } from '../state/gameState';
import { useGame } from '../state/GameContext';
import { DoorHotspot } from './hallway/DoorHotspot';
import { DoorAura, DoorBadge, DoorLabel, DoorSeep } from './hallway/DoorOverlay';
import { DoorEditor, EditorPanel } from './hallway/DoorEditor';
import { CandleGlows, EyeGlints, FarShadows } from './hallway/HallwayLife';
import { clearEditedDoors, loadEditedDoors, saveEditedDoors } from './hallway/doorEditorStorage';
import { DOORS, DOOR_COUNT, LOCKED_MESSAGE, type Door } from './hallwayDoors';
import './hallway.css';

const WALK_IN_MS = 900;
const QUICK_MS = 250;

/** The hidden door editor opens with ?edit=doors */
const EDITING = new URLSearchParams(window.location.search).get('edit') === 'doors';

export function Hallway() {
  const { state, dispatch } = useGame();
  const [message, setMessage] = useState<string | null>(null);
  /** The locked door Ember flies to while its message is shown. */
  const [askedDoor, setAskedDoor] = useState<Door | null>(null);
  const [entering, setEntering] = useState<Door | null>(null);
  const [active, setActive] = useState<Door | null>(null);
  const [doors, setDoors] = useState<Door[]>(() => (EDITING ? loadEditedDoors() : DOORS));
  const timers = useRef<number[]>([]);
  const { setNearLockedDoor, setChainsShaking } = useSound();
  const litLocked = useRef(new Set<number>());

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((id) => window.clearTimeout(id));
  }, []);

  // A message stays for a few seconds, then fades.
  useEffect(() => {
    if (!message) return;
    const id = window.setTimeout(() => setMessage(null), 3500);
    return () => window.clearTimeout(id);
  }, [message]);

  // Near a locked door the sound gets a faint heartbeat, and the chains clink as they shake.
  const onLightChange = useCallback(
    (door: Door, lit: boolean) => {
      if (lit) litLocked.current.add(door.number);
      else litLocked.current.delete(door.number);
      const near = litLocked.current.size > 0;
      setNearLockedDoor(near);
      setChainsShaking(near);
    },
    [setNearLockedDoor, setChainsShaking],
  );

  useEffect(() => {
    const lit = litLocked.current;
    return () => {
      lit.clear();
      setNearLockedDoor(false);
      setChainsShaking(false);
    };
  }, [setNearLockedDoor, setChainsShaking]);

  const changeDoors = (next: Door[]) => {
    setDoors(next);
    saveEditedDoors(next);
  };

  const open = (door: Door) => {
    if (entering || EDITING) return;
    const scene = door.scene;
    if (!scene || !isDoorUnlocked(state, door.number)) {
      setMessage(LOCKED_MESSAGE);
      setAskedDoor(door);
      return;
    }
    // Walk in: zoom toward the door and fade out. Calm mode and reduced motion skip the zoom.
    const quick = state.calmMode || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setEntering(door);
    timers.current.push(window.setTimeout(() => dispatch({ type: 'goto', scene }), quick ? QUICK_MS : WALK_IN_MS));
  };

  // Ember waits at the bottom, and flies up to a locked door when it shows its message.
  const emberAt =
    message && askedDoor
      ? {
          x: askedDoor.corners.reduce((sum, c) => sum + c[0], 0) / 4,
          y: Math.min(...askedDoor.corners.map((c) => c[1])) - 4,
        }
      : { x: 50, y: 82 };
  const shownMessage = useQueuedHint(message);

  const unlockedDoors = doors.filter((d) => d.scene && isDoorUnlocked(state, d.number));
  const lockedDoors = doors.filter((d) => !(d.scene && isDoorUnlocked(state, d.number)));
  const zoomCentre = entering ? doors.find((d) => d.number === entering.number) ?? entering : null;

  return (
    <div
      className="hallway"
      data-entering={entering !== null}
      data-quick={state.calmMode}
      data-editing={EDITING}
      style={{
        transformOrigin: zoomCentre
          ? `${zoomCentre.corners.reduce((s, c) => s + c[0], 0) / 4}% ${zoomCentre.corners.reduce((s, c) => s + c[1], 0) / 4}%`
          : '50% 50%',
      }}
    >
      <SceneFrame
        background="room-hallway"
        dark={!EDITING}
        ambient={!EDITING}
        hand={!EDITING}
        stageOverlay={
          <>
            {!EDITING && (
              <>
                <Ember x={emberAt.x} y={emberAt.y} />
                <CandleGlows />
                <EyeGlints />
                <FarShadows />
                {unlockedDoors.map((door) => (
                  <DoorAura key={door.number} door={door} />
                ))}
                {doors.map((door) => (
                  <DoorBadge key={door.number} door={door} />
                ))}
              </>
            )}
            {active && !EDITING && <DoorLabel door={active} />}
            {EDITING && <DoorEditor doors={doors} onChange={changeDoors} />}
          </>
        }
        corner={
          <>
            {!EDITING && <DarknessMeter percent={darknessOf(state)} />}
            {!EDITING && (
              <p className="missions-done">
                Missions done {missionsDone(state)} / {DOOR_COUNT}
              </p>
            )}
            {EDITING ? (
              <EditorPanel
                doors={doors}
                onReset={() => {
                  clearEditedDoors();
                  setDoors(DOORS);
                }}
              />
            ) : (
              <>
                <div className="bottom-stack">
                  <HintRibbon text={shownMessage} />
                </div>
              </>
            )}
          </>
        }
      >
        {!EDITING &&
          lockedDoors.map((door) => (
          <DoorSeep key={`seep-${door.number}`} door={door} />
        ))}
        {doors.map((door) => (
          <DoorHotspot
            key={door.number}
            door={door}
            unlocked={Boolean(door.scene) && isDoorUnlocked(state, door.number)}
            onOpen={open}
            onActive={setActive}
            onLightChange={EDITING ? undefined : onLightChange}
          />
        ))}
      </SceneFrame>
      <div className="walk-fade" aria-hidden="true" />
    </div>
  );
}

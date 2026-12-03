import { useEffect, useRef, useState } from 'react';
import { DarknessMeter } from '../components/DarknessMeter';
import { Ember } from '../components/Ember';
import { HintRibbon } from '../components/HintRibbon';
import { LightObject } from '../components/LightObject';
import { SceneFrame } from '../components/SceneFrame';
import { darknessOf, isDoorUnlocked, missionsDone } from '../state/gameState';
import { useGame } from '../state/GameContext';
import { DOORS, DOOR_COUNT, LOCKED_MESSAGE, type Door } from './hallwayDoors';
import './hallway.css';

const WALK_IN_MS = 900;
const QUICK_MS = 250;

export function Hallway() {
  const { state, dispatch } = useGame();
  const [message, setMessage] = useState<string | null>(null);
  const [entering, setEntering] = useState<Door | null>(null);
  const timers = useRef<number[]>([]);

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

  const open = (door: Door) => {
    if (entering) return;
    const scene = door.scene;
    if (!scene || !isDoorUnlocked(state, door.number)) {
      setMessage(LOCKED_MESSAGE);
      return;
    }
    // Walk in: zoom toward the door and fade out. Calm mode and reduced motion skip the zoom.
    const quick = state.calmMode || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setEntering(door);
    timers.current.push(window.setTimeout(() => dispatch({ type: 'goto', scene }), quick ? QUICK_MS : WALK_IN_MS));
  };

  return (
    <div
      className="hallway"
      data-entering={entering !== null}
      data-quick={state.calmMode}
      style={{ transformOrigin: entering ? `${entering.x}% ${entering.y}%` : '50% 50%' }}
    >
      <SceneFrame
        background="room-hallway"
        corner={
          <>
            <DarknessMeter percent={darknessOf(state)} />
            <p className="missions-done">
              Missions done {missionsDone(state)} / {DOOR_COUNT}
            </p>
            {DOORS.filter((d) => d.scene && isDoorUnlocked(state, d.number)).map((door) => (
              <div
                key={door.number}
                className="door-aura"
                aria-hidden="true"
                style={{ left: `${door.x}%`, top: `${door.y}%`, width: `${door.width}%`, height: `${door.height}%` }}
              />
            ))}
            <Ember x={50} y={80} />
            <div className="bottom-stack">
              <HintRibbon text={message} />
            </div>
          </>
        }
      >
        {DOORS.map((door) => {
          const unlocked = Boolean(door.scene) && isDoorUnlocked(state, door.number);
          return (
            <LightObject
              key={door.number}
              label={`Door ${door.number}: ${door.name}${unlocked ? '' : '. This door waits for more light.'}`}
              x={door.x}
              y={door.y}
              width={door.width}
              height={door.height}
              onClick={() => open(door)}
            >
              <span className="door-plaque" aria-hidden="true">
                {door.number}
              </span>
              <span className="door-name" aria-hidden="true">
                {door.name}
              </span>
            </LightObject>
          );
        })}
      </SceneFrame>
      <div className="walk-fade" aria-hidden="true" />
    </div>
  );
}

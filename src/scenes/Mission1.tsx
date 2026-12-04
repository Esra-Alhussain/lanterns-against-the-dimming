import { useEffect, useState } from 'react';
import { useSound } from '../audio/SoundContext';
import { Bloom } from '../components/Bloom';
import { BrassButton } from '../components/BrassButton';
import { CornerButton } from '../components/CornerButton';
import { DarknessMeter } from '../components/DarknessMeter';
import { Ember } from '../components/Ember';
import { HintRibbon } from '../components/HintRibbon';
import { useQueuedHint } from '../components/useQueuedHint';
import { LanternProp } from '../components/LanternProp';
import { OilJar } from '../components/OilJar';
import { RevealCard } from '../components/RevealCard';
import { SceneFrame } from '../components/SceneFrame';
import { SmokePuff } from '../components/SmokePuff';
import { SpellbookDock } from '../components/SpellbookDock';
import { CandleGlows, type Candle } from './hallway/HallwayLife';
import {
  MISSION1_TEXT,
  REVEAL_DELAY_MS,
  mission1Hint,
  oilPhase,
} from '../missions/mission1Logic';
import { mission1Code } from '../spellbook/generate';
import { OIL_MAX, OIL_MIN, OIL_TARGET, darknessOf } from '../state/gameState';
import { useGame } from '../state/GameContext';

// The candles on the shelves light up with the room.
const SHELF_CANDLES: Candle[] = [
  { x: 14.2, y: 14.5, size: 5, delay: 0 },
  { x: 14.1, y: 37.3, size: 5, delay: 0.4 },
  { x: 17.1, y: 40.3, size: 4.5, delay: 0.9 },
];

// Where things stand on the bench, as a percent of the scene.
// Sizes keep the shape of each picture: jar 842x1200, lantern 1099x1200 (on the 1920x1072 painting).
const JAR = { x: 22, y: 63, width: 14, height: 36.4 };
const LANTERN = { x: 44, y: 62, width: 15, height: 29.4 };
const LESS = { x: 11, y: 71 };
const MORE = { x: 33, y: 71 };

export function Mission1() {
  const { state, dispatch } = useGame();
  const { oil, revealed } = state.m1;
  const phase = oilPhase(oil);
  const [puffs, setPuffs] = useState(0);
  const hint = useQueuedHint(mission1Hint(oil));
  const { chime } = useSound();

  // A warm chime when the room lights up.
  useEffect(() => {
    if (phase === 'exact') chime();
  }, [phase, chime]);

  // With exactly 3 oil the room lights up. The reveal card follows a moment later,
  // unless the player changes the oil first.
  useEffect(() => {
    if (phase !== 'exact' || revealed) return;
    const timer = window.setTimeout(() => dispatch({ type: 'revealM1' }), REVEAL_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [phase, revealed, dispatch]);

  const change = (step: number) => {
    const next = Math.min(OIL_MAX, Math.max(OIL_MIN, oil + step));
    if (next === oil) return;
    // A step into a wrong amount sends up a puff of smoke at the jar. The meter does not change.
    if (next !== OIL_TARGET) setPuffs((n) => n + 1);
    dispatch({ type: 'setOil', oil: next });
  };

  const finish = () => {
    dispatch({ type: 'completeMission', mission: 'm1' });
    dispatch({ type: 'goto', scene: 'hallway' });
  };

  // Ember hovers by the part of the bench that needs attention.
  const emberAt = phase === 'high' ? { x: JAR.x + 3, y: JAR.y - 26 } : { x: LANTERN.x + 4, y: LANTERN.y - 26 };

  return (
    <SceneFrame
      background="room-bench-dark"
      litBackground="room-bench-lit"
      lit={phase === 'exact'}
      stageOverlay={
        <>
        <BrassButton
          label="Less oil"
          symbol="−"
          {...LESS}
          disabled={revealed || oil <= OIL_MIN}
          onClick={() => change(-1)}
        />
        <BrassButton
          label="More oil"
          symbol="+"
          {...MORE}
          disabled={revealed || oil >= OIL_MAX}
          onClick={() => change(1)}
        />
        {puffs > 0 && <SmokePuff key={puffs} x={JAR.x} y={JAR.y - 14} />}
        <Ember x={emberAt.x} y={emberAt.y} />
        {phase === 'exact' && <Bloom x={LANTERN.x} y={LANTERN.y} />}
        {(phase === 'exact' || revealed) && <CandleGlows candles={SHELF_CANDLES} />}
        </>
      }
      corner={
        <>
          <CornerButton onClick={() => dispatch({ type: 'goto', scene: 'hallway' })}>
            Back to the hallway
          </CornerButton>
          <DarknessMeter percent={darknessOf(state)} />
          <p className="scroll-note">{MISSION1_TEXT.scroll}</p>
          <SpellbookDock lines={mission1Code(state.m1)} />
          <div className="bottom-stack">
            <HintRibbon text={hint} />
          </div>
          {revealed && <RevealCard {...MISSION1_TEXT.reveal} onContinue={finish} />}
        </>
      }
    >
      <OilJar oil={oil} {...JAR} />
      <LanternProp bright={phase === 'exact'} leaking={phase === 'low'} {...LANTERN} />
    </SceneFrame>
  );
}

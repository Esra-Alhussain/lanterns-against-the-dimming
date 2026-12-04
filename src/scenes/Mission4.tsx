import { useEffect, useState } from 'react';
import { useSound } from '../audio/SoundContext';
import { ArtImage } from '../components/ArtImage';
import { CornerButton } from '../components/CornerButton';
import { DarknessMeter } from '../components/DarknessMeter';
import { Ember } from '../components/Ember';
import { HintRibbon } from '../components/HintRibbon';
import { useQueuedHint } from '../components/useQueuedHint';
import { LanternPile } from '../components/LanternPile';
import { Prop } from '../components/Prop';
import { RevealCard } from '../components/RevealCard';
import { SceneFrame } from '../components/SceneFrame';
import { SmokePuff } from '../components/SmokePuff';
import { SpellbookDock } from '../components/SpellbookDock';
import {
  MISSION4_TEXT,
  lanternCount,
  mission4Hint,
  pileSize,
} from '../missions/mission4Logic';
import { mission4Code } from '../spellbook/generate';
import {
  DIAL_MAX,
  DIAL_MIN,
  LANTERN_TARGET,
  darknessOf,
} from '../state/gameState';
import { useGame } from '../state/GameContext';

// The machine picture is 1200x1019, so the box keeps that shape on the 1920x1072 painting.
const MACHINE = { x: 42, y: 58, width: 24, height: 36.5 };

export function Mission4() {
  const { state, dispatch } = useGame();
  const m4 = state.m4;
  const [puffs, setPuffs] = useState(0);
  const { chime } = useSound();
  const hint = useQueuedHint(mission4Hint(m4));

  // A warm chime when the city lights up.
  useEffect(() => {
    if (m4.revealed) chime();
  }, [m4.revealed, chime]);

  const pull = () => {
    // A wrong pull sends up a puff of smoke at the machine. The meter does not change.
    if (m4.dial !== LANTERN_TARGET) setPuffs((n) => n + 1);
    dispatch({ type: 'pull' });
  };

  const finish = () => {
    dispatch({ type: 'completeMission', mission: 'm4' });
    dispatch({ type: 'goto', scene: 'ending' });
  };

  // Ember waits by the buttons at first, then flies up to the machine once it wakes.
  const emberAt = m4.machineAwake ? { x: MACHINE.x + 15, y: MACHINE.y - 24 } : { x: 30, y: 66 };

  const nudge = (amount: number) => dispatch({ type: 'setDial', dial: m4.dial + amount });
  const locked = m4.revealed;

  return (
    <SceneFrame
      background="room-workshop-dark"
      litBackground="room-workshop-lit"
      lit={m4.revealed}
      stageOverlay={
        <>
          {puffs > 0 && <SmokePuff key={puffs} x={MACHINE.x} y={MACHINE.y - 10} />}
          <Ember x={emberAt.x} y={emberAt.y} />
        </>
      }
      corner={
        <>
          <CornerButton onClick={() => dispatch({ type: 'goto', scene: 'hallway' })}>
            Back to the hallway
          </CornerButton>
          <DarknessMeter percent={darknessOf(state)} />
          <p className="scroll-note">{MISSION4_TEXT.scroll}</p>
          <SpellbookDock lines={mission4Code(m4)} />
          <div className="bottom-stack">
            <HintRibbon text={hint} />
            <div className="control-panel">
              <p className="control-panel__count">
                Lanterns made: {lanternCount(m4)} / {LANTERN_TARGET}
              </p>
              {!m4.machineAwake ? (
                <button
                  type="button"
                  className="panel-button"
                  disabled={locked}
                  onClick={() => dispatch({ type: 'makeOne' })}
                >
                  Make one lantern
                </button>
              ) : (
                <div className="control-panel__row">
                  <button type="button" className="panel-button panel-button--small" disabled={locked || m4.dial <= DIAL_MIN} onClick={() => nudge(-10)}>
                    −10
                  </button>
                  <button type="button" className="panel-button panel-button--small" disabled={locked || m4.dial <= DIAL_MIN} onClick={() => nudge(-1)}>
                    −1
                  </button>
                  <output className="control-panel__dial" aria-label="Machine dial">
                    {m4.dial}
                  </output>
                  <button type="button" className="panel-button panel-button--small" disabled={locked || m4.dial >= DIAL_MAX} onClick={() => nudge(1)}>
                    +1
                  </button>
                  <button type="button" className="panel-button panel-button--small" disabled={locked || m4.dial >= DIAL_MAX} onClick={() => nudge(10)}>
                    +10
                  </button>
                  <button type="button" className="panel-button" disabled={locked} onClick={pull}>
                    Pull
                  </button>
                </div>
              )}
            </div>
          </div>
          {m4.revealed && <RevealCard {...MISSION4_TEXT.reveal} onContinue={finish} />}
        </>
      }
    >
      <Prop glow={m4.machineAwake && !m4.revealed} reactsToLight {...MACHINE}>
        <div className="machine">
          <ArtImage name="obj-machine" placeholder={<div className="prop__placeholder" />} />
          {m4.machineAwake && <span className="machine__dial">{m4.dial}</span>}
        </div>
      </Prop>
      <LanternPile count={pileSize(m4)} />
    </SceneFrame>
  );
}

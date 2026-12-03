import { CornerButton } from '../components/CornerButton';
import { LightObject } from '../components/LightObject';
import { SceneFrame } from '../components/SceneFrame';
import { SpellbookDock } from '../components/SpellbookDock';
import { mission1Code } from '../spellbook/generate';
import { useGame } from '../state/GameContext';

// Temporary content until task 6: shows the lantern light, the hand, the art loader
// and a Spellbook that follows the oil value.
export function Mission1() {
  const { state, dispatch } = useGame();
  const oil = state.m1.oil;

  return (
    <SceneFrame
      background="room-bench-dark"
      corner={
        <>
          <CornerButton onClick={() => dispatch({ type: 'goto', scene: 'hallway' })}>
            Back to the hallway
          </CornerButton>
          <SpellbookDock lines={mission1Code(state.m1)} />
        </>
      }
    >
      <LightObject label="Jar" art="obj-jar" x={30} y={62} width={14} height={26} />
      <LightObject
        label="Less oil"
        x={16}
        y={80}
        width={8}
        height={10}
        onClick={() => dispatch({ type: 'setOil', oil: oil - 1 })}
      >
        <span style={{ color: 'var(--text)', fontSize: '2rem', fontWeight: 700 }}>−</span>
      </LightObject>
      <LightObject
        label="More oil"
        x={44}
        y={80}
        width={8}
        height={10}
        onClick={() => dispatch({ type: 'setOil', oil: oil + 1 })}
      >
        <span style={{ color: 'var(--text)', fontSize: '2rem', fontWeight: 700 }}>+</span>
      </LightObject>
    </SceneFrame>
  );
}

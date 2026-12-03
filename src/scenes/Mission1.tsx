import { LightObject } from '../components/LightObject';
import { SceneFrame } from '../components/SceneFrame';
import { useGame } from '../state/GameContext';

// Temporary content: shows the lantern light, the hand and the art loader until task 6.
export function Mission1() {
  const { dispatch } = useGame();
  return (
    <SceneFrame background="room-bench-dark">
      <LightObject label="Jar" art="obj-jar" x={42} y={62} width={14} height={26} />
      <LightObject
        label="Back to the hallway"
        x={12}
        y={10}
        width={18}
        height={9}
        onClick={() => dispatch({ type: 'goto', scene: 'hallway' })}
      >
        <span style={{ color: 'var(--text)', fontWeight: 700 }}>Back to the hallway</span>
      </LightObject>
    </SceneFrame>
  );
}

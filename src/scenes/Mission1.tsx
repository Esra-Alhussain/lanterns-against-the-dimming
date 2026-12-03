import { CornerButton } from '../components/CornerButton';
import { LightObject } from '../components/LightObject';
import { SceneFrame } from '../components/SceneFrame';
import { useGame } from '../state/GameContext';

// Temporary content: shows the lantern light, the hand and the art loader until task 6.
export function Mission1() {
  const { dispatch } = useGame();
  return (
    <SceneFrame
      background="room-bench-dark"
      corner={
        <CornerButton onClick={() => dispatch({ type: 'goto', scene: 'hallway' })}>
          Back to the hallway
        </CornerButton>
      }
    >
      <LightObject label="Jar" art="obj-jar" x={42} y={62} width={14} height={26} />
    </SceneFrame>
  );
}

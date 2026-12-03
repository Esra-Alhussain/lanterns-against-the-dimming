import { useGame } from '../state/GameContext';
import { StubButton, StubScene } from './StubScene';

export function Mission1() {
  const { dispatch } = useGame();
  return (
    <StubScene title="Memory jars">
      <StubButton onClick={() => dispatch({ type: 'goto', scene: 'hallway' })}>Back to the hallway</StubButton>
    </StubScene>
  );
}

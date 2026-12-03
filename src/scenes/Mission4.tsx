import { useGame } from '../state/GameContext';
import { StubButton, StubScene } from './StubScene';

export function Mission4() {
  const { dispatch } = useGame();
  return (
    <StubScene title="The repeat machine">
      <StubButton onClick={() => dispatch({ type: 'goto', scene: 'hallway' })}>Back to the hallway</StubButton>
    </StubScene>
  );
}

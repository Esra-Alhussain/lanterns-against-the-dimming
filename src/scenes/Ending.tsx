import { useGame } from '../state/GameContext';
import { StubButton, StubScene } from './StubScene';

export function Ending() {
  const { dispatch } = useGame();
  return (
    <StubScene title="The city is lit">
      <StubButton onClick={() => dispatch({ type: 'goto', scene: 'hallway' })}>Back to the hallway</StubButton>
    </StubScene>
  );
}

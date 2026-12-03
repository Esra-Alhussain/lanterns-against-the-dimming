import { useGame } from '../state/GameContext';
import { StubButton, StubScene } from './StubScene';

export function Intro() {
  const { dispatch } = useGame();
  return (
    <StubScene title="Lanterns Against the Dimming">
      <StubButton onClick={() => dispatch({ type: 'finishIntro' })}>Light the first lantern</StubButton>
    </StubScene>
  );
}

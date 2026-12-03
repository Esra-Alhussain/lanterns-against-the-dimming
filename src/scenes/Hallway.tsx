import { isDoorUnlocked, missionsDone } from '../state/gameState';
import { useGame } from '../state/GameContext';
import { StubButton, StubScene } from './StubScene';

export function Hallway() {
  const { state, dispatch } = useGame();
  return (
    <StubScene title="The hallway">
      <p>Missions done {missionsDone(state)} / 8</p>
      <StubButton onClick={() => dispatch({ type: 'goto', scene: 'mission1' })}>Memory jars</StubButton>
      {isDoorUnlocked(state, 4) ? (
        <StubButton onClick={() => dispatch({ type: 'goto', scene: 'mission4' })}>
          The repeat machine
        </StubButton>
      ) : (
        <p>This door waits for more light.</p>
      )}
    </StubScene>
  );
}

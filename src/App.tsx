import { Ending } from './scenes/Ending';
import { Hallway } from './scenes/Hallway';
import { Intro } from './scenes/Intro';
import { Mission1 } from './scenes/Mission1';
import { Mission4 } from './scenes/Mission4';
import { GameProvider, useGame } from './state/GameContext';

function SceneRouter() {
  const { state } = useGame();
  switch (state.scene) {
    case 'intro':
      return <Intro />;
    case 'hallway':
      return <Hallway />;
    case 'mission1':
      return <Mission1 />;
    case 'mission4':
      return <Mission4 />;
    case 'ending':
      return <Ending />;
  }
}

export function App() {
  return (
    <GameProvider>
      <SceneRouter />
    </GameProvider>
  );
}

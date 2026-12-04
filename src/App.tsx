import { useEffect } from 'react';
import { Ending } from './scenes/Ending';
import { Hallway } from './scenes/Hallway';
import { Intro } from './scenes/Intro';
import { Mission1 } from './scenes/Mission1';
import { Mission4 } from './scenes/Mission4';
import { SoundProvider } from './audio/SoundContext';
import { GameProvider, useGame } from './state/GameContext';

function SceneRouter() {
  const { state } = useGame();

  // Calm mode turns off flicker, sway and shake everywhere through one attribute.
  useEffect(() => {
    document.documentElement.dataset.motion = state.calmMode ? 'off' : 'on';
  }, [state.calmMode]);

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
      <SoundProvider>
        <SceneRouter />
      </SoundProvider>
    </GameProvider>
  );
}

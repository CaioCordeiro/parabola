import { useState } from 'react';
import type { StoreApi } from 'zustand';
import type { GameStoreState } from './application/store/gameStore';
import { gameStore } from './application/store/useGameStore';
import type { SessionStatus } from './domain/types';
import LobbyScreen from './ui/screens/LobbyScreen';
import ReadyScreen from './ui/screens/ReadyScreen';
import RoundScreen from './ui/screens/RoundScreen';
import RoundSummaryScreen from './ui/screens/RoundSummaryScreen';
import FinalPodium from './ui/screens/FinalPodium';

type Screen = 'home' | 'lobby' | 'ready' | 'round' | 'summary' | 'finished';

function screenForSession(status: SessionStatus | undefined): Screen {
  switch (status) {
    case 'LOBBY':
      return 'lobby';
    case 'READY':
      return 'ready';
    case 'IN_ROUND':
      return 'round';
    case 'ROUND_SUMMARY':
      return 'summary';
    case 'FINISHED':
      return 'finished';
    default:
      return 'home';
  }
}

interface AppProps {
  store?: StoreApi<GameStoreState>;
}

function App({ store = gameStore }: AppProps) {
  const [screen, setScreen] = useState<Screen>(() =>
    screenForSession(store.getState().session?.status),
  );

  if (screen === 'lobby') {
    return (
      <LobbyScreen
        onBack={() => setScreen('home')}
        onReady={() => setScreen('ready')}
        store={store}
      />
    );
  }
  if (screen === 'ready') {
    return (
      <ReadyScreen
        onGameEnded={() => setScreen('finished')}
        onRoundStarted={() => setScreen('round')}
        store={store}
      />
    );
  }
  if (screen === 'round') {
    return (
      <RoundScreen
        onGameEnded={() => setScreen('finished')}
        onRoundEnded={() => setScreen('summary')}
        store={store}
      />
    );
  }
  if (screen === 'summary') {
    return (
      <RoundSummaryScreen
        onContinue={() => setScreen('ready')}
        onFinished={() => setScreen('finished')}
        store={store}
      />
    );
  }
  if (screen === 'finished') {
    return <FinalPodium onNewGame={() => setScreen('lobby')} store={store} />;
  }

  return (
    <main className="welcome">
      <div className="welcome__content">
        <p className="welcome__eyebrow">Música boa, roda animada</p>
        <h1>ParabóLá</h1>
        <p className="welcome__tagline">Sintonize a melodia. Cante só no “lá-lá-lá”.</p>
        <p className="welcome__description">
          Um jogo de adivinhação musical para reunir a galera e transformar qualquer
          encontro em festa.
        </p>
        <button
          className="welcome__button"
          onClick={() => setScreen('lobby')}
          type="button"
        >
          Começar a jogar
        </button>
      </div>
      <div aria-hidden="true" className="welcome__signal">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
    </main>
  );
}

export default App;

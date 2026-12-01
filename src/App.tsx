import { useState } from 'react';
import LobbyScreen from './ui/screens/LobbyScreen';
import ReadyScreen from './ui/screens/ReadyScreen';

function App() {
  const [screen, setScreen] = useState<'home' | 'lobby' | 'ready' | 'round'>('home');

  if (screen === 'lobby') {
    return (
      <LobbyScreen
        onBack={() => setScreen('home')}
        onReady={() => setScreen('ready')}
      />
    );
  }
  if (screen === 'ready') {
    return <ReadyScreen onRoundStarted={() => setScreen('round')} />;
  }
  if (screen === 'round') {
    return (
      <main className="welcome">
        <div className="welcome__content">
          <h1>Rodada iniciada</h1>
          <p className="welcome__description">A tela da rodada chega na próxima etapa.</p>
        </div>
      </main>
    );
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

import { useState } from 'react';
import { useStore, type StoreApi } from 'zustand';
import { gameStore } from '../../application/store/useGameStore';
import type { GameStoreState } from '../../application/store/gameStore';
import './ReadyScreen.css';

interface ReadyScreenProps {
  onRoundStarted?: () => void;
  onGameEnded?: () => void;
  store?: StoreApi<GameStoreState>;
}

function ReadyScreen({ onRoundStarted, onGameEnded, store = gameStore }: ReadyScreenProps) {
  const session = useStore(store, (state) => state.session);
  const [error, setError] = useState('');
  const activeTeam = session?.status === 'READY' ? session.getActiveTeam() : null;
  const hummer = activeTeam?.getCurrentHummer();

  const handleStart = () => {
    setError('');
    try {
      if (session?.status !== 'READY') {
        throw new Error('A partida não está pronta para iniciar uma rodada.');
      }
      store.getState().startNextRound();
      onRoundStarted?.();
    } catch (startError) {
      setError(
        startError instanceof Error
          ? startError.message
          : 'Não foi possível iniciar a rodada.',
      );
    }
  };

  const handleEndGame = () => {
    setError('');
    try {
      store.getState().finishGame();
      onGameEnded?.();
    } catch (endError) {
      setError(
        endError instanceof Error ? endError.message : 'Não foi possível encerrar a partida.',
      );
    }
  };

  if (!session || session.status !== 'READY' || !activeTeam || !hummer) {
    return (
      <main className="ready">
        <p className="ready__error" role="alert">
          {error || 'A partida ainda não está pronta.'}
        </p>
      </main>
    );
  }

  return (
    <main className="ready">
      <div aria-hidden="true" className="ready__signal">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="ready__content">
        <p className="ready__eyebrow">Atenção, equipe {activeTeam.name}</p>
        <h1>Passe o celular para {hummer.name}</h1>
        <p className="ready__instructions">
          {hummer.name} vai cantarolar. Entregue o celular sem mostrar esta tela para
          quem vai adivinhar.
        </p>
        <div className="ready__team">
          <span
            aria-hidden="true"
            className="ready__team-color"
            style={{ backgroundColor: activeTeam.color }}
          />
          Equipe {activeTeam.name}
          <span className="ready__score">{activeTeam.score} pts</span>
        </div>
        {error && (
          <p className="ready__error" role="alert">
            {error}
          </p>
        )}
        <button className="ready__start" onClick={handleStart} type="button">
          Começar rodada
        </button>
        <button className="ready__end-game" onClick={handleEndGame} type="button">
          Encerrar partida
        </button>
      </div>
    </main>
  );
}

export default ReadyScreen;

import { useEffect, useState } from 'react';
import { useStore, type StoreApi } from 'zustand';
import { gameStore } from '../../application/store/useGameStore';
import type { GameStoreState } from '../../application/store/gameStore';
import type { Difficulty } from '../../domain/types';
import './RoundScreen.css';

interface RoundScreenProps {
  onRoundEnded?: () => void;
  store?: StoreApi<GameStoreState>;
}

const difficultyLabels: Record<Difficulty, string> = {
  EASY: 'Fácil',
  MEDIUM: 'Média',
  HARD: 'Difícil',
};

function formatTime(remainingMs: number): string {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function RoundScreen({ onRoundEnded, store = gameStore }: RoundScreenProps) {
  const session = useStore(store, (state) => state.session);
  const [error, setError] = useState('');
  const round = session?.getCurrentRound() ?? null;
  const isInRound = session?.status === 'IN_ROUND';
  const timerIsRunning = Boolean(isInRound && round?.timer.isRunning);

  useEffect(() => {
    if (!timerIsRunning) return;
    const intervalId = window.setInterval(() => {
      try {
        if (store.getState().tickTimer(1000)) {
          onRoundEnded?.();
        }
      } catch (tickError) {
        setError(
          tickError instanceof Error
            ? tickError.message
            : 'Não foi possível atualizar o cronômetro.',
        );
      }
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [isInRound, onRoundEnded, store, timerIsRunning]);

  const handleAction = (action: 'guess' | 'skip') => {
    setError('');
    try {
      if (action === 'guess') store.getState().markGuessed();
      else store.getState().markSkipped();
    } catch (actionError) {
      setError(
        actionError instanceof Error ? actionError.message : 'Não foi possível registrar a ação.',
      );
    }
  };

  if (!session || session.status !== 'IN_ROUND' || !round || !round.currentCard) {
    return (
      <main className="round">
        <p className="round__error" role="alert">
          {session?.status === 'ROUND_SUMMARY'
            ? 'O tempo acabou. A rodada está pronta para conferência.'
            : 'Não há uma rodada ativa.'}
        </p>
      </main>
    );
  }

  const card = round.currentCard;
  const secondsRemaining = Math.ceil(round.timer.remainingMs / 1000);
  const skipsRemaining =
    round.maxSkips < 0 ? null : Math.max(0, round.maxSkips - round.skippedCards.length);

  return (
    <main className="round">
      <header className="round__header">
        <p className="round__team">
          {session.getActiveTeam().name} · Rodada {round.roundNumber}
        </p>
        <div
          aria-label="Tempo restante"
          className={`round__timer${secondsRemaining <= 10 ? ' round__timer--urgent' : ''}`}
          role="timer"
        >
          {formatTime(round.timer.remainingMs)}
        </div>
      </header>

      <section aria-label="Música atual" className="round__card">
        <p className="round__card-label">Cante só no “lá-lá-lá”</p>
        <h1>{card.title}</h1>
        <p className="round__artist">{card.artist}</p>
        <div className="round__metadata">
          <span>{card.decade}</span>
          <span>{card.genre}</span>
          <span>{difficultyLabels[card.difficulty]}</span>
        </div>
      </section>

      <div className="round__actions">
        <button
          className="round__guess"
          onClick={() => handleAction('guess')}
          type="button"
        >
          Acertou
        </button>
        <button
          className="round__skip"
          disabled={!round.canSkip()}
          onClick={() => handleAction('skip')}
          type="button"
        >
          {skipsRemaining === null ? 'Pular' : `Pular · ${skipsRemaining} restantes`}
        </button>
      </div>
      {error && (
        <p className="round__error" role="alert">
          {error}
        </p>
      )}
    </main>
  );
}

export default RoundScreen;

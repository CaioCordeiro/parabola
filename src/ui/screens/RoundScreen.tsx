import { useEffect, useState } from 'react';
import { useStore, type StoreApi } from 'zustand';
import { gameStore } from '../../application/store/useGameStore';
import type { GameStoreState } from '../../application/store/gameStore';
import './RoundScreen.css';

interface RoundScreenProps {
  onRoundEnded?: () => void;
  store?: StoreApi<GameStoreState>;
}

function formatTime(remainingMs: number): string {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function RoundScreen({ onRoundEnded, store = gameStore }: RoundScreenProps) {
  const session = useStore(store, (state) => state.session);
  const [error, setError] = useState('');
  const [previewCardId, setPreviewCardId] = useState<string | null>(null);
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

  const handleAction = (action: 'guess' | 'skip' | 'unknown') => {
    setError('');
    try {
      if (action === 'guess') store.getState().markGuessed();
      else if (action === 'skip') store.getState().markSkipped();
      else store.getState().markUnknown();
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
  const skipsRemaining = round.maxSkips < 0
    ? 'Ilimitados'
    : `${Math.max(0, round.maxSkips - round.skippedCards.length - round.unknownCards.length)} restantes`;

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
        <p className="round__composer">
          <span>Compositor</span>
          {card.composer}
        </p>
        {card.youtubeVideoId && (
          <div className="round__youtube">
            {previewCardId === card.id ? (
              <>
                <iframe
                  allow="encrypted-media; picture-in-picture; web-share"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  src={`https://www.youtube.com/embed/${card.youtubeVideoId}?playsinline=1&origin=${encodeURIComponent(window.location.origin)}`}
                  title={`Player do YouTube: ${card.title}`}
                />
                <button
                  onClick={() => setPreviewCardId(null)}
                  type="button"
                >
                  Fechar player do YouTube
                </button>
              </>
            ) : (
              <button
                onClick={() => setPreviewCardId(card.id)}
                type="button"
              >
                Carregar amostra do YouTube
              </button>
            )}
          </div>
        )}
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
          Pular · {skipsRemaining}
        </button>
        <button
          className="round__unknown"
          disabled={!round.canSkip()}
          onClick={() => handleAction('unknown')}
          type="button"
        >
          Não conheço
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

import { useEffect, useState } from 'react';
import { useStore, type StoreApi } from 'zustand';
import { gameStore } from '../../application/store/useGameStore';
import type { GameStoreState } from '../../application/store/gameStore';
import { buildYouTubeEmbedUrl } from '../../domain/youtube';
import './RoundScreen.css';

interface RoundScreenProps {
  onRoundEnded?: () => void;
  onGameEnded?: () => void;
  store?: StoreApi<GameStoreState>;
}

function formatTime(remainingMs: number): string {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function RoundScreen({ onRoundEnded, onGameEnded, store = gameStore }: RoundScreenProps) {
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
    : `${Math.max(0, round.maxSkips - round.skippedCards.length)} restantes`;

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
        {session.config.youtubeSamplesEnabled && card.youtubeVideoId && (
          <div className="round__youtube">
            <iframe
              allow="autoplay; encrypted-media; picture-in-picture; web-share"
              allowFullScreen
              key={card.id}
              referrerPolicy="strict-origin-when-cross-origin"
              src={buildYouTubeEmbedUrl(
                card.youtubeVideoId,
                card.youtubeStartSeconds,
                window.location.origin,
              )}
              title={`Sample de 5 segundos do YouTube: ${card.title}`}
            />
          </div>
        )}
        {session.config.youtubeSamplesEnabled && card.youtubeVideoId && (
          <p className="round__sample-note">
            Sample de 5 segundos; título e compositor ficam visíveis.
          </p>
        )}
        {session.config.youtubeSamplesEnabled && !card.youtubeVideoId && (
          <p className="round__sample-note" role="status">
            Esta música não tem vídeo do YouTube vinculado. Adicione a música a um pool com
            link do YouTube para reproduzir o sample.
          </p>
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
          Pular · +0,5 ponto · {skipsRemaining}
        </button>
        <button
          className="round__unknown"
          onClick={() => handleAction('unknown')}
          type="button"
        >
          Não conheço · 0 pontos
        </button>
      </div>
      <button className="round__end-game" onClick={handleEndGame} type="button">
        Encerrar partida
      </button>
      {error && (
        <p className="round__error" role="alert">
          {error}
        </p>
      )}
    </main>
  );
}

export default RoundScreen;

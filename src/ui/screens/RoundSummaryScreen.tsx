import { useState } from 'react';
import { useStore, type StoreApi } from 'zustand';
import { gameStore } from '../../application/store/useGameStore';
import type { GameStoreState } from '../../application/store/gameStore';
import type { RoundActionRecord } from '../../domain/Round';
import './RoundSummaryScreen.css';

interface RoundSummaryScreenProps {
  onContinue?: () => void;
  onFinished?: () => void;
  store?: StoreApi<GameStoreState>;
}

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function formatPoints(points: number): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(points);
}

function RoundSummaryScreen({
  onContinue,
  onFinished,
  store = gameStore,
}: RoundSummaryScreenProps) {
  const session = useStore(store, (state) => state.session);
  const [error, setError] = useState('');
  const round = session?.getCurrentRound() ?? null;
  const team = session?.teams.find((candidate) => candidate.id === round?.activeTeamId);

  const toggleOutcome = (cardId: string) => {
    setError('');
    try {
      store.getState().toggleOutcome(cardId);
    } catch (toggleError) {
      setError(
        toggleError instanceof Error
          ? toggleError.message
          : 'Não foi possível corrigir o resultado.',
      );
    }
  };

  const confirmRound = () => {
    setError('');
    try {
      store.getState().commitRoundAndAdvance();
      if (store.getState().session?.status === 'FINISHED') onFinished?.();
      else onContinue?.();
    } catch (commitError) {
      setError(
        commitError instanceof Error
          ? commitError.message
          : 'Não foi possível confirmar os pontos.',
      );
    }
  };

  const finishGame = () => {
    setError('');
    try {
      store.getState().finishGame();
      onFinished?.();
    } catch (endError) {
      setError(
        endError instanceof Error ? endError.message : 'Não foi possível encerrar a partida.',
      );
    }
  };

  if (!session || session.status !== 'ROUND_SUMMARY' || !round || !team) {
    return (
      <main className="summary">
        <p className="summary__error" role="alert">
          Não há resumo de rodada para conferir.
        </p>
      </main>
    );
  }

  const guessedCards = round.guessedCards;
  const skippedCards = round.skippedCards;
  const unknownCards = round.unknownCards;
  const points = round.calculateRoundPoints();
  const renderCards = (
    cards: RoundActionRecord[],
    outcome: RoundActionRecord['outcome'],
  ) => (
    <ul className="summary__cards">
      {cards.map(({ card }) => (
        <li className="summary__card" key={`${card.id}-${outcome}`}>
          <div>
            <strong>{card.title}</strong>
            <span>{card.composer}</span>
          </div>
          <button
            aria-label={`Marcar como ${outcome === 'GUESSED' ? 'pulada' : 'acerto'}: ${card.title}`}
            className="summary__correct"
            onClick={() => toggleOutcome(card.id)}
            type="button"
          >
            {outcome === 'GUESSED' ? 'Marcar como pulada' : 'Marcar como acerto'}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <main className="summary">
      <header className="summary__header">
        <p className="summary__eyebrow">Equipe {team.name}</p>
        <h1>Resumo da rodada</h1>
        <p>Confira os resultados antes de confirmar os pontos.</p>
      </header>

      <div className="summary__score">
        <span>Pontos desta rodada</span>
        <strong aria-live="polite">{formatPoints(points)}</strong>
      </div>

      <section aria-labelledby="guessed-heading" className="summary__section">
        <div className="summary__section-heading">
          <h2 id="guessed-heading">Acertos</h2>
          <span>{countLabel(guessedCards.length, 'acerto', 'acertos')}</span>
        </div>
        {guessedCards.length > 0 ? (
          renderCards(guessedCards.map((card) => ({ card, outcome: 'GUESSED' })), 'GUESSED')
        ) : (
          <p className="summary__empty">Nenhuma música acertada.</p>
        )}
      </section>

      <section aria-labelledby="skipped-heading" className="summary__section">
        <div className="summary__section-heading">
          <h2 id="skipped-heading">Puladas</h2>
          <span>{countLabel(skippedCards.length, 'pulada', 'puladas')}</span>
        </div>
        {skippedCards.length > 0 ? (
          renderCards(skippedCards.map((card) => ({ card, outcome: 'SKIPPED' })), 'SKIPPED')
        ) : (
          <p className="summary__empty">Nenhuma música pulada.</p>
        )}
      </section>

      <section aria-labelledby="unknown-heading" className="summary__section">
        <div className="summary__section-heading">
          <h2 id="unknown-heading">Não conhecidas</h2>
          <span>{countLabel(unknownCards.length, 'não conhecida', 'não conhecidas')}</span>
        </div>
        {unknownCards.length > 0 ? (
          renderCards(unknownCards.map((card) => ({ card, outcome: 'UNKNOWN' })), 'UNKNOWN')
        ) : (
          <p className="summary__empty">Nenhuma música marcada como desconhecida.</p>
        )}
      </section>

      {error && (
        <p className="summary__error" role="alert">
          {error}
        </p>
      )}
      <button className="summary__confirm" onClick={confirmRound} type="button">
        Confirmar pontos · {formatPoints(points)}
      </button>
      <button className="summary__end-game" onClick={finishGame} type="button">
        Encerrar partida
      </button>
    </main>
  );
}

export default RoundSummaryScreen;

import { useState } from 'react';
import { useStore, type StoreApi } from 'zustand';
import { gameStore } from '../../application/store/useGameStore';
import type { GameStoreState } from '../../application/store/gameStore';
import type { Team } from '../../domain/Team';
import './FinalPodium.css';

interface FinalPodiumProps {
  onNewGame?: () => void;
  store?: StoreApi<GameStoreState>;
}

function FinalPodium({ onNewGame, store = gameStore }: FinalPodiumProps) {
  const session = useStore(store, (state) => state.session);
  const [error, setError] = useState('');

  if (!session || session.status !== 'FINISHED') {
    return (
      <main className="podium">
        <p className="podium__error" role="alert">
          Não há uma partida encerrada para mostrar.
        </p>
      </main>
    );
  }

  const standings = session.getLeaderboard();
  const winningScore = standings[0]?.score ?? 0;
  const winners = standings.filter((team) => team.score === winningScore);
  const winnerMessage =
    winners.length > 1
      ? `Empate entre ${formatTeamNames(winners)}`
      : `Campeões: ${winners[0]?.name ?? 'sem vencedor'}`;
  let previousScore: number | undefined;
  let previousPlace = 0;

  const getPlace = (team: Team, index: number) => {
    if (team.score !== previousScore) previousPlace = index + 1;
    previousScore = team.score;
    return previousPlace;
  };

  const startNewGame = () => {
    setError('');
    try {
      store.getState().clearSession();
      onNewGame?.();
    } catch (clearError) {
      setError(
        clearError instanceof Error
          ? clearError.message
          : 'Não foi possível iniciar uma nova partida.',
      );
    }
  };

  return (
    <main className="podium">
      <header className="podium__header">
        <p className="podium__eyebrow">Fim de jogo</p>
        <h1>Partida encerrada</h1>
        <p className="podium__winner">{winnerMessage}</p>
      </header>

      <section aria-labelledby="podium-heading" className="podium__section">
        <h2 id="podium-heading">Classificação final</h2>
        <ol aria-label="Classificação final" className="podium__standings">
          {standings.map((team, index) => {
            const place = getPlace(team, index);
            const teamRounds = session.rounds.filter(
              (round) => round.activeTeamId === team.id,
            );
            const guessed = teamRounds.reduce(
              (total, round) => total + round.guessedCards.length,
              0,
            );
            const skipped = teamRounds.reduce(
              (total, round) => total + round.skippedCards.length,
              0,
            );
            const unknown = teamRounds.reduce(
              (total, round) => total + round.unknownCards.length,
              0,
            );
            return (
              <li className="podium__team" key={team.id}>
                <span aria-label={`${place}º lugar`} className="podium__place">
                  {place}º
                </span>
                <div className="podium__team-info">
                  <strong>{team.name}</strong>
                  <span>{teamRounds.length} rodadas</span>
                  <span>
                    {countLabel(guessed, 'acerto', 'acertos')} ·{' '}
                    {countLabel(skipped, 'pulada', 'puladas')} ·{' '}
                    {countLabel(unknown, 'não conhecida', 'não conhecidas')}
                  </span>
                </div>
                <span className="podium__score">
                  {formatPoints(team.score)} {team.score === 1 ? 'ponto' : 'pontos'}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      {error && (
        <p className="podium__error" role="alert">
          {error}
        </p>
      )}
      <button className="podium__new-game" onClick={startNewGame} type="button">
        Jogar outra partida
      </button>
    </main>
  );
}

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function formatPoints(points: number): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(points);
}

function formatTeamNames(teams: Team[]): string {
  if (teams.length === 2) return `${teams[0].name} e ${teams[1].name}`;
  return `${teams.slice(0, -1).map((team) => team.name).join(', ')} e ${teams.at(-1)?.name}`;
}

export default FinalPodium;

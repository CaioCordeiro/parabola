import { useEffect, useState, type FormEvent } from 'react';
import { useStore, type StoreApi } from 'zustand';
import { gameStore } from '../../application/store/useGameStore';
import type { GameStoreState } from '../../application/store/gameStore';
import { GameConfig } from '../../domain/GameConfig';
import { Player } from '../../domain/Player';
import { Team } from '../../domain/Team';
import type { Difficulty } from '../../domain/types';
import { LocalCatalogRepository } from '../../infrastructure/catalog/LocalCatalogRepository';
import type { CatalogRepository } from '../../application/ports/CatalogRepository';
import './LobbyScreen.css';

interface TeamDraft {
  id: string;
  name: string;
  playerNames: string[];
}

interface LobbyScreenProps {
  onBack?: () => void;
  onReady?: () => void;
  store?: StoreApi<GameStoreState>;
  catalog?: CatalogRepository;
}

const defaultCatalog = new LocalCatalogRepository();
const defaultTeams: TeamDraft[] = [
  { id: 'team-one', name: 'Equipe 1', playerNames: ['Jogador 1'] },
  { id: 'team-two', name: 'Equipe 2', playerNames: ['Jogador 1'] },
];
const teamColors = ['#e06436', '#397a64', '#dcac35', '#6176a8', '#b35482', '#538c9f'];

function parseDifficulty(value: string): Difficulty | 'ALL' {
  if (value === 'EASY' || value === 'MEDIUM' || value === 'HARD') return value;
  return 'ALL';
}

function LobbyScreen({
  onBack,
  onReady,
  store = gameStore,
  catalog = defaultCatalog,
}: LobbyScreenProps) {
  const session = useStore(store, (state) => state.session);
  const [packs, setPacks] = useState<Awaited<ReturnType<CatalogRepository['getPacks']>>>([]);
  const [teams, setTeams] = useState<TeamDraft[]>(defaultTeams);
  const [selectedPackIds, setSelectedPackIds] = useState<string[]>([]);
  const [roundDurationSec, setRoundDurationSec] = useState('60');
  const [targetScore, setTargetScore] = useState('20');
  const [maxSkipsPerRound, setMaxSkipsPerRound] = useState('3');
  const [difficulty, setDifficulty] = useState<Difficulty | 'ALL'>('ALL');
  const [catalogError, setCatalogError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!store.getState().session) store.getState().createSession();
  }, [store]);

  useEffect(() => {
    let active = true;
    catalog
      .getPacks()
      .then((loadedPacks) => {
        if (active) setPacks(loadedPacks);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setCatalogError(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar o catálogo de músicas.',
        );
      });
    return () => {
      active = false;
    };
  }, [catalog]);

  const isValidNumber = (value: string, minimum: number) => {
    const number = Number(value);
    return Number.isInteger(number) && number >= minimum;
  };
  const validSkips =
    Number.isInteger(Number(maxSkipsPerRound)) && Number(maxSkipsPerRound) >= -1;
  const canStart =
    !catalogError &&
    packs.length > 0 &&
    selectedPackIds.length > 0 &&
    teams.length >= 2 &&
    teams.every(
      (team) =>
        team.name.trim().length > 0 &&
        team.playerNames.length > 0 &&
        team.playerNames.every((name) => name.trim().length > 0),
    ) &&
    isValidNumber(roundDurationSec, 15) &&
    isValidNumber(targetScore, 1) &&
    validSkips;

  const updateTeam = (teamId: string, update: (team: TeamDraft) => TeamDraft) => {
    setTeams((current) => current.map((team) => (team.id === teamId ? update(team) : team)));
  };

  const handleStart = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError('');
    setSuccess('');
    if (!canStart) return;

    try {
      const selectedPacks = packs.filter((pack) => selectedPackIds.includes(pack.id));
      const config = new GameConfig({
        roundDurationSec: Number(roundDurationSec),
        targetScore: Number(targetScore),
        maxSkipsPerRound: Number(maxSkipsPerRound),
        selectedPackIds: [...selectedPackIds],
        difficulty,
      });
      const configuredTeams = teams.map(
        (team, teamIndex) =>
          new Team({
            id: crypto.randomUUID(),
            name: team.name.trim(),
            color: teamColors[teamIndex % teamColors.length],
            players: team.playerNames.map(
              (name) => new Player({ id: crypto.randomUUID(), name: name.trim() }),
            ),
          }),
      );
      store.getState().setupLobby(config, configuredTeams, selectedPacks);
      setSuccess('Partida pronta! A próxima etapa será a passagem do celular.');
      onReady?.();
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Não foi possível iniciar a partida.',
      );
    }
  };

  const togglePack = (packId: string, checked: boolean) => {
    setSelectedPackIds((current) =>
      checked ? [...new Set([...current, packId])] : current.filter((id) => id !== packId),
    );
  };

  return (
    <main className="lobby">
      <header className="lobby__header">
        {onBack && (
          <button className="lobby__back" onClick={onBack} type="button">
            Voltar
          </button>
        )}
        <p className="lobby__eyebrow">Antes de sintonizar</p>
        <h1>Configurar partida</h1>
        <p>Monte as equipes, escolha as músicas e prepare a roda.</p>
      </header>

      {session && session.status !== 'LOBBY' ? (
        <p className="lobby__notice" role="status">
          {success || 'Já existe uma partida em andamento nesta sessão.'}
        </p>
      ) : (
        <form className="lobby__form" onSubmit={handleStart}>
          <section aria-labelledby="teams-heading" className="lobby__section">
            <div className="lobby__section-heading">
              <div>
                <p className="lobby__step">01</p>
                <h2 id="teams-heading">Equipes e jogadores</h2>
              </div>
              <button
                className="lobby__text-button"
                onClick={() =>
                  setTeams((current) => [
                    ...current,
                    {
                      id: crypto.randomUUID(),
                      name: `Equipe ${current.length + 1}`,
                      playerNames: ['Jogador 1'],
                    },
                  ])
                }
                type="button"
              >
                + Adicionar equipe
              </button>
            </div>
            <div className="lobby__teams">
              {teams.map((team, teamIndex) => (
                <fieldset className="lobby__team" key={team.id}>
                  <legend>
                    <span
                      aria-hidden="true"
                      className="lobby__team-dot"
                      style={{ backgroundColor: teamColors[teamIndex % teamColors.length] }}
                    />
                    Equipe {teamIndex + 1}
                  </legend>
                  <label>
                    <span>Nome da equipe {teamIndex + 1}</span>
                    <input
                      aria-label={`Nome da equipe ${teamIndex + 1}`}
                      onChange={(event) =>
                        updateTeam(team.id, (current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                      required
                      value={team.name}
                    />
                  </label>
                  {team.playerNames.map((playerName, playerIndex) => (
                    <label className="lobby__player" key={`${team.id}-${playerIndex}`}>
                      <span>
                        Jogador {playerIndex + 1} da equipe {teamIndex + 1}
                      </span>
                      <input
                        aria-label={`Jogador ${playerIndex + 1} da equipe ${teamIndex + 1}`}
                        onChange={(event) =>
                          updateTeam(team.id, (current) => ({
                            ...current,
                            playerNames: current.playerNames.map((name, index) =>
                              index === playerIndex ? event.target.value : name,
                            ),
                          }))
                        }
                        required
                        value={playerName}
                      />
                      {team.playerNames.length > 1 && (
                        <button
                          aria-label={`Remover jogador ${playerIndex + 1} da equipe ${teamIndex + 1}`}
                          className="lobby__remove"
                          onClick={() =>
                            updateTeam(team.id, (current) => ({
                              ...current,
                              playerNames: current.playerNames.filter(
                                (_, index) => index !== playerIndex,
                              ),
                            }))
                          }
                          type="button"
                        >
                          ×
                        </button>
                      )}
                    </label>
                  ))}
                  <div className="lobby__team-actions">
                    <button
                      className="lobby__text-button"
                      onClick={() =>
                        updateTeam(team.id, (current) => ({
                          ...current,
                          playerNames: [...current.playerNames, `Jogador ${current.playerNames.length + 1}`],
                        }))
                      }
                      type="button"
                    >
                      + Adicionar jogador à equipe {teamIndex + 1}
                    </button>
                    {teams.length > 1 && (
                      <button
                        className="lobby__remove-team"
                        onClick={() =>
                          setTeams((current) => current.filter(({ id }) => id !== team.id))
                        }
                        type="button"
                      >
                        Remover equipe
                      </button>
                    )}
                  </div>
                </fieldset>
              ))}
            </div>
          </section>

          <section aria-labelledby="packs-heading" className="lobby__section">
            <div className="lobby__section-heading">
              <div>
                <p className="lobby__step">02</p>
                <h2 id="packs-heading">Pacotes de músicas</h2>
              </div>
            </div>
            {catalogError ? (
              <p className="lobby__error" role="alert">
                Não foi possível carregar os pacotes: {catalogError}
              </p>
            ) : (
              <div className="lobby__packs">
                {packs.map((pack) => (
                  <label className="lobby__pack" key={pack.id}>
                    <input
                      aria-label={pack.name}
                      checked={selectedPackIds.includes(pack.id)}
                      onChange={(event) => togglePack(pack.id, event.target.checked)}
                      type="checkbox"
                    />
                    <span className="lobby__pack-copy">
                      <strong>{pack.name}</strong>
                      <span>{pack.description}</span>
                      <small>{pack.cards.length} músicas</small>
                    </span>
                    <span
                      aria-hidden="true"
                      className="lobby__pack-color"
                      style={{ backgroundColor: pack.themeColor }}
                    />
                  </label>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="rules-heading" className="lobby__section">
            <div className="lobby__section-heading">
              <div>
                <p className="lobby__step">03</p>
                <h2 id="rules-heading">Regras da rodada</h2>
              </div>
            </div>
            <div className="lobby__rules">
              <label>
                <span>Duração (segundos)</span>
                <input
                  aria-label="Duração (segundos)"
                  min="15"
                  onChange={(event) => setRoundDurationSec(event.target.value)}
                  type="number"
                  value={roundDurationSec}
                />
              </label>
              <label>
                <span>Pontos para vencer</span>
                <input
                  aria-label="Pontos para vencer"
                  min="1"
                  onChange={(event) => setTargetScore(event.target.value)}
                  type="number"
                  value={targetScore}
                />
              </label>
              <label>
                <span>Pulos por rodada (-1 = ilimitado)</span>
                <input
                  aria-label="Pulos por rodada"
                  min="-1"
                  onChange={(event) => setMaxSkipsPerRound(event.target.value)}
                  type="number"
                  value={maxSkipsPerRound}
                />
              </label>
              <label>
                <span>Dificuldade</span>
                <select
                  aria-label="Dificuldade"
                  onChange={(event) => setDifficulty(parseDifficulty(event.target.value))}
                  value={difficulty}
                >
                  <option value="ALL">Todas</option>
                  <option value="EASY">Fácil</option>
                  <option value="MEDIUM">Média</option>
                  <option value="HARD">Difícil</option>
                </select>
              </label>
            </div>
          </section>

          {submitError && (
            <p className="lobby__error" role="alert">
              {submitError}
            </p>
          )}
          {success && (
            <p className="lobby__notice" role="status">
              {success}
            </p>
          )}
          <button className="lobby__start" disabled={!canStart} type="submit">
            Iniciar partida
          </button>
        </form>
      )}
    </main>
  );
}

export default LobbyScreen;

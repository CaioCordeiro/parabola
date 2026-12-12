import { useEffect, useState, type FormEvent } from 'react';
import { useStore, type StoreApi } from 'zustand';
import type { CustomSongPackRepository } from '../../application/ports/CustomSongPackRepository';
import { gameStore } from '../../application/store/useGameStore';
import type { GameStoreState } from '../../application/store/gameStore';
import { GameConfig } from '../../domain/GameConfig';
import { Player } from '../../domain/Player';
import { Team } from '../../domain/Team';
import type { Difficulty, SongCard, SongPack } from '../../domain/types';
import { LocalCatalogRepository } from '../../infrastructure/catalog/LocalCatalogRepository';
import { LocalSongPackRepository } from '../../infrastructure/catalog/LocalSongPackRepository';
import {
  isValidYouTubeStartSeconds,
  parseYouTubeVideoId,
  YOUTUBE_SAMPLE_DURATION_SECONDS,
} from '../../domain/youtube';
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
  songPacks?: CustomSongPackRepository;
}

const defaultCatalog = new LocalCatalogRepository();
const defaultSongPacks = new LocalSongPackRepository();
const defaultTeams: TeamDraft[] = [
  { id: 'team-one', name: 'Equipe 1', playerNames: ['Jogador 1'] },
  { id: 'team-two', name: 'Equipe 2', playerNames: ['Jogador 1'] },
];
const teamColors = ['#e06436', '#397a64', '#dcac35', '#6176a8', '#b35482', '#538c9f'];
const youtubePackId = 'youtube-party-pool';

function parseDifficulty(value: string): Difficulty | 'ALL' {
  if (value === 'EASY' || value === 'MEDIUM' || value === 'HARD') return value;
  return 'ALL';
}

function parseSongDifficulty(value: string): Difficulty {
  if (value === 'EASY' || value === 'HARD') return value;
  return 'MEDIUM';
}

function LobbyScreen({
  onBack,
  onReady,
  store = gameStore,
  catalog = defaultCatalog,
  songPacks = defaultSongPacks,
}: LobbyScreenProps) {
  const session = useStore(store, (state) => state.session);
  const [packs, setPacks] = useState<Awaited<ReturnType<CatalogRepository['getPacks']>>>([]);
  const [savedSongPacks, setSavedSongPacks] = useState<SongPack[]>([]);
  const [teams, setTeams] = useState<TeamDraft[]>(defaultTeams);
  const [selectedPackIds, setSelectedPackIds] = useState<string[]>([]);
  const [roundDurationSec, setRoundDurationSec] = useState('60');
  const [targetScore, setTargetScore] = useState('20');
  const [maxSkipsPerRound, setMaxSkipsPerRound] = useState('4');
  const [difficulty, setDifficulty] = useState<Difficulty | 'ALL'>('ALL');
  const [youtubeSamplesEnabled, setYoutubeSamplesEnabled] = useState(false);
  const [youtubeSongs, setYoutubeSongs] = useState<SongCard[]>([]);
  const [youtubeTitle, setYoutubeTitle] = useState('');
  const [youtubeComposer, setYoutubeComposer] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [youtubeStartSeconds, setYoutubeStartSeconds] = useState('0');
  const [youtubePackName, setYoutubePackName] = useState('');
  const [youtubeDifficulty, setYoutubeDifficulty] = useState<Difficulty>('MEDIUM');
  const [youtubeError, setYoutubeError] = useState('');
  const [songPackError, setSongPackError] = useState('');
  const [savingSongPack, setSavingSongPack] = useState(false);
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

  useEffect(() => {
    let active = true;
    songPacks
      .getPacks()
      .then((loadedPacks) => {
        if (active) setSavedSongPacks(loadedPacks);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setSongPackError(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar os pacotes personalizados.',
        );
      });
    return () => {
      active = false;
    };
  }, [songPacks]);

  const isValidNumber = (value: string, minimum: number) => {
    const number = Number(value);
    return Number.isInteger(number) && number >= minimum;
  };
  const validSkips =
    Number.isInteger(Number(maxSkipsPerRound)) && Number(maxSkipsPerRound) >= -1;
  const youtubePack: SongPack | null = youtubeSongs.length
    ? {
        id: youtubePackId,
        name: 'Pool da festa (YouTube)',
        description: 'Músicas escolhidas pelo grupo; amostras pelo player oficial do YouTube.',
        themeColor: '#e06436',
        isCustom: true,
        cards: youtubeSongs.map((card) => ({ ...card })),
      }
    : null;
  const availablePacks = [
    ...packs,
    ...savedSongPacks,
    ...(youtubePack ? [youtubePack] : []),
  ];
  const canStart =
    !catalogError &&
    availablePacks.length > 0 &&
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
      const selectedPacks = availablePacks.filter((pack) => selectedPackIds.includes(pack.id));
      const config = new GameConfig({
        roundDurationSec: Number(roundDurationSec),
        targetScore: Number(targetScore),
        maxSkipsPerRound: Number(maxSkipsPerRound),
        selectedPackIds: [...selectedPackIds],
        difficulty,
        youtubeSamplesEnabled,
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

  const addYoutubeSong = () => {
    setYoutubeError('');
    const videoId = parseYouTubeVideoId(youtubeUrl);
    const startSeconds = youtubeStartSeconds.trim() === ''
      ? undefined
      : Number(youtubeStartSeconds);
    if (!youtubeTitle.trim() || !youtubeComposer.trim() || !videoId) {
      setYoutubeError(
        'Informe o título, o compositor e um link individual válido do YouTube (playlist não incluída).',
      );
      return;
    }
    if (!isValidYouTubeStartSeconds(startSeconds)) {
      setYoutubeError('O início deve ser um inteiro não negativo.');
      return;
    }
    if (youtubeSongs.some((song) => song.youtubeVideoId === videoId)) {
      setYoutubeError('Essa música já está no pool.');
      return;
    }

    setYoutubeSongs((current) => [
      ...current,
      {
        id: `youtube-${videoId}`,
        title: youtubeTitle.trim(),
        composer: youtubeComposer.trim(),
        difficulty: youtubeDifficulty,
        youtubeVideoId: videoId,
        ...(startSeconds !== undefined && startSeconds > 0
          ? { youtubeStartSeconds: startSeconds }
          : {}),
      },
    ]);
    setSelectedPackIds((current) =>
      current.includes(youtubePackId) ? current : [...current, youtubePackId],
    );
    setYoutubeTitle('');
    setYoutubeComposer('');
    setYoutubeUrl('');
    setYoutubeStartSeconds('0');
  };

  const removeYoutubeSong = (videoId: string) => {
    const remaining = youtubeSongs.filter((song) => song.youtubeVideoId !== videoId);
    setYoutubeSongs(remaining);
    if (remaining.length === 0) {
      setSelectedPackIds((selected) => selected.filter((id) => id !== youtubePackId));
    }
  };

  const saveYoutubePack = async () => {
    if (savingSongPack) return;
    setSongPackError('');
    if (!youtubePack || !youtubePackName.trim()) {
      setSongPackError('Informe um nome e adicione ao menos uma música antes de salvar o pacote.');
      return;
    }

    const savedPack: SongPack = {
      ...youtubePack,
      id: `youtube-custom-${crypto.randomUUID()}`,
      name: youtubePackName.trim(),
      description: `${youtubeSongs.length} músicas escolhidas pelo grupo; samples pelo player oficial do YouTube.`,
    };

    setSavingSongPack(true);
    try {
      await songPacks.save(savedPack);
      const updatedPacks = await songPacks.getPacks();
      setSavedSongPacks(updatedPacks);
      setSelectedPackIds((current) => [
        ...current.filter((id) => id !== youtubePackId),
        savedPack.id,
      ]);
      setYoutubeSongs([]);
      setYoutubePackName('');
    } catch (error) {
      setSongPackError(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar o pacote personalizado.',
      );
    } finally {
      setSavingSongPack(false);
    }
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
                {availablePacks.map((pack) => (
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
            <section aria-labelledby="youtube-pool-heading" className="lobby__youtube">
              <h3 id="youtube-pool-heading">Monte um pool com links do YouTube</h3>
              <p>
                Adicione links individuais e informe os dados da música. Playlists não são
                importadas nesta versão. Os pacotes predefinidos já têm links para as músicas;
                para carregar os samples, marque a opção abaixo. O player aparece automaticamente
                nas faixas vinculadas e exige conexão com a internet; ao carregar, o YouTube
                recebe uma conexão e pode tratar dados conforme suas políticas. Não é necessário
                entrar em uma conta nem usar uma chave de API.
              </p>
              <p>
                <a href="https://www.youtube.com/t/terms" rel="noopener noreferrer" target="_blank">
                  Termos do YouTube
                </a>
                {' · '}
                <a
                  href="https://policies.google.com/privacy"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Política de Privacidade do Google
                </a>
              </p>
              <p>{`Todas as amostras têm ${YOUTUBE_SAMPLE_DURATION_SECONDS} segundos; ajuste somente o início.`}</p>
              <div className="lobby__youtube-form">
                <label>
                  <span>Nome do pacote reutilizável</span>
                  <input
                    aria-label="Nome do pacote personalizado"
                    onChange={(event) => setYoutubePackName(event.target.value)}
                    value={youtubePackName}
                  />
                </label>
                <label>
                  <span>Título da música</span>
                  <input
                    aria-label="Título da música"
                    onChange={(event) => setYoutubeTitle(event.target.value)}
                    value={youtubeTitle}
                  />
                </label>
                <label>
                  <span>Compositor</span>
                  <input
                    aria-label="Compositor"
                    onChange={(event) => setYoutubeComposer(event.target.value)}
                    value={youtubeComposer}
                  />
                </label>
                <label>
                  <span>Link do YouTube</span>
                  <input
                    aria-label="Link do YouTube"
                    inputMode="url"
                    onChange={(event) => setYoutubeUrl(event.target.value)}
                    placeholder="https://youtu.be/..."
                    value={youtubeUrl}
                  />
                </label>
                <label>
                  <span>Início do trecho (segundos)</span>
                  <input
                    aria-label="Início do trecho (segundos)"
                    min="0"
                    onChange={(event) => setYoutubeStartSeconds(event.target.value)}
                    step="1"
                    type="number"
                    value={youtubeStartSeconds}
                  />
                </label>
                <label>
                  <span>Dificuldade</span>
                  <select
                    aria-label="Dificuldade da música"
                    onChange={(event) => setYoutubeDifficulty(parseSongDifficulty(event.target.value))}
                    value={youtubeDifficulty}
                  >
                    <option value="EASY">Fácil</option>
                    <option value="MEDIUM">Média</option>
                    <option value="HARD">Difícil</option>
                  </select>
                </label>
              </div>
              {youtubeError && (
                <p className="lobby__error" role="alert">
                  {youtubeError}
                </p>
              )}
              {songPackError && (
                <p className="lobby__error" role="alert">
                  {songPackError}
                </p>
              )}
              <button
                className="lobby__text-button"
                onClick={addYoutubeSong}
                type="button"
              >
                Adicionar música ao pool
              </button>
              <button
                className="lobby__text-button"
                disabled={!youtubePack || !youtubePackName.trim() || savingSongPack}
                onClick={() => void saveYoutubePack()}
                type="button"
              >
                {savingSongPack ? 'Salvando pacote...' : 'Salvar pacote reutilizável'}
              </button>
              {youtubeSongs.length > 0 && (
                <ul className="lobby__youtube-list">
                  {youtubeSongs.map((song) => (
                    <li key={song.id}>
                      <span>
                        <strong>{song.title}</strong>
                        <small>
                          {song.composer}
                          {' · Trecho: '}
                          {song.youtubeStartSeconds ?? 0}s
                          {'–'}
                          {(song.youtubeStartSeconds ?? 0) + YOUTUBE_SAMPLE_DURATION_SECONDS}s
                          {' (5s)'}
                        </small>
                      </span>
                      <button
                        aria-label={`Remover ${song.title} do pool`}
                        className="lobby__remove-team"
                        onClick={() => removeYoutubeSong(song.youtubeVideoId ?? '')}
                        type="button"
                      >
                        Remover
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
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
              <label className="lobby__sample-option">
                <input
                  aria-label="Samples do YouTube"
                  checked={youtubeSamplesEnabled}
                  onChange={(event) => setYoutubeSamplesEnabled(event.target.checked)}
                  type="checkbox"
                />
                <span>
                  Tocar sample de 5 segundos antes de cada música com link do YouTube
                </span>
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

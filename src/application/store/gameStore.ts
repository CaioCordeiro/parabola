import { createStore, type StoreApi } from 'zustand/vanilla';
import { GameSession } from '../../domain/GameSession';
import { Team } from '../../domain/Team';
import { GameConfig } from '../../domain/GameConfig';
import type { GameMode, SongPack } from '../../domain/types';
import {
  isGameSessionSnapshot,
  migrateGameSessionSnapshot,
  type GameSessionSnapshot,
} from '../../domain/snapshots';
import { LocalCatalogRepository } from '../../infrastructure/catalog/LocalCatalogRepository';

export const GAME_SESSION_STORAGE_KEY = 'parabola.game-session';

export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface CreateSessionOptions {
  id?: string;
  roomCode?: string;
  mode?: GameMode;
  config?: GameConfig;
}

export interface GameStoreState {
  session: GameSession | null;
  createSession(options?: CreateSessionOptions): void;
  configureSession(config: GameConfig): void;
  addTeam(team: Team): void;
  setupLobby(config: GameConfig, teams: Team[], packs: SongPack[]): void;
  startSession(packs: SongPack[]): void;
  startNextRound(): void;
  markGuessed(): void;
  markSkipped(): void;
  markUnknown(): void;
  tickTimer(deltaMs: number): boolean;
  endActiveRound(): void;
  toggleOutcome(cardId: string): void;
  commitRoundAndAdvance(): void;
  finishGame(): void;
  clearSession(): void;
}

function resolveLocalStorage(): StoragePort {
  const storage = globalThis.localStorage;
  if (!storage) {
    throw new Error('O armazenamento local não está disponível neste ambiente.');
  }
  return storage;
}

function refreshBundledSongCards(snapshot: GameSessionSnapshot): GameSessionSnapshot {
  const bundledCards = new Map(
    new LocalCatalogRepository()
      .getPacksSync()
      .flatMap((pack) => pack.cards.map((card) => [card.id, card] as const)),
  );
  const refreshCard = (card: GameSessionSnapshot['deck']['drawPile'][number]) => {
    const bundledCard = bundledCards.get(card.id);
    return bundledCard ? { ...bundledCard } : card;
  };

  return {
    ...snapshot,
    deck: {
      drawPile: snapshot.deck.drawPile.map(refreshCard),
      discardPile: snapshot.deck.discardPile.map(refreshCard),
    },
    rounds: snapshot.rounds.map((round) => ({
      ...round,
      currentCard: round.currentCard ? refreshCard(round.currentCard) : null,
      history: round.history.map((action) => ({
        ...action,
        card: refreshCard(action.card),
      })),
    })),
  };
}

function readSession(storage: StoragePort): GameSession | null {
  const serialized = storage.getItem(GAME_SESSION_STORAGE_KEY);
  if (serialized === null) return null;

  let refreshedSnapshot: GameSessionSnapshot;
  let session: GameSession;
  try {
    const storedSnapshot: unknown = JSON.parse(serialized);
    const snapshot = isGameSessionSnapshot(storedSnapshot)
      ? storedSnapshot
      : migrateGameSessionSnapshot(storedSnapshot);
    if (!snapshot) {
      throw new Error('O formato da partida salva é inválido.');
    }
    refreshedSnapshot = refreshBundledSongCards(snapshot);
    session = GameSession.fromSnapshot(refreshedSnapshot);
  } catch (cause) {
    throw new Error(
      'Não foi possível ler a partida salva. Limpe os dados locais para iniciar uma nova partida.',
      { cause },
    );
  }
  if (JSON.stringify(refreshedSnapshot) !== serialized) {
    storage.setItem(GAME_SESSION_STORAGE_KEY, JSON.stringify(refreshedSnapshot));
  }
  return session;
}

function serializeSession(session: GameSession): string {
  const snapshot: GameSessionSnapshot = session.toSnapshot();
  return JSON.stringify(snapshot);
}

export function createGameStore(
  storage: StoragePort = resolveLocalStorage(),
): StoreApi<GameStoreState> {
  const initialSession = readSession(storage);

  return createStore<GameStoreState>((set, get) => {
    const updateSession = <Result>(update: (session: GameSession) => Result): Result => {
      const current = get().session;
      if (!current) throw new Error('Não existe uma partida ativa.');

      const next = GameSession.fromSnapshot(current.toSnapshot());
      const result = update(next);
      storage.setItem(GAME_SESSION_STORAGE_KEY, serializeSession(next));
      set({ session: next });
      return result;
    };

    return {
      session: initialSession,
      createSession(options = {}) {
        if (get().session) {
          throw new Error('Encerre ou limpe a partida atual antes de criar outra.');
        }
        const session = new GameSession({
          id: options.id ?? globalThis.crypto.randomUUID(),
          roomCode: options.roomCode ?? '',
          mode: options.mode ?? 'PASS_AND_PLAY',
          config: options.config ?? new GameConfig(),
        });
        storage.setItem(GAME_SESSION_STORAGE_KEY, serializeSession(session));
        set({ session });
      },
      configureSession(config) {
        updateSession((session) => {
          if (session.status !== 'LOBBY') {
            throw new Error('As regras só podem ser alteradas no lobby.');
          }
          session.config = new GameConfig({
            roundDurationSec: config.roundDurationSec,
            targetScore: config.targetScore,
            maxSkipsPerRound: config.maxSkipsPerRound,
            selectedPackIds: [...config.selectedPackIds],
            difficulty: config.difficulty,
            youtubeSamplesEnabled: config.youtubeSamplesEnabled,
          });
        });
      },
      addTeam(team) {
        updateSession((session) => session.addTeam(Team.fromSnapshot(team.toSnapshot())));
      },
      setupLobby(config, teams, packs) {
        updateSession((session) => {
          if (session.status !== 'LOBBY') {
            throw new Error('A configuração da partida só pode ser concluída no lobby.');
          }
          if (session.teams.length > 0) {
            throw new Error('Remova as equipes atuais antes de configurar a partida novamente.');
          }
          session.config = new GameConfig({
            roundDurationSec: config.roundDurationSec,
            targetScore: config.targetScore,
            maxSkipsPerRound: config.maxSkipsPerRound,
            selectedPackIds: [...config.selectedPackIds],
            difficulty: config.difficulty,
            youtubeSamplesEnabled: config.youtubeSamplesEnabled,
          });
          session.teams = teams.map((team) => Team.fromSnapshot(team.toSnapshot()));
          session.startSession(packs);
        });
      },
      startSession(packs) {
        updateSession((session) => session.startSession(packs));
      },
      startNextRound() {
        updateSession((session) => {
          session.startNextRound();
        });
      },
      markGuessed() {
        updateSession((session) => {
          if (session.status !== 'IN_ROUND') {
            throw new Error('Não há rodada ativa para marcar uma resposta.');
          }
          const round = session.getCurrentRound();
          if (!round) throw new Error('Não há rodada ativa para marcar uma resposta.');
          round.markGuessed(session.deck);
        });
      },
      markSkipped() {
        updateSession((session) => {
          if (session.status !== 'IN_ROUND') {
            throw new Error('Não há rodada ativa para pular uma carta.');
          }
          const round = session.getCurrentRound();
          if (!round) throw new Error('Não há rodada ativa para pular uma carta.');
          round.markSkipped(session.deck);
        });
      },
      markUnknown() {
        updateSession((session) => {
          if (session.status !== 'IN_ROUND') {
            throw new Error('Não há rodada ativa para marcar uma música como desconhecida.');
          }
          const round = session.getCurrentRound();
          if (!round) throw new Error('Não há rodada ativa para marcar uma música como desconhecida.');
          round.markUnknown(session.deck);
        });
      },
      tickTimer(deltaMs) {
        return updateSession((session) => {
          if (session.status !== 'IN_ROUND') {
            throw new Error('O cronômetro só pode avançar durante uma rodada.');
          }
          const round = session.getCurrentRound();
          if (!round) throw new Error('Não há rodada ativa para avançar o cronômetro.');
          const expired = round.timer.tick(deltaMs);
          if (expired) session.endActiveRound();
          return expired;
        });
      },
      endActiveRound() {
        updateSession((session) => session.endActiveRound());
      },
      toggleOutcome(cardId) {
        updateSession((session) => {
          if (session.status !== 'ROUND_SUMMARY') {
            throw new Error('Os resultados só podem ser corrigidos no resumo da rodada.');
          }
          const round = session.getCurrentRound();
          if (!round) throw new Error('Não há resumo de rodada para corrigir.');
          round.toggleOutcome(cardId);
        });
      },
      commitRoundAndAdvance() {
        updateSession((session) => session.commitRoundAndAdvance());
      },
      finishGame() {
        updateSession((session) => session.finishGame());
      },
      clearSession() {
        storage.removeItem(GAME_SESSION_STORAGE_KEY);
        set({ session: null });
      },
    };
  });
}

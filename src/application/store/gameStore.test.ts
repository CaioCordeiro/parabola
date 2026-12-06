import { describe, expect, it } from 'vitest';
import { GameConfig } from '../../domain/GameConfig';
import { Player } from '../../domain/Player';
import { Team } from '../../domain/Team';
import type { SongCard, SongPack } from '../../domain/types';
import { createGameStore, type StoragePort } from './gameStore';

class MemoryStorage implements StoragePort {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

const pack: SongPack = {
  id: 'pack',
  name: 'Pacote de teste',
  description: 'Canções para testes',
  themeColor: 'green',
  isCustom: false,
  cards: ['one', 'two', 'three'].map(
    (id): SongCard => ({
      id,
      title: id,
      composer: 'Compositor teste',
      difficulty: 'EASY',
    }),
  ),
};

const setupStore = (storage: MemoryStorage) => {
  const store = createGameStore(storage);
  store.getState().createSession({
    id: 'test-session',
    config: new GameConfig({ selectedPackIds: ['pack'], roundDurationSec: 15 }),
  });
  store
    .getState()
    .addTeam(
      new Team({
        id: 'team-one',
        name: 'Time Um',
        color: 'green',
        players: [new Player({ id: 'player-one', name: 'Ana' })],
      }),
    );
  store
    .getState()
    .addTeam(
      new Team({
        id: 'team-two',
        name: 'Time Dois',
        color: 'orange',
        players: [new Player({ id: 'player-two', name: 'Bia' })],
      }),
    );
  store.getState().startSession([pack]);
  return store;
};

describe('game store', () => {
  it('creates a game and advances through round actions', () => {
    const store = setupStore(new MemoryStorage());

    expect(store.getState().session?.status).toBe('READY');
    store.getState().startNextRound();
    store.getState().markGuessed();
    store.getState().endActiveRound();

    expect(store.getState().session?.getCurrentRound()?.calculateRoundPoints()).toBe(1);
    store.getState().commitRoundAndAdvance();
    expect(store.getState().session?.teams[0].score).toBe(1);
    expect(store.getState().session?.status).toBe('READY');
  });

  it('updates configuration only while a session is in the lobby', () => {
    const storage = new MemoryStorage();
    const store = createGameStore(storage);
    store.getState().createSession({ id: 'configure-session' });
    store
      .getState()
      .configureSession(
        new GameConfig({
          selectedPackIds: ['pack'],
          roundDurationSec: 90,
          targetScore: 15,
        }),
      );

    expect(store.getState().session?.config.roundDurationSec).toBe(90);
    expect(store.getState().session?.config.targetScore).toBe(15);
  });

  it('moves an expired timer to the round summary atomically', () => {
    const store = setupStore(new MemoryStorage());
    store.getState().startNextRound();

    expect(store.getState().tickTimer(15_000)).toBe(true);
    expect(store.getState().session?.status).toBe('ROUND_SUMMARY');
    expect(store.getState().session?.getCurrentRound()?.timer.isRunning).toBe(false);
  });

  it('restores a running session with its domain behavior and deck state', () => {
    const storage = new MemoryStorage();
    const store = setupStore(storage);
    expect(JSON.parse(storage.getItem('parabola.game-session') ?? '{}').version).toBe(3);
    store.getState().startNextRound();
    store.getState().tickTimer(4_000);
    store.getState().markGuessed();
    const currentCardId = store.getState().session?.getCurrentRound()?.currentCard?.id;
    const remaining = store.getState().session?.getCurrentRound()?.timer.remainingMs;

    const restored = createGameStore(storage);
    const session = restored.getState().session;

    expect(session?.status).toBe('IN_ROUND');
    expect(session?.getCurrentRound()?.currentCard?.id).toBe(currentCardId);
    expect(session?.getCurrentRound()?.timer.remainingMs).toBe(remaining);
    expect(session?.getCurrentRound()?.calculateRoundPoints()).toBe(1);
    expect(session?.getActiveTeam().getCurrentHummer().name).toBe('Ana');

    restored.getState().endActiveRound();
    restored.getState().commitRoundAndAdvance();
    expect(restored.getState().session?.teams[0].score).toBe(1);
  });

  it('reports corrupt persisted data and supports explicitly clearing a session', () => {
    const storage = new MemoryStorage();
    storage.setItem('parabola.game-session', '{invalid');
    expect(() => createGameStore(storage)).toThrow(/não foi possível ler a partida salva/i);

    storage.removeItem('parabola.game-session');
    setupStore(storage);
    const savedSnapshot = JSON.parse(storage.getItem('parabola.game-session') ?? '{}');
    storage.setItem(
      'parabola.game-session',
      JSON.stringify({ ...savedSnapshot, version: 1 }),
    );
    expect(() => createGameStore(storage)).toThrow(/limpe os dados locais/i);

    storage.removeItem('parabola.game-session');
    const store = setupStore(storage);
    store.getState().clearSession();

    expect(store.getState().session).toBeNull();
    expect(storage.getItem('parabola.game-session')).toBeNull();
  });

  it('migrates version 2 saves without losing the active round', () => {
    const storage = new MemoryStorage();
    const store = setupStore(storage);
    store.getState().startNextRound();
    store.getState().markSkipped();
    const savedSnapshot = JSON.parse(storage.getItem('parabola.game-session') ?? '{}');
    storage.setItem(
      'parabola.game-session',
      JSON.stringify({ ...savedSnapshot, version: 2 }),
    );

    const restored = createGameStore(storage);

    expect(restored.getState().session?.status).toBe('IN_ROUND');
    expect(restored.getState().session?.getCurrentRound()?.skippedCards).toHaveLength(1);
    expect(restored.getState().session?.toSnapshot().version).toBe(3);
  });

  it('surfaces storage failures without pretending a session was saved', () => {
    const unavailableStorage: StoragePort = {
      getItem() {
        throw new Error('storage unavailable');
      },
      setItem() {
        throw new Error('storage unavailable');
      },
      removeItem() {
        throw new Error('storage unavailable');
      },
    };
    expect(() => createGameStore(unavailableStorage)).toThrow(/storage unavailable/i);

    const failingStore = createGameStore({
      getItem: () => null,
      setItem() {
        throw new Error('storage quota exceeded');
      },
      removeItem() {},
    });
    expect(() =>
      failingStore.getState().createSession({ id: 'not-saved' }),
    ).toThrow(/storage quota exceeded/i);
    expect(failingStore.getState().session).toBeNull();
  });
});

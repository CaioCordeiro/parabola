import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createGameStore, type StoragePort } from '../../application/store/gameStore';
import { GameConfig } from '../../domain/GameConfig';
import { Player } from '../../domain/Player';
import { Team } from '../../domain/Team';
import type { SongCard, SongPack } from '../../domain/types';
import ReadyScreen from './ReadyScreen';

class MemoryStorage implements StoragePort {
  getItem(): string | null {
    return null;
  }

  setItem(): void {}

  removeItem(): void {}
}

const pack: SongPack = {
  id: 'pack',
  name: 'Pacote de teste',
  description: 'Canções para testes',
  themeColor: 'green',
  isCustom: false,
  cards: ['one', 'two'].map(
    (id): SongCard => ({
      id,
      title: id,
      composer: 'Compositor teste',
      difficulty: 'EASY',
    }),
  ),
};

const readyStore = () => {
  const store = createGameStore(new MemoryStorage());
  store.getState().createSession({
    id: 'ready-session',
    config: new GameConfig({ selectedPackIds: ['pack'] }),
  });
  store.getState().addTeam(
    new Team({
      id: 'team-one',
      name: 'Caranguejos',
      color: 'green',
      players: [new Player({ id: 'player-one', name: 'Ana' })],
    }),
  );
  store.getState().addTeam(
    new Team({
      id: 'team-two',
      name: 'Siri',
      color: 'orange',
      players: [new Player({ id: 'player-two', name: 'Bia' })],
    }),
  );
  store.getState().startSession([pack]);
  return store;
};

describe('ReadyScreen', () => {
  it('identifies who should receive the phone and which team is up', () => {
    render(<ReadyScreen store={readyStore()} />);

    expect(screen.getByRole('heading', { name: /passe o celular para ana/i })).toBeVisible();
    expect(screen.getByText(/atenção, equipe caranguejos/i)).toBeVisible();
  });

  it('starts the round and notifies the app to show the round screen', () => {
    const store = readyStore();
    const onRoundStarted = vi.fn();
    render(<ReadyScreen onRoundStarted={onRoundStarted} store={store} />);

    fireEvent.click(screen.getByRole('button', { name: /começar rodada/i }));

    expect(store.getState().session?.status).toBe('IN_ROUND');
    expect(store.getState().session?.getCurrentRound()?.timer.isRunning).toBe(true);
    expect(onRoundStarted).toHaveBeenCalledOnce();
  });

  it('ends the game before another round begins', () => {
    const store = readyStore();
    const onGameEnded = vi.fn();
    render(<ReadyScreen onGameEnded={onGameEnded} store={store} />);

    fireEvent.click(screen.getByRole('button', { name: /encerrar partida/i }));

    expect(store.getState().session?.status).toBe('FINISHED');
    expect(onGameEnded).toHaveBeenCalledOnce();
  });
});

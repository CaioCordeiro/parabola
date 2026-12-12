import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GameConfig } from './domain/GameConfig';
import { Player } from './domain/Player';
import { Team } from './domain/Team';
import type { SongPack } from './domain/types';
import { createGameStore, type StoragePort } from './application/store/gameStore';
import App from './App';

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
  description: 'Músicas para testes',
  themeColor: 'green',
  isCustom: false,
  cards: [
    { id: 'song-one', title: 'Canção um', composer: 'Compositor', difficulty: 'EASY' },
    { id: 'song-two', title: 'Canção dois', composer: 'Compositor', difficulty: 'EASY' },
  ],
};

describe('App', () => {
  it('shows the ParabóLá welcome screen', () => {
    render(<App store={createGameStore(new MemoryStorage())} />);

    expect(
      screen.getByRole('heading', { name: /parabólá/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /começar a jogar/i })).toBeVisible();
  });

  it('opens the lobby when the primary action is selected', () => {
    render(<App store={createGameStore(new MemoryStorage())} />);

    fireEvent.click(screen.getByRole('button', { name: /começar a jogar/i }));

    expect(screen.getByRole('heading', { name: /configurar partida/i })).toBeVisible();
  });

  it('returns to the saved active round after the app is recreated', () => {
    const storage = new MemoryStorage();
    const firstStore = createGameStore(storage);
    firstStore.getState().createSession({
      id: 'saved-game',
      config: new GameConfig({ selectedPackIds: ['pack'], roundDurationSec: 60 }),
    });
    firstStore.getState().addTeam(
      new Team({
        id: 'team-one',
        name: 'Time Um',
        color: 'green',
        players: [new Player({ id: 'player-one', name: 'Ana' })],
      }),
    );
    firstStore.getState().addTeam(
      new Team({
        id: 'team-two',
        name: 'Time Dois',
        color: 'orange',
        players: [new Player({ id: 'player-two', name: 'Bia' })],
      }),
    );
    firstStore.getState().startSession([pack]);
    firstStore.getState().startNextRound();

    const reloadedStore = createGameStore(storage);
    render(<App store={reloadedStore} />);

    expect(screen.getByRole('heading', { name: /canção/i })).toBeVisible();
    expect(screen.getByRole('button', { name: /acertou/i })).toBeEnabled();
    expect(screen.queryByRole('button', { name: /começar a jogar/i })).not.toBeInTheDocument();
  });
});

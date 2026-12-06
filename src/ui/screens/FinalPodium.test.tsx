import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createGameStore, type StoragePort } from '../../application/store/gameStore';
import { GameConfig } from '../../domain/GameConfig';
import { Player } from '../../domain/Player';
import { Team } from '../../domain/Team';
import type { SongCard, SongPack } from '../../domain/types';
import FinalPodium from './FinalPodium';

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
      title: `Canção ${id}`,
      composer: 'Compositor teste',
      difficulty: 'EASY',
    }),
  ),
};

const finishedStore = (tie = false, markUnknown = false) => {
  const store = createGameStore(new MemoryStorage());
  store.getState().createSession({
    id: 'finished-session',
    config: new GameConfig({ selectedPackIds: ['pack'], targetScore: 1 }),
  });
  store.getState().setupLobby(
    new GameConfig({ selectedPackIds: ['pack'], targetScore: 1 }),
    [
      new Team({
        id: 'team-one',
        name: 'Caranguejos',
        color: 'green',
        players: [new Player({ id: 'player-one', name: 'Ana' })],
      }),
      new Team({
        id: 'team-two',
        name: 'Siri',
        color: 'orange',
        players: [new Player({ id: 'player-two', name: 'Bia' })],
      }),
    ],
    [pack],
  );
  store.getState().startNextRound();
  store.getState().markGuessed();
  if (markUnknown) store.getState().markUnknown();
  store.getState().endActiveRound();
  store.getState().commitRoundAndAdvance();
  store.getState().startNextRound();
  if (tie) store.getState().markGuessed();
  store.getState().endActiveRound();
  store.getState().commitRoundAndAdvance();
  return store;
};

describe('FinalPodium', () => {
  it('shows final standings and team statistics', () => {
    const store = finishedStore();
    render(<FinalPodium store={store} />);

    expect(screen.getByRole('heading', { name: /partida encerrada/i })).toBeVisible();
    expect(screen.getByText(/campeões?: caranguejos/i)).toBeVisible();
    const standings = screen.getByRole('list', { name: /classificação final/i });
    expect(within(standings).getAllByRole('listitem')[0]).toHaveTextContent(
      /1º.*caranguejos.*1 ponto/i,
    );
    expect(screen.getByText('1 acerto · 0 puladas · 0 não conhecidas')).toBeVisible();
    expect(screen.getByText('0 acertos · 0 puladas · 0 não conhecidas')).toBeVisible();
  });

  it('announces a tie and assigns the same place to tied teams', () => {
    render(<FinalPodium store={finishedStore(true)} />);

    expect(screen.getByText(/empate entre caranguejos e siri/i)).toBeVisible();
    const standings = screen.getByRole('list', { name: /classificação final/i });
    expect(within(standings).getAllByLabelText('1º lugar')).toHaveLength(2);
  });

  it('includes unknown songs in the team statistics', () => {
    render(<FinalPodium store={finishedStore(false, true)} />);

    expect(screen.getByText('1 acerto · 0 puladas · 1 não conhecida')).toBeVisible();
  });

  it('clears the completed session before starting a new game', () => {
    const store = finishedStore();
    const onNewGame = vi.fn();
    render(<FinalPodium onNewGame={onNewGame} store={store} />);

    fireEvent.click(screen.getByRole('button', { name: /jogar outra partida/i }));

    expect(store.getState().session).toBeNull();
    expect(onNewGame).toHaveBeenCalledOnce();
  });
});

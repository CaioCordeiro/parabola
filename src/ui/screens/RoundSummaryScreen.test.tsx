import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createGameStore, type StoragePort } from '../../application/store/gameStore';
import { GameConfig } from '../../domain/GameConfig';
import { Player } from '../../domain/Player';
import { Team } from '../../domain/Team';
import type { SongCard, SongPack } from '../../domain/types';
import RoundSummaryScreen from './RoundSummaryScreen';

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
  cards: ['one', 'two', 'three', 'four'].map(
    (id): SongCard => ({
      id,
      title: `Canção ${id}`,
      composer: 'Compositor teste',
      difficulty: 'EASY',
    }),
  ),
};

const summaryStore = () => {
  const store = createGameStore(new MemoryStorage());
  store.getState().createSession({
    id: 'summary-session',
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
  store.getState().markSkipped();
  store.getState().markUnknown();
  store.getState().endActiveRound();
  return store;
};

describe('RoundSummaryScreen', () => {
  it('lists guessed, skipped, and unknown cards and recalculates points when corrected', () => {
    const store = summaryStore();
    render(<RoundSummaryScreen store={store} />);

    expect(screen.getByRole('heading', { name: /resumo da rodada/i })).toBeVisible();
    expect(screen.getByText('1 acerto')).toBeVisible();
    expect(screen.getByText('1 pulada')).toBeVisible();
    expect(screen.getByText('1 não conhecida')).toBeVisible();
    const unknownTitle = store.getState().session?.getCurrentRound()?.unknownCards[0].title;
    fireEvent.click(
      screen.getByRole('button', { name: `Marcar como acerto: ${unknownTitle}` }),
    );

    expect(screen.getByText('2 acertos')).toBeVisible();
    expect(screen.getByText('1 pulada')).toBeVisible();
    expect(screen.getByText('0 não conhecidas')).toBeVisible();
    expect(store.getState().session?.getCurrentRound()?.calculateRoundPoints()).toBe(2.5);
  });

  it('commits corrected points once and continues to the next team', () => {
    const store = summaryStore();
    const onContinue = vi.fn();
    render(<RoundSummaryScreen onContinue={onContinue} store={store} />);

    fireEvent.click(screen.getByRole('button', { name: /confirmar pontos/i }));

    expect(store.getState().session?.teams[0].score).toBe(1.5);
    expect(store.getState().session?.status).toBe('READY');
    expect(store.getState().session?.currentTeamIndex).toBe(1);
    expect(onContinue).toHaveBeenCalledOnce();
  });

  it('routes to the finished state after the full target-score cycle', () => {
    const store = summaryStore();
    store.getState().commitRoundAndAdvance();
    store.getState().startNextRound();
    store.getState().endActiveRound();
    const onFinished = vi.fn();
    render(<RoundSummaryScreen onFinished={onFinished} store={store} />);

    fireEvent.click(screen.getByRole('button', { name: /confirmar pontos/i }));

    expect(store.getState().session?.status).toBe('FINISHED');
    expect(onFinished).toHaveBeenCalledOnce();
  });

  it('ends the game from the summary after committing that round score', () => {
    const store = summaryStore();
    const onFinished = vi.fn();
    render(<RoundSummaryScreen onFinished={onFinished} store={store} />);

    fireEvent.click(screen.getByRole('button', { name: /encerrar partida/i }));

    expect(store.getState().session?.status).toBe('FINISHED');
    expect(store.getState().session?.teams[0].score).toBe(1.5);
    expect(onFinished).toHaveBeenCalledOnce();
  });
});

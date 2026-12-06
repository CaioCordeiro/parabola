import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGameStore, type StoragePort } from '../../application/store/gameStore';
import { GameConfig } from '../../domain/GameConfig';
import { Player } from '../../domain/Player';
import { Team } from '../../domain/Team';
import type { SongCard, SongPack } from '../../domain/types';
import RoundScreen from './RoundScreen';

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
  cards: ['one', 'two', 'three'].map(
    (id): SongCard => ({
      id,
      title: `Canção ${id}`,
      composer: 'Compositor teste',
      difficulty: 'EASY',
    }),
  ),
};

const activeRoundStore = (maxSkipsPerRound = 1) => {
  const store = createGameStore(new MemoryStorage());
  store.getState().createSession({
    id: 'round-session',
    config: new GameConfig({
      selectedPackIds: ['pack'],
      roundDurationSec: 15,
      maxSkipsPerRound,
    }),
  });
  store.getState().setupLobby(
    new GameConfig({
      selectedPackIds: ['pack'],
      roundDurationSec: 15,
      maxSkipsPerRound,
    }),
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
  return store;
};

afterEach(() => vi.useRealTimers());

describe('RoundScreen', () => {
  it('shows the active song and marks it guessed before drawing the next one', () => {
    const store = activeRoundStore();
    const initialCardId = store.getState().session?.getCurrentRound()?.currentCard?.id;
    render(<RoundScreen store={store} />);

    expect(screen.getByRole('heading', { name: /canção/i })).toBeVisible();
    expect(screen.getByText('Compositor teste')).toBeVisible();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText(/pop|2000s|fácil/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /acertou/i }));

    expect(store.getState().session?.getCurrentRound()?.history[0].outcome).toBe('GUESSED');
    expect(store.getState().session?.getCurrentRound()?.currentCard?.id).not.toBe(initialCardId);
  });

  it('enforces the skip limit while keeping guess action available', () => {
    const store = activeRoundStore(1);
    render(<RoundScreen store={store} />);
    const skipButton = screen.getByRole('button', { name: /pular/i });

    expect(skipButton).toBeEnabled();
    fireEvent.click(skipButton);

    expect(store.getState().session?.getCurrentRound()?.history[0].outcome).toBe('SKIPPED');
    expect(skipButton).toBeDisabled();
    expect(screen.getByRole('button', { name: /acertou/i })).toBeEnabled();
  });

  it('records an unknown song and draws the next one', () => {
    const store = activeRoundStore();
    const initialCard = store.getState().session?.getCurrentRound()?.currentCard;
    render(<RoundScreen store={store} />);

    fireEvent.click(screen.getByRole('button', { name: /não conheço/i }));

    const round = store.getState().session?.getCurrentRound();
    expect(round?.history[0]).toMatchObject({ card: initialCard, outcome: 'UNKNOWN' });
    expect(round?.currentCard?.id).not.toBe(initialCard?.id);
  });

  it('loads the official YouTube player only after the user requests a sample', () => {
    const store = activeRoundStore();
    const round = store.getState().session?.getCurrentRound();
    if (!round?.currentCard) throw new Error('Test round did not draw a card.');
    round.currentCard.youtubeVideoId = 'dQw4w9WgXcQ';
    render(<RoundScreen store={store} />);

    expect(screen.queryByTitle(/youtube/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /carregar amostra do youtube/i }));

    expect(screen.getByTitle(/youtube/i)).toHaveAttribute(
      'src',
      expect.stringMatching(/^https:\/\/www\.youtube\.com\/embed\/dQw4w9WgXcQ\?/),
    );
    expect(screen.getByRole('button', { name: /fechar player do youtube/i })).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: /fechar player do youtube/i }));
    expect(screen.queryByTitle(/youtube/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /acertou/i }));
    expect(screen.queryByTitle(/youtube/i)).not.toBeInTheDocument();
  });

  it('updates the visible countdown as time passes', () => {
    vi.useFakeTimers();
    render(<RoundScreen store={activeRoundStore()} />);

    expect(screen.getByLabelText(/tempo restante/i)).toHaveTextContent('00:15');
    act(() => vi.advanceTimersByTime(2_000));
    expect(screen.getByLabelText(/tempo restante/i)).toHaveTextContent('00:13');
  });

  it('ends the round and notifies the app when the timer expires', () => {
    vi.useFakeTimers();
    const store = activeRoundStore();
    const onRoundEnded = vi.fn();
    render(<RoundScreen onRoundEnded={onRoundEnded} store={store} />);

    act(() => vi.advanceTimersByTime(15_000));

    expect(store.getState().session?.status).toBe('ROUND_SUMMARY');
    expect(onRoundEnded).toHaveBeenCalledOnce();
  });
});

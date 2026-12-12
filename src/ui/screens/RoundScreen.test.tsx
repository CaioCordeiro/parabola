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

const activeRoundStore = (
  maxSkipsPerRound = 1,
  youtubeSamplesEnabled = false,
  withYouTubeSample = false,
) => {
  const store = createGameStore(new MemoryStorage());
  store.getState().createSession({
    id: 'round-session',
    config: new GameConfig({
      selectedPackIds: ['pack'],
      roundDurationSec: 15,
      maxSkipsPerRound,
      youtubeSamplesEnabled,
    }),
  });
  store.getState().setupLobby(
    new GameConfig({
      selectedPackIds: ['pack'],
      roundDurationSec: 15,
      maxSkipsPerRound,
      youtubeSamplesEnabled,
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
    [
      withYouTubeSample
        ? {
            ...pack,
            cards: pack.cards.map((card) => ({
              ...card,
              youtubeVideoId: 'dQw4w9WgXcQ',
              youtubeStartSeconds: 35,
            })),
          }
        : pack,
    ],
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

  it('allows unknown songs without consuming the skip limit', () => {
    const store = activeRoundStore();
    const initialCard = store.getState().session?.getCurrentRound()?.currentCard;
    render(<RoundScreen store={store} />);

    fireEvent.click(screen.getByRole('button', { name: /pular/i }));
    expect(screen.getByRole('button', { name: /pular/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /não conheço/i })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: /não conheço/i }));

    const round = store.getState().session?.getCurrentRound();
    expect(round?.history).toHaveLength(2);
    expect(round?.history[1].outcome).toBe('UNKNOWN');
    expect(round?.currentCard?.id).not.toBe(initialCard?.id);
  });

  it('ends the game from an active round and commits its score', () => {
    const store = activeRoundStore();
    store.getState().markGuessed();
    const onGameEnded = vi.fn();
    render(<RoundScreen onGameEnded={onGameEnded} store={store} />);

    fireEvent.click(screen.getByRole('button', { name: /encerrar partida/i }));

    expect(store.getState().session?.status).toBe('FINISHED');
    expect(store.getState().session?.teams[0].score).toBe(1);
    expect(onGameEnded).toHaveBeenCalledOnce();
  });

  it('shows and auto-plays a 5-second YouTube sample during an opted-in round', () => {
    const store = activeRoundStore(1, true, true);
    render(<RoundScreen store={store} />);

    expect(screen.getByTitle(/sample de 5 segundos do youtube/i)).toHaveAttribute(
      'src',
      expect.stringMatching(/^https:\/\/www\.youtube\.com\/embed\/dQw4w9WgXcQ\?/),
    );
    const playerUrl = new URL(
      screen.getByTitle(/sample de 5 segundos do youtube/i).getAttribute('src') ?? '',
    );
    expect(playerUrl.searchParams.get('start')).toBe('35');
    expect(playerUrl.searchParams.get('end')).toBe('40');
    expect(playerUrl.searchParams.get('autoplay')).toBe('1');
    expect(screen.getByText(/sample de 5 segundos/i)).toBeVisible();
    expect(screen.getByRole('heading', { name: /canção/i })).toBeVisible();
    expect(screen.getByText('Compositor teste')).toBeVisible();
    expect(screen.getByTitle(/sample de 5 segundos do youtube/i)).toHaveAttribute(
      'allow',
      expect.stringContaining('autoplay'),
    );
    fireEvent.click(screen.getByRole('button', { name: /acertou/i }));
    expect(screen.getByTitle(/sample de 5 segundos do youtube/i)).toHaveAttribute(
      'src',
      expect.stringMatching(/^https:\/\/www\.youtube\.com\/embed\/dQw4w9WgXcQ\?/),
    );
  });

  it('does not load a YouTube player when samples were not enabled for the game', () => {
    const store = activeRoundStore(1, false, true);
    render(<RoundScreen store={store} />);

    expect(screen.queryByTitle(/youtube/i)).not.toBeInTheDocument();
  });

  it('explains when an opted-in song has no YouTube video linked', () => {
    render(<RoundScreen store={activeRoundStore(1, true)} />);

    expect(screen.queryByTitle(/youtube/i)).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      /esta música não tem vídeo do youtube vinculado/i,
    );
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

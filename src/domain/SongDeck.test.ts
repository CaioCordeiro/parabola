import { describe, expect, it, vi } from 'vitest';
import { SongDeck } from './SongDeck';
import type { SongCard, SongPack } from './types';

const card = (id: string, difficulty: SongCard['difficulty'] = 'EASY'): SongCard => ({
  id,
  title: `Canção ${id}`,
  artist: 'Artista',
  decade: '1990',
  genre: 'Pop',
  difficulty,
});

const pack = (...cards: SongCard[]): SongPack => ({
  id: 'pack',
  name: 'Pacote',
  description: 'Pacote de teste',
  themeColor: 'green',
  isCustom: false,
  cards,
});

describe('SongDeck', () => {
  it('filters by difficulty and removes duplicate card IDs', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const deck = new SongDeck();
    deck.loadPacks([pack(card('easy'), card('hard', 'HARD')), pack(card('easy'))], 'EASY');

    expect(deck.remainingCount()).toBe(1);
    expect(deck.draw().id).toBe('easy');
    vi.restoreAllMocks();
  });

  it('reshuffles discarded cards when the draw pile runs out', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const deck = new SongDeck();
    deck.loadPacks([pack(card('one'), card('two'))]);

    const dealt = [deck.draw(), deck.draw()];
    const reshuffled = deck.draw();

    expect(new Set(dealt.map(({ id }) => id)).size).toBe(2);
    expect(dealt.map(({ id }) => id)).toContain(reshuffled.id);
    vi.restoreAllMocks();
  });

  it('reports an empty deck instead of returning an invalid card', () => {
    const deck = new SongDeck();
    deck.loadPacks([]);

    expect(() => deck.draw()).toThrow(/não possui cartas disponíveis/i);
  });
});

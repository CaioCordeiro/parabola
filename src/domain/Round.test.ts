import { describe, expect, it } from 'vitest';
import { Round } from './Round';
import { SongDeck } from './SongDeck';
import type { SongCard, SongPack } from './types';

const cards: SongCard[] = ['one', 'two', 'three'].map((id) => ({
  id,
  title: id,
  composer: 'Compositor teste',
  difficulty: 'EASY',
}));
const deck = () => {
  const songDeck = new SongDeck();
  const pack: SongPack = {
    id: 'pack',
    name: 'Pacote',
    description: 'Teste',
    themeColor: 'green',
    isCustom: false,
    cards,
  };
  songDeck.loadPacks([pack]);
  return songDeck;
};

describe('Round', () => {
  it('records guesses and skips, adds half a point for skips, and enforces the skip limit', () => {
    const round = new Round({
      roundNumber: 1,
      activeTeamId: 'team',
      hummerId: 'player',
      durationSec: 60,
      maxSkips: 1,
    });
    const songDeck = deck();
    round.drawNextCard(songDeck);
    round.markGuessed(songDeck);
    round.markSkipped(songDeck);

    expect(round.guessedCards).toHaveLength(1);
    expect(round.skippedCards).toHaveLength(1);
    expect(round.canSkip()).toBe(false);
    expect(round.calculateRoundPoints()).toBe(1.5);
    expect(() => round.markSkipped(songDeck)).toThrow(/limite de pulos/i);
  });

  it('allows unknown songs without using the skip limit and awards no points for them', () => {
    const round = new Round({
      roundNumber: 1,
      activeTeamId: 'team',
      hummerId: 'player',
      durationSec: 60,
      maxSkips: 1,
    });
    const songDeck = deck();
    round.drawNextCard(songDeck);
    round.markSkipped(songDeck);
    round.markUnknown(songDeck);

    expect(round.unknownCards).toHaveLength(1);
    expect(round.skippedCards).toHaveLength(1);
    expect(round.canSkip()).toBe(false);
    expect(round.calculateRoundPoints()).toBe(0.5);
    expect(() => round.markSkipped(songDeck)).toThrow(/limite de pulos/i);
  });

  it('allows unlimited skips when configured and recalculates scoring after corrections', () => {
    const round = new Round({
      roundNumber: 1,
      activeTeamId: 'team',
      hummerId: 'player',
      durationSec: 60,
      maxSkips: -1,
    });
    const songDeck = deck();
    round.drawNextCard(songDeck);
    const guessed = round.currentCard!;
    round.markGuessed(songDeck);
    const skipped = round.currentCard!;
    round.markSkipped(songDeck);

    expect(round.canSkip()).toBe(true);
    expect(round.calculateRoundPoints()).toBe(1.5);
    round.toggleOutcome(skipped.id);
    expect(round.calculateRoundPoints()).toBe(2);
    round.toggleOutcome(guessed.id);
    expect(round.calculateRoundPoints()).toBe(1.5);
    round.toggleOutcome('unknown');
    expect(round.calculateRoundPoints()).toBe(1.5);
  });

  it('requires an active card before recording a result', () => {
    const round = new Round({
      roundNumber: 1,
      activeTeamId: 'team',
      hummerId: 'player',
      durationSec: 60,
      maxSkips: 3,
    });

    expect(() => round.markGuessed(deck())).toThrow(/nenhuma carta ativa/i);
    expect(() => round.markSkipped(deck())).toThrow(/nenhuma carta ativa/i);
    expect(() => round.markUnknown(deck())).toThrow(/nenhuma carta ativa/i);
  });
});

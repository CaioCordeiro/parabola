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
  it('records guesses and skips and enforces the skip limit', () => {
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
    expect(() => round.markSkipped(songDeck)).toThrow(/limite de pulos/i);
  });

  it('records an unknown song separately while counting it toward the skip limit', () => {
    const round = new Round({
      roundNumber: 1,
      activeTeamId: 'team',
      hummerId: 'player',
      durationSec: 60,
      maxSkips: 1,
    });
    const songDeck = deck();
    round.drawNextCard(songDeck);
    const unknown = round.currentCard!;

    round.markUnknown(songDeck);

    expect(round.unknownCards).toEqual([unknown]);
    expect(round.skippedCards).toHaveLength(0);
    expect(round.canSkip()).toBe(false);
    expect(() => round.markSkipped(songDeck)).toThrow(/limite de pulos/i);
  });

  it('allows unlimited skips and corrects outcomes in the summary', () => {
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
    expect(round.calculateRoundPoints()).toBe(1);
    round.toggleOutcome(skipped.id);
    expect(round.calculateRoundPoints()).toBe(2);
    round.toggleOutcome(guessed.id);
    expect(round.calculateRoundPoints()).toBe(1);
    round.toggleOutcome('unknown');
    expect(round.calculateRoundPoints()).toBe(1);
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

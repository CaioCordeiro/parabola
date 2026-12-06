import { describe, expect, it } from 'vitest';
import { GameConfig } from './GameConfig';
import { GameSession } from './GameSession';
import { isGameSessionSnapshot } from './snapshots';

function snapshotWithCard(videoId?: unknown) {
  const session = new GameSession({
    id: 'session',
    roomCode: '',
    mode: 'PASS_AND_PLAY',
    config: new GameConfig(),
  });
  const snapshot = session.toSnapshot();
  const card: Record<string, unknown> = {
    id: 'song-one',
    title: 'Canção teste',
    composer: 'Compositor teste',
    difficulty: 'MEDIUM',
  };
  if (videoId !== undefined) card.youtubeVideoId = videoId;

  return {
    ...snapshot,
    deck: { ...snapshot.deck, drawPile: [card] },
  };
}

describe('isGameSessionSnapshot', () => {
  it('accepts a valid YouTube ID and older cards without the optional ID', () => {
    expect(isGameSessionSnapshot(snapshotWithCard('dQw4w9WgXcQ'))).toBe(true);
    expect(isGameSessionSnapshot(snapshotWithCard())).toBe(true);
  });

  it('rejects malformed YouTube IDs in persisted cards', () => {
    expect(isGameSessionSnapshot(snapshotWithCard('invalid'))).toBe(false);
  });
});

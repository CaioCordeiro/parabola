import { describe, expect, it } from 'vitest';
import { GameConfig } from './GameConfig';
import { GameSession } from './GameSession';
import { isGameSessionSnapshot } from './snapshots';

function snapshotWithCard(videoId?: unknown, startSeconds?: unknown) {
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
  if (startSeconds !== undefined) card.youtubeStartSeconds = startSeconds;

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

  it('rejects invalid YouTube start times in persisted cards', () => {
    expect(isGameSessionSnapshot(snapshotWithCard('dQw4w9WgXcQ', -1))).toBe(false);
    expect(isGameSessionSnapshot(snapshotWithCard(undefined, 10))).toBe(false);
  });

  it('keeps old saves valid when the optional YouTube sample setting is absent', () => {
    const snapshot = new GameSession({
      id: 'legacy',
      roomCode: '',
      mode: 'PASS_AND_PLAY',
    }).toSnapshot();
    const { youtubeSamplesEnabled: _legacySetting, ...legacyConfig } = snapshot.config;
    const legacySnapshot = { ...snapshot, config: legacyConfig };

    expect(isGameSessionSnapshot(legacySnapshot)).toBe(true);
    expect(GameSession.fromSnapshot(legacySnapshot).config.youtubeSamplesEnabled).toBe(false);
  });
});

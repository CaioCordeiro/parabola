import { describe, expect, it } from 'vitest';
import { Player } from './Player';

describe('Player', () => {
  it('uses the default avatar, role, host flag, and connection state', () => {
    const player = new Player({ id: 'player', name: 'Ana' });

    expect(player.avatar).toBe('crab');
    expect(player.role).toBe('GUESSER');
    expect(player.isHost).toBe(false);
    expect(player.isConnected).toBe(true);
  });

  it('preserves player state across a snapshot', () => {
    const player = new Player({
      id: 'host',
      name: 'Bia',
      avatar: 'octopus',
      isHost: true,
      role: 'HUMMER',
      isConnected: false,
    });

    expect(Player.fromSnapshot(player.toSnapshot())).toEqual(player);
  });
});

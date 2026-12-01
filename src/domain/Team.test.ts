import { describe, expect, it } from 'vitest';
import { Player } from './Player';
import { Team } from './Team';

describe('Team', () => {
  it('rotates hummer fairly through its players', () => {
    const first = new Player({ id: 'p1', name: 'Ana' });
    const second = new Player({ id: 'p2', name: 'Bia' });
    const team = new Team({ id: 't1', name: 'Caranguejos', color: 'green', players: [first, second] });

    expect(team.getCurrentHummer()).toBe(first);
    expect(team.advanceHummer()).toBe(second);
    expect(team.advanceHummer()).toBe(first);
  });

  it('rejects asking for a hummer when the team has no players', () => {
    const team = new Team({ id: 't1', name: 'Vazia', color: 'green' });

    expect(() => team.getCurrentHummer()).toThrow(/não possui jogadores/i);
  });

  it('adds points without allowing the score to fall below zero', () => {
    const team = new Team({ id: 't1', name: 'Time', color: 'green' });

    team.addPoints(4);
    team.addPoints(-7);

    expect(team.score).toBe(0);
  });
});

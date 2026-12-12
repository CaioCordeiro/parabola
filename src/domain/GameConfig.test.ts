import { describe, expect, it } from 'vitest';
import { GameConfig } from './GameConfig';

describe('GameConfig', () => {
  it('uses the documented defaults', () => {
    const config = new GameConfig();

    expect(config.roundDurationSec).toBe(60);
    expect(config.targetScore).toBe(20);
    expect(config.maxSkipsPerRound).toBe(4);
    expect(config.youtubeSamplesEnabled).toBe(false);
    expect(config.difficulty).toBe('ALL');
    expect(config).not.toHaveProperty('allowMelodyPreview');
    expect(config.selectedPackIds).toEqual([]);
  });

  it('can enable YouTube samples for a game', () => {
    expect(new GameConfig({ youtubeSamplesEnabled: true }).youtubeSamplesEnabled).toBe(true);
  });

  it('requires a valid duration, target score, skip limit, and at least one pack', () => {
    expect(() => new GameConfig({ selectedPackIds: ['pack'] }).validate()).not.toThrow();
    expect(() => new GameConfig().validate()).toThrow(/selecione pelo menos um pacote/i);
    expect(() =>
      new GameConfig({ selectedPackIds: ['pack'], roundDurationSec: 14 }).validate(),
    ).toThrow(/pelo menos 15 segundos/i);
    expect(() =>
      new GameConfig({ selectedPackIds: ['pack'], targetScore: 0 }).validate(),
    ).toThrow(/maior que zero/i);
    expect(() =>
      new GameConfig({ selectedPackIds: ['pack'], maxSkipsPerRound: -2 }).validate(),
    ).toThrow(/limite de pulos/i);
  });
});

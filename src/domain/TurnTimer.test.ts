import { describe, expect, it } from 'vitest';
import { TurnTimer } from './TurnTimer';

describe('TurnTimer', () => {
  it('only counts down while running and reports expiry once', () => {
    const timer = new TurnTimer(15);

    expect(timer.tick(1_000)).toBe(false);
    timer.start();
    expect(timer.tick(10_000)).toBe(false);
    expect(timer.remainingMs).toBe(5_000);
    expect(timer.tick(5_000)).toBe(true);
    expect(timer.isRunning).toBe(false);
    expect(timer.tick(1_000)).toBe(false);
  });

  it('pauses and resets to its original duration', () => {
    const timer = new TurnTimer(15);
    timer.start();
    timer.tick(4_000);
    timer.pause();

    expect(timer.tick(4_000)).toBe(false);
    expect(timer.remainingMs).toBe(11_000);
    timer.reset();
    expect(timer.remainingMs).toBe(15_000);
    expect(timer.isRunning).toBe(false);
  });

  it('rejects invalid durations and negative tick intervals', () => {
    expect(() => new TurnTimer(0)).toThrow(/duração deve ser positiva/i);
    const timer = new TurnTimer(15);
    timer.start();

    expect(() => timer.tick(-1)).toThrow(/intervalo não pode ser negativo/i);
  });
});

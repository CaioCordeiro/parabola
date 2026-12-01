export interface TurnTimerSnapshot {
  durationSec: number;
  remainingMs: number;
  isRunning: boolean;
}

export class TurnTimer {
  readonly durationSec: number;
  remainingMs: number;
  isRunning = false;

  constructor(durationSec: number) {
    if (!Number.isFinite(durationSec) || durationSec <= 0) {
      throw new Error('A duração deve ser positiva.');
    }
    this.durationSec = durationSec;
    this.remainingMs = durationSec * 1000;
  }

  start(): void {
    if (this.remainingMs > 0) this.isRunning = true;
  }

  pause(): void {
    this.isRunning = false;
  }

  reset(): void {
    this.remainingMs = this.durationSec * 1000;
    this.isRunning = false;
  }

  tick(deltaMs: number): boolean {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new Error('O intervalo não pode ser negativo ou inválido.');
    }
    if (!this.isRunning) return false;
    this.remainingMs = Math.max(0, this.remainingMs - deltaMs);
    if (this.remainingMs === 0) {
      this.isRunning = false;
      return true;
    }
    return false;
  }

  toSnapshot(): TurnTimerSnapshot {
    return {
      durationSec: this.durationSec,
      remainingMs: this.remainingMs,
      isRunning: this.isRunning,
    };
  }

  static fromSnapshot(snapshot: TurnTimerSnapshot): TurnTimer {
    const timer = new TurnTimer(snapshot.durationSec);
    timer.remainingMs = snapshot.remainingMs;
    timer.isRunning = snapshot.isRunning;
    return timer;
  }
}

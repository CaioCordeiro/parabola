import { TurnTimer } from './TurnTimer';
import { SongDeck } from './SongDeck';
import type { RoundSnapshot } from './snapshots';
import type { SongCard } from './types';

export type RoundActionRecord = {
  card: SongCard;
  outcome: 'GUESSED' | 'SKIPPED' | 'UNKNOWN';
};

export class Round {
  readonly roundNumber: number;
  readonly activeTeamId: string;
  readonly hummerId: string;
  readonly maxSkips: number;
  readonly timer: TurnTimer;
  currentCard: SongCard | null = null;
  history: RoundActionRecord[] = [];

  constructor(params: {
    roundNumber: number;
    activeTeamId: string;
    hummerId: string;
    durationSec: number;
    maxSkips: number;
  }) {
    if (!Number.isInteger(params.roundNumber) || params.roundNumber < 1) {
      throw new Error('O número da rodada deve ser positivo.');
    }
    if (!Number.isInteger(params.maxSkips) || params.maxSkips < -1) {
      throw new Error('O limite de pulos deve ser zero ou maior, ou -1 para ilimitado.');
    }
    this.roundNumber = params.roundNumber;
    this.activeTeamId = params.activeTeamId;
    this.hummerId = params.hummerId;
    this.maxSkips = params.maxSkips;
    this.timer = new TurnTimer(params.durationSec);
  }

  get guessedCards(): SongCard[] {
    return this.history.filter((item) => item.outcome === 'GUESSED').map((item) => item.card);
  }

  get skippedCards(): SongCard[] {
    return this.history.filter((item) => item.outcome === 'SKIPPED').map((item) => item.card);
  }

  get unknownCards(): SongCard[] {
    return this.history.filter((item) => item.outcome === 'UNKNOWN').map((item) => item.card);
  }

  canSkip(): boolean {
    return this.maxSkips < 0 || this.skippedCards.length + this.unknownCards.length < this.maxSkips;
  }

  drawNextCard(deck: SongDeck): SongCard {
    this.currentCard = deck.draw();
    return this.currentCard;
  }

  markGuessed(deck: SongDeck): SongCard {
    if (!this.currentCard) throw new Error('Nenhuma carta ativa na rodada.');
    this.history.push({ card: this.currentCard, outcome: 'GUESSED' });
    return this.drawNextCard(deck);
  }

  markSkipped(deck: SongDeck): SongCard {
    if (!this.currentCard) throw new Error('Nenhuma carta ativa na rodada.');
    if (!this.canSkip()) throw new Error('Limite de pulos atingido nesta rodada.');
    this.history.push({ card: this.currentCard, outcome: 'SKIPPED' });
    return this.drawNextCard(deck);
  }

  markUnknown(deck: SongDeck): SongCard {
    if (!this.currentCard) throw new Error('Nenhuma carta ativa na rodada.');
    if (!this.canSkip()) throw new Error('Limite de pulos atingido nesta rodada.');
    this.history.push({ card: this.currentCard, outcome: 'UNKNOWN' });
    return this.drawNextCard(deck);
  }

  toggleOutcome(cardId: string): void {
    const item = this.history.find((record) => record.card.id === cardId);
    if (!item) return;
    item.outcome = item.outcome === 'GUESSED' ? 'SKIPPED' : 'GUESSED';
  }

  calculateRoundPoints(): number {
    return this.guessedCards.length;
  }

  toSnapshot(): RoundSnapshot {
    return {
      roundNumber: this.roundNumber,
      activeTeamId: this.activeTeamId,
      hummerId: this.hummerId,
      maxSkips: this.maxSkips,
      currentCard: this.currentCard ? { ...this.currentCard } : null,
      history: this.history.map((item) => ({
        card: { ...item.card },
        outcome: item.outcome,
      })),
      timer: this.timer.toSnapshot(),
    };
  }

  static fromSnapshot(snapshot: RoundSnapshot): Round {
    const round = new Round({
      roundNumber: snapshot.roundNumber,
      activeTeamId: snapshot.activeTeamId,
      hummerId: snapshot.hummerId,
      durationSec: snapshot.timer.durationSec,
      maxSkips: snapshot.maxSkips,
    });
    round.currentCard = snapshot.currentCard ? { ...snapshot.currentCard } : null;
    round.history = snapshot.history.map((item) => ({
      card: { ...item.card },
      outcome: item.outcome,
    }));
    round.timer.remainingMs = snapshot.timer.remainingMs;
    round.timer.isRunning = snapshot.timer.isRunning;
    return round;
  }
}

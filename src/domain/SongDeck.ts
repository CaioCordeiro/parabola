import type { Difficulty, SongCard, SongPack } from './types';

export interface SongDeckSnapshot {
  drawPile: SongCard[];
  discardPile: SongCard[];
}

export class SongDeck {
  private drawPile: SongCard[] = [];
  private discardPile: SongCard[] = [];

  loadPacks(packs: SongPack[], difficulty: Difficulty | 'ALL' = 'ALL'): void {
    const allCards = packs.flatMap((pack) => pack.cards);
    const filtered =
      difficulty === 'ALL'
        ? allCards
        : allCards.filter((card) => card.difficulty === difficulty);
    const uniqueById = Array.from(new Map(filtered.map((card) => [card.id, card])).values());

    this.drawPile = uniqueById;
    this.discardPile = [];
    this.shuffle();
  }

  shuffle(): void {
    for (let i = this.drawPile.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.drawPile[i], this.drawPile[j]] = [this.drawPile[j], this.drawPile[i]];
    }
  }

  draw(): SongCard {
    if (this.drawPile.length === 0) {
      this.reshuffleDiscards();
    }
    const card = this.drawPile.pop();
    if (!card) {
      throw new Error('O baralho não possui cartas disponíveis.');
    }
    this.discardPile.push(card);
    return card;
  }

  reshuffleDiscards(): void {
    if (this.discardPile.length === 0) return;
    this.drawPile = [...this.discardPile];
    this.discardPile = [];
    this.shuffle();
  }

  remainingCount(): number {
    return this.drawPile.length;
  }

  toSnapshot(): SongDeckSnapshot {
    return {
      drawPile: this.drawPile.map((card) => ({ ...card })),
      discardPile: this.discardPile.map((card) => ({ ...card })),
    };
  }

  static fromSnapshot(snapshot: SongDeckSnapshot): SongDeck {
    const deck = new SongDeck();
    deck.drawPile = snapshot.drawPile.map((card) => ({ ...card }));
    deck.discardPile = snapshot.discardPile.map((card) => ({ ...card }));
    return deck;
  }
}

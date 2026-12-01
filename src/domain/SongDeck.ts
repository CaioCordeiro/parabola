import type { Difficulty, SongCard, SongPack } from './types';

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
}

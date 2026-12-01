import type { Player } from './Player';

export class Team {
  readonly id: string;
  name: string;
  color: string;
  players: Player[];
  score: number;
  private currentHummerIndex = 0;

  constructor(params: { id: string; name: string; color: string; players?: Player[] }) {
    this.id = params.id;
    this.name = params.name;
    this.color = params.color;
    this.players = [...(params.players ?? [])];
    this.score = 0;
  }

  addPlayer(player: Player): void {
    this.players.push(player);
  }

  getCurrentHummer(): Player {
    if (this.players.length === 0) {
      throw new Error(`Equipe "${this.name}" não possui jogadores.`);
    }
    return this.players[this.currentHummerIndex % this.players.length];
  }

  advanceHummer(): Player {
    this.currentHummerIndex =
      (this.currentHummerIndex + 1) % Math.max(this.players.length, 1);
    return this.getCurrentHummer();
  }

  addPoints(points: number): void {
    if (!Number.isFinite(points)) {
      throw new Error('A pontuação deve ser um número finito.');
    }
    this.score = Math.max(0, this.score + points);
  }
}

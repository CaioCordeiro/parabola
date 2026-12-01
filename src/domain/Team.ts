import { Player, type PlayerSnapshot } from './Player';

export interface TeamSnapshot {
  id: string;
  name: string;
  color: string;
  players: PlayerSnapshot[];
  score: number;
  currentHummerIndex: number;
}

export class Team {
  readonly id: string;
  name: string;
  color: string;
  players: Player[];
  score: number;
  private currentHummerIndex = 0;

  constructor(params: {
    id: string;
    name: string;
    color: string;
    players?: Player[];
    score?: number;
  }) {
    this.id = params.id;
    this.name = params.name;
    this.color = params.color;
    this.players = [...(params.players ?? [])];
    this.score = params.score ?? 0;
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

  toSnapshot(): TeamSnapshot {
    return {
      id: this.id,
      name: this.name,
      color: this.color,
      players: this.players.map((player) => player.toSnapshot()),
      score: this.score,
      currentHummerIndex: this.currentHummerIndex,
    };
  }

  static fromSnapshot(snapshot: TeamSnapshot): Team {
    const team = new Team({
      id: snapshot.id,
      name: snapshot.name,
      color: snapshot.color,
      players: snapshot.players.map(Player.fromSnapshot),
      score: snapshot.score,
    });
    team.currentHummerIndex = snapshot.currentHummerIndex;
    return team;
  }
}

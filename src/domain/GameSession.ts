import { GameConfig } from './GameConfig';
import { Round } from './Round';
import { SongDeck } from './SongDeck';
import { Team } from './Team';
import type { GameSessionSnapshot } from './snapshots';
import type { GameMode, SessionStatus, SongPack } from './types';

export class GameSession {
  readonly id: string;
  readonly roomCode: string;
  readonly mode: GameMode;
  status: SessionStatus = 'LOBBY';
  config: GameConfig;
  teams: Team[] = [];
  deck = new SongDeck();
  rounds: Round[] = [];
  currentTeamIndex = 0;

  constructor(params: {
    id: string;
    roomCode: string;
    mode: GameMode;
    config?: GameConfig;
  }) {
    this.id = params.id;
    this.roomCode = params.roomCode;
    this.mode = params.mode;
    this.config = params.config ?? new GameConfig();
  }

  addTeam(team: Team): void {
    if (this.status !== 'LOBBY') {
      throw new Error('As equipes só podem ser alteradas no lobby.');
    }
    if (this.teams.some((existing) => existing.id === team.id)) {
      throw new Error(`A equipe "${team.id}" já existe.`);
    }
    this.teams.push(team);
  }

  getActiveTeam(): Team {
    const team = this.teams[this.currentTeamIndex];
    if (!team) throw new Error('Não há equipe ativa na partida.');
    return team;
  }

  getCurrentRound(): Round | null {
    return this.rounds.at(-1) ?? null;
  }

  startSession(packs: SongPack[]): void {
    if (this.status !== 'LOBBY') {
      throw new Error('A partida só pode ser iniciada a partir do lobby.');
    }
    this.config.validate();
    if (this.teams.length < 2) {
      throw new Error('São necessárias pelo menos 2 equipes para iniciar.');
    }
    if (this.teams.some((team) => team.players.length === 0)) {
      throw new Error('Todas as equipes precisam ter pelo menos um jogador.');
    }

    const selectedPacks = packs.filter((pack) =>
      this.config.selectedPackIds.includes(pack.id),
    );
    const deck = new SongDeck();
    deck.loadPacks(selectedPacks, this.config.difficulty);
    if (deck.remainingCount() === 0) {
      throw new Error('Os pacotes selecionados não possuem músicas nesta dificuldade.');
    }
    this.deck = deck;
    this.status = 'READY';
  }

  startNextRound(): Round {
    if (this.status !== 'READY') {
      throw new Error('A rodada só pode começar quando a partida estiver pronta.');
    }
    const team = this.getActiveTeam();
    const hummer = team.getCurrentHummer();
    const round = new Round({
      roundNumber: this.rounds.length + 1,
      activeTeamId: team.id,
      hummerId: hummer.id,
      durationSec: this.config.roundDurationSec,
      maxSkips: this.config.maxSkipsPerRound,
    });
    round.drawNextCard(this.deck);
    round.timer.start();
    this.rounds.push(round);
    this.status = 'IN_ROUND';
    return round;
  }

  endActiveRound(): void {
    if (this.status !== 'IN_ROUND') {
      throw new Error('Não há rodada ativa para encerrar.');
    }
    const round = this.getCurrentRound();
    if (!round) throw new Error('Não há rodada ativa para encerrar.');
    round.timer.pause();
    this.status = 'ROUND_SUMMARY';
  }

  finishGame(): void {
    if (this.status === 'LOBBY' || this.status === 'FINISHED') {
      throw new Error('A partida não pode ser encerrada neste estado.');
    }

    if (this.status === 'IN_ROUND' || this.status === 'ROUND_SUMMARY') {
      const round = this.getCurrentRound();
      if (!round) throw new Error('Não há rodada para finalizar.');
      round.timer.pause();
      this.commitCurrentRoundScore(round);
    }
    this.status = 'FINISHED';
  }

  commitRoundAndAdvance(): void {
    if (this.status !== 'ROUND_SUMMARY') {
      throw new Error('A rodada só pode ser confirmada após o resumo da rodada.');
    }
    const round = this.getCurrentRound();
    if (!round) throw new Error('Não há rodada para confirmar.');
    const team = this.teams.find((candidate) => candidate.id === round.activeTeamId);
    if (!team) throw new Error('A equipe da rodada não existe mais.');

    this.commitCurrentRoundScore(round);

    const nextTeamIndex = (this.currentTeamIndex + 1) % this.teams.length;
    const completedFullCycle = nextTeamIndex === 0;
    const hasReachedTarget = this.teams.some(
      (candidate) => candidate.score >= this.config.targetScore,
    );

    if (completedFullCycle && hasReachedTarget) {
      this.status = 'FINISHED';
      return;
    }

    this.currentTeamIndex = nextTeamIndex;
    this.status = 'READY';
  }

  getLeaderboard(): Team[] {
    return [...this.teams].sort((a, b) => b.score - a.score);
  }

  private commitCurrentRoundScore(round: Round): void {
    const team = this.teams.find((candidate) => candidate.id === round.activeTeamId);
    if (!team) throw new Error('A equipe da rodada não existe mais.');
    team.addPoints(round.calculateRoundPoints());
    team.advanceHummer();
  }

  toSnapshot(): GameSessionSnapshot {
    return {
      version: 3,
      id: this.id,
      roomCode: this.roomCode,
      mode: this.mode,
      status: this.status,
      config: {
        roundDurationSec: this.config.roundDurationSec,
        targetScore: this.config.targetScore,
        maxSkipsPerRound: this.config.maxSkipsPerRound,
        selectedPackIds: [...this.config.selectedPackIds],
        difficulty: this.config.difficulty,
        youtubeSamplesEnabled: this.config.youtubeSamplesEnabled,
      },
      teams: this.teams.map((team) => team.toSnapshot()),
      deck: this.deck.toSnapshot(),
      rounds: this.rounds.map((round) => round.toSnapshot()),
      currentTeamIndex: this.currentTeamIndex,
    };
  }

  static fromSnapshot(snapshot: GameSessionSnapshot): GameSession {
    const config = new GameConfig(snapshot.config);
    if (snapshot.status !== 'LOBBY') config.validate();
    const session = new GameSession({
      id: snapshot.id,
      roomCode: snapshot.roomCode,
      mode: snapshot.mode,
      config,
    });
    session.status = snapshot.status;
    session.teams = snapshot.teams.map(Team.fromSnapshot);
    session.deck = SongDeck.fromSnapshot(snapshot.deck);
    session.rounds = snapshot.rounds.map(Round.fromSnapshot);
    session.currentTeamIndex = snapshot.currentTeamIndex;
    return session;
  }
}

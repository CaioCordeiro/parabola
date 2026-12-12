import { describe, expect, it } from 'vitest';
import { GameConfig } from './GameConfig';
import { GameSession } from './GameSession';
import { Player } from './Player';
import { Team } from './Team';
import type { SongCard, SongPack } from './types';

const testPack: SongPack = {
  id: 'pack',
  name: 'Pacote de teste',
  description: 'Canções para testes',
  themeColor: 'green',
  isCustom: false,
  cards: ['one', 'two', 'three', 'four'].map(
    (id): SongCard => ({
      id,
      title: id,
      composer: 'Compositor teste',
      difficulty: 'EASY',
    }),
  ),
};

const createSession = (targetScore = 1) => {
  const session = new GameSession({
    id: 'session',
    roomCode: '',
    mode: 'PASS_AND_PLAY',
    config: new GameConfig({
      selectedPackIds: ['pack'],
      roundDurationSec: 15,
      targetScore,
    }),
  });
  session.addTeam(
    new Team({
      id: 'team-one',
      name: 'Time Um',
      color: 'green',
      players: [new Player({ id: 'player-one', name: 'Ana' })],
    }),
  );
  session.addTeam(
    new Team({
      id: 'team-two',
      name: 'Time Dois',
      color: 'orange',
      players: [new Player({ id: 'player-two', name: 'Bia' })],
    }),
  );
  return session;
};

describe('GameSession', () => {
  it('requires two teams and a configured pack before starting', () => {
    const session = new GameSession({
      id: 'session',
      roomCode: '',
      mode: 'PASS_AND_PLAY',
      config: new GameConfig({ selectedPackIds: ['pack'] }),
    });

    expect(() => session.startSession([testPack])).toThrow(/pelo menos 2 equipes/i);
    session.addTeam(new Team({ id: 'team-one', name: 'Um', color: 'green' }));
    expect(() => session.startSession([testPack])).toThrow(/pelo menos 2 equipes/i);
    expect(session.status).toBe('LOBBY');
  });

  it('only loads configured packs and remains in the lobby if none contain usable songs', () => {
    const session = createSession();

    expect(() => session.startSession([{ ...testPack, id: 'another-pack' }])).toThrow(
      /não possuem músicas/i,
    );
    expect(session.status).toBe('LOBBY');
    session.startSession([testPack]);
    expect(session.status).toBe('READY');
  });

  it('runs a round, summarizes it, and commits the score once', () => {
    const session = createSession();
    session.startSession([testPack]);
    expect(session.status).toBe('READY');

    const round = session.startNextRound();
    expect(round.hummerId).toBe('player-one');
    expect(round.timer.isRunning).toBe(true);
    expect(session.status).toBe('IN_ROUND');
    round.markGuessed(session.deck);
    session.endActiveRound();

    expect(session.status).toBe('ROUND_SUMMARY');
    expect(round.timer.isRunning).toBe(false);
    session.commitRoundAndAdvance();

    expect(session.teams[0].score).toBe(1);
    expect(session.status).toBe('READY');
    expect(session.currentTeamIndex).toBe(1);
    expect(() => session.commitRoundAndAdvance()).toThrow(/resumo da rodada/i);
    expect(session.teams[0].score).toBe(1);
  });

  it('rejects round transitions that do not match the session state', () => {
    const session = createSession();
    session.startSession([testPack]);
    session.startNextRound();

    expect(() => session.startNextRound()).toThrow(/partida estiver pronta/i);
    session.endActiveRound();
    expect(() => session.endActiveRound()).toThrow(/não há rodada ativa/i);
    session.commitRoundAndAdvance();
    expect(() => session.startSession([testPack])).toThrow(/a partir do lobby/i);
  });

  it('finishes only after all teams have completed the target-score cycle', () => {
    const session = createSession(1);
    session.startSession([testPack]);

    session.startNextRound().markGuessed(session.deck);
    session.endActiveRound();
    session.commitRoundAndAdvance();
    expect(session.status).toBe('READY');

    session.startNextRound();
    session.endActiveRound();
    session.commitRoundAndAdvance();
    expect(session.status).toBe('FINISHED');
    expect(session.getLeaderboard()[0].id).toBe('team-one');
  });

  it('manually finishes a game and commits the active round points once', () => {
    const session = createSession();
    session.startSession([testPack]);
    const round = session.startNextRound();
    round.markGuessed(session.deck);
    round.markSkipped(session.deck);

    session.finishGame();

    expect(session.status).toBe('FINISHED');
    expect(round.timer.isRunning).toBe(false);
    expect(session.teams[0].score).toBe(1.5);
    expect(session.rounds).toHaveLength(1);
  });

  it('manually finishes a game from the ready state without changing the score', () => {
    const session = createSession();
    session.startSession([testPack]);

    session.finishGame();

    expect(session.status).toBe('FINISHED');
    expect(session.teams.every(({ score }) => score === 0)).toBe(true);
  });

  it('returns leaderboard results without changing team order', () => {
    const session = createSession(10);
    session.teams[1].addPoints(2);

    expect(session.getLeaderboard().map(({ id }) => id)).toEqual(['team-two', 'team-one']);
    expect(session.teams.map(({ id }) => id)).toEqual(['team-one', 'team-two']);
  });
});

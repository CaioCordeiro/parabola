import type { GameConfigProps } from './GameConfig';
import type { RoundActionRecord } from './Round';
import type { PlayerSnapshot } from './Player';
import type { TeamSnapshot } from './Team';
import type { SongDeckSnapshot } from './SongDeck';
import type { TurnTimerSnapshot } from './TurnTimer';
import type { GameMode, SessionStatus, SongCard } from './types';
import { isValidYouTubeStartSeconds, isYouTubeVideoId } from './youtube';

export interface RoundSnapshot {
  roundNumber: number;
  activeTeamId: string;
  hummerId: string;
  maxSkips: number;
  currentCard: SongCard | null;
  history: RoundActionRecord[];
  timer: TurnTimerSnapshot;
}

export interface GameSessionSnapshot {
  version: 3;
  id: string;
  roomCode: string;
  mode: GameMode;
  status: SessionStatus;
  config: GameConfigProps;
  teams: TeamSnapshot[];
  deck: SongDeckSnapshot;
  rounds: RoundSnapshot[];
  currentTeamIndex: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const isInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value);
const isDifficulty = (value: unknown): value is SongCard['difficulty'] =>
  value === 'EASY' || value === 'MEDIUM' || value === 'HARD';
const isSessionStatus = (value: unknown): value is SessionStatus =>
  value === 'LOBBY' ||
  value === 'READY' ||
  value === 'IN_ROUND' ||
  value === 'ROUND_SUMMARY' ||
  value === 'FINISHED';
const isGameMode = (value: unknown): value is GameMode =>
  value === 'PASS_AND_PLAY' || value === 'ONLINE_ROOM';
const isSongCard = (value: unknown): value is SongCard =>
  isRecord(value) &&
  isString(value.id) &&
  isString(value.title) &&
  isString(value.composer) &&
  isDifficulty(value.difficulty) &&
  (value.youtubeVideoId === undefined
    ? value.youtubeStartSeconds === undefined
    : isYouTubeVideoId(value.youtubeVideoId) &&
      isValidYouTubeStartSeconds(value.youtubeStartSeconds));
const isPlayerSnapshot = (value: unknown): value is PlayerSnapshot =>
  isRecord(value) &&
  isString(value.id) &&
  isString(value.name) &&
  isString(value.avatar) &&
  (value.role === 'HUMMER' || value.role === 'GUESSER') &&
  typeof value.isHost === 'boolean' &&
  typeof value.isConnected === 'boolean';
const isTeamSnapshot = (value: unknown): value is TeamSnapshot =>
  isRecord(value) &&
  isString(value.id) &&
  isString(value.name) &&
  isString(value.color) &&
  isFiniteNumber(value.score) &&
  isInteger(value.currentHummerIndex) &&
  value.currentHummerIndex >= 0 &&
  Array.isArray(value.players) &&
  value.players.every(isPlayerSnapshot);
const isTimerSnapshot = (value: unknown): value is TurnTimerSnapshot =>
  isRecord(value) &&
  isFiniteNumber(value.durationSec) &&
  value.durationSec > 0 &&
  isFiniteNumber(value.remainingMs) &&
  value.remainingMs >= 0 &&
  value.remainingMs <= value.durationSec * 1000 &&
  typeof value.isRunning === 'boolean';
const isDeckSnapshot = (value: unknown): value is SongDeckSnapshot =>
  isRecord(value) &&
  Array.isArray(value.drawPile) &&
  value.drawPile.every(isSongCard) &&
  Array.isArray(value.discardPile) &&
  value.discardPile.every(isSongCard);
const isRoundAction = (value: unknown): value is RoundActionRecord =>
  isRecord(value) &&
  isSongCard(value.card) &&
  (value.outcome === 'GUESSED' ||
    value.outcome === 'SKIPPED' ||
    value.outcome === 'UNKNOWN');
const isRoundSnapshot = (value: unknown): value is RoundSnapshot =>
  isRecord(value) &&
  isInteger(value.roundNumber) &&
  value.roundNumber > 0 &&
  isString(value.activeTeamId) &&
  isString(value.hummerId) &&
  isInteger(value.maxSkips) &&
  value.maxSkips >= -1 &&
  (value.currentCard === null || isSongCard(value.currentCard)) &&
  Array.isArray(value.history) &&
  value.history.every(isRoundAction) &&
  isTimerSnapshot(value.timer);
const isConfigProps = (value: unknown): value is GameConfigProps =>
  isRecord(value) &&
  isFiniteNumber(value.roundDurationSec) &&
  isFiniteNumber(value.targetScore) &&
  isFiniteNumber(value.maxSkipsPerRound) &&
  (value.youtubeSamplesEnabled === undefined ||
    typeof value.youtubeSamplesEnabled === 'boolean') &&
  Array.isArray(value.selectedPackIds) &&
  value.selectedPackIds.every(isString) &&
  (value.difficulty === 'ALL' ||
    value.difficulty === 'EASY' ||
    value.difficulty === 'MEDIUM' ||
    value.difficulty === 'HARD');

export function isGameSessionSnapshot(value: unknown): value is GameSessionSnapshot {
  if (
    !isRecord(value) ||
    value.version !== 3 ||
    !isString(value.id) ||
    !isString(value.roomCode) ||
    !isGameMode(value.mode) ||
    !isSessionStatus(value.status) ||
    !isConfigProps(value.config) ||
    !Array.isArray(value.teams) ||
    !value.teams.every(isTeamSnapshot) ||
    !isDeckSnapshot(value.deck) ||
    !Array.isArray(value.rounds) ||
    !value.rounds.every(isRoundSnapshot) ||
    !isInteger(value.currentTeamIndex) ||
    value.currentTeamIndex < 0
  ) {
    return false;
  }
  return value.teams.length === 0
    ? value.currentTeamIndex === 0
    : value.currentTeamIndex < value.teams.length;
}

export function migrateGameSessionSnapshot(value: unknown): GameSessionSnapshot | null {
  if (!isRecord(value) || value.version !== 2 || !Array.isArray(value.rounds)) return null;
  const hasLegacyHistory = value.rounds.every(
    (round) =>
      isRecord(round) &&
      Array.isArray(round.history) &&
      round.history.every(
        (action) =>
          isRecord(action) &&
          (action.outcome === 'GUESSED' || action.outcome === 'SKIPPED'),
      ),
  );
  if (!hasLegacyHistory) return null;

  const migrated = { ...value, version: 3 };
  return isGameSessionSnapshot(migrated) ? migrated : null;
}

export type GameMode = 'PASS_AND_PLAY' | 'ONLINE_ROOM';

export type SessionStatus =
  | 'LOBBY'
  | 'READY'
  | 'IN_ROUND'
  | 'ROUND_SUMMARY'
  | 'FINISHED';

export type PlayerRole = 'HUMMER' | 'GUESSER';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export type HapticType = 'light' | 'success' | 'warning';

export interface SongCard {
  id: string;
  title: string;
  composer: string;
  difficulty: Difficulty;
  youtubeVideoId?: string;
  youtubeStartSeconds?: number;
}

export interface SongPack {
  id: string;
  name: string;
  description: string;
  themeColor: string;
  isCustom: boolean;
  cards: SongCard[];
}

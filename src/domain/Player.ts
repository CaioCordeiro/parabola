import type { PlayerRole } from './types';

export class Player {
  readonly id: string;
  name: string;
  avatar: string;
  role: PlayerRole;
  isHost: boolean;
  isConnected: boolean;

  constructor(params: {
    id: string;
    name: string;
    avatar?: string;
    isHost?: boolean;
  }) {
    this.id = params.id;
    this.name = params.name;
    this.avatar = params.avatar ?? 'crab';
    this.role = 'GUESSER';
    this.isHost = params.isHost ?? false;
    this.isConnected = true;
  }
}

import type { PlayerRole } from './types';

export interface PlayerSnapshot {
  id: string;
  name: string;
  avatar: string;
  role: PlayerRole;
  isHost: boolean;
  isConnected: boolean;
}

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
    role?: PlayerRole;
    isConnected?: boolean;
  }) {
    this.id = params.id;
    this.name = params.name;
    this.avatar = params.avatar ?? 'crab';
    this.role = params.role ?? 'GUESSER';
    this.isHost = params.isHost ?? false;
    this.isConnected = params.isConnected ?? true;
  }

  toSnapshot(): PlayerSnapshot {
    return {
      id: this.id,
      name: this.name,
      avatar: this.avatar,
      role: this.role,
      isHost: this.isHost,
      isConnected: this.isConnected,
    };
  }

  static fromSnapshot(snapshot: PlayerSnapshot): Player {
    return new Player(snapshot);
  }
}

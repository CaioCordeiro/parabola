import type { SongPack } from '../../domain/types';

export interface CustomSongPackRepository {
  getPacks(): Promise<SongPack[]>;
  save(pack: SongPack): Promise<void>;
}

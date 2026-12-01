import type { SongPack } from '../../domain/types';

export interface CatalogRepository {
  getPacks(): Promise<SongPack[]>;
  getPacksByIds(ids: string[]): Promise<SongPack[]>;
}

import type { CustomSongPackRepository } from '../../application/ports/CustomSongPackRepository';
import type { SongPack } from '../../domain/types';
import { LocalCatalogRepository } from './LocalCatalogRepository';

const STORAGE_KEY = 'parabola.custom-song-packs.v1';

export interface SongPackStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export class LocalSongPackRepository implements CustomSongPackRepository {
  constructor(private readonly storage?: SongPackStorage) {}

  async getPacks(): Promise<SongPack[]> {
    let serialized: string | null;
    try {
      serialized = this.getStorage().getItem(STORAGE_KEY);
    } catch (error) {
      throw new Error('Não foi possível ler os pacotes personalizados salvos.', {
        cause: error,
      });
    }
    if (serialized === null) return [];

    let data: unknown;
    try {
      data = JSON.parse(serialized);
    } catch (error) {
      throw new Error('Os pacotes personalizados salvos estão corrompidos.', { cause: error });
    }
    if (Array.isArray(data) && data.length === 0) return [];
    if (!Array.isArray(data)) {
      throw new Error('Os pacotes personalizados salvos estão corrompidos.');
    }

    try {
      return await new LocalCatalogRepository(data).getPacks();
    } catch (error) {
      throw new Error('Os pacotes personalizados salvos estão corrompidos.', { cause: error });
    }
  }

  async save(pack: SongPack): Promise<void> {
    const validatedPack = await new LocalCatalogRepository([pack]).getPacks();
    const packs = await this.getPacks();
    const updatedPacks = [...packs.filter(({ id }) => id !== pack.id), validatedPack[0]];

    try {
      this.getStorage().setItem(STORAGE_KEY, JSON.stringify(updatedPacks));
    } catch (error) {
      throw new Error('Não foi possível salvar o pacote personalizado.', { cause: error });
    }
  }

  private getStorage(): SongPackStorage {
    return this.storage ?? globalThis.localStorage;
  }
}

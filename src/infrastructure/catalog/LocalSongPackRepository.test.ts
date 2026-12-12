import { describe, expect, it } from 'vitest';
import { LocalSongPackRepository, type SongPackStorage } from './LocalSongPackRepository';
import type { SongPack } from '../../domain/types';

class MemoryStorage implements SongPackStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

const pack: SongPack = {
  id: 'youtube-custom-test',
  name: 'Festa',
  description: 'Músicas escolhidas pelo grupo.',
  themeColor: '#e06436',
  isCustom: true,
  cards: [
    {
      id: 'youtube-dQw4w9WgXcQ',
      title: 'Canção teste',
      composer: 'Compositor teste',
      difficulty: 'MEDIUM',
      youtubeVideoId: 'dQw4w9WgXcQ',
      youtubeStartSeconds: 35,
    },
  ],
};

describe('LocalSongPackRepository', () => {
  it('persists reusable packs including YouTube sample timing', async () => {
    const storage = new MemoryStorage();
    const repository = new LocalSongPackRepository(storage);
    await repository.save(pack);

    await expect(new LocalSongPackRepository(storage).getPacks()).resolves.toEqual([pack]);
  });

  it('replaces packs with the same ID and returns independent copies', async () => {
    const repository = new LocalSongPackRepository(new MemoryStorage());
    await repository.save(pack);
    await repository.save({ ...pack, name: 'Festa atualizada' });
    const loaded = await repository.getPacks();
    loaded[0].cards[0].title = 'Mudança local';

    await expect(repository.getPacks()).resolves.toEqual([{ ...pack, name: 'Festa atualizada' }]);
  });

  it('reports corrupt saved pack data instead of silently discarding it', async () => {
    const storage = new MemoryStorage();
    storage.setItem('parabola.custom-song-packs.v1', '{invalid');

    await expect(new LocalSongPackRepository(storage).getPacks()).rejects.toThrow(
      /pacotes personalizados salvos estão corrompidos/i,
    );
  });
});

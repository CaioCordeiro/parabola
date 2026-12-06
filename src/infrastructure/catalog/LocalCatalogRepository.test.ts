import { describe, expect, it } from 'vitest';
import { LocalCatalogRepository } from './LocalCatalogRepository';
import type { SongPack } from '../../domain/types';

const pack: SongPack = {
  id: 'test-pack',
  name: 'Pacote de teste',
  description: 'Um pacote para testes',
  themeColor: '#123456',
  isCustom: false,
  cards: [
    {
      id: 'song-one',
      title: 'Canção um',
      composer: 'Compositor teste',
      difficulty: 'EASY',
    },
  ],
};

describe('LocalCatalogRepository', () => {
  it('ships usable bundled packs for offline play', async () => {
    const result = await new LocalCatalogRepository().getPacks();

    expect(result.map(({ id }) => id)).toEqual([
      'manguebeat-recife',
      'classicos-em-dominio-publico',
    ]);
    expect(result.map(({ cards }) => cards.length)).toEqual([10, 10]);
    expect(result.every(({ cards }) => cards.every(({ composer }) => composer.length > 0))).toBe(
      true,
    );
  });

  it('returns independent copies of loaded packs', async () => {
    const repository = new LocalCatalogRepository([pack]);
    const result = await repository.getPacks();

    expect(result).toEqual([pack]);
    result[0].cards[0].title = 'Alterada';
    await expect(repository.getPacks()).resolves.toEqual([pack]);
  });

  it('returns only packs with requested IDs', async () => {
    const repository = new LocalCatalogRepository([
      pack,
      { ...pack, id: 'other-pack', name: 'Outro pacote' },
    ]);

    await expect(repository.getPacksByIds(['other-pack'])).resolves.toEqual([
      { ...pack, id: 'other-pack', name: 'Outro pacote' },
    ]);
  });

  it('rejects empty or malformed catalog data explicitly', () => {
    expect(() => new LocalCatalogRepository([])).toThrow(/não pode estar vazio/i);
    expect(() => new LocalCatalogRepository([{ ...pack, cards: 'invalid' }])).toThrow(
      /pacote 1.*cartas/i,
    );
    expect(() =>
      new LocalCatalogRepository([
        { ...pack, cards: [{ ...pack.cards[0], difficulty: 'EXTREME' }] },
      ]),
    ).toThrow(/dificuldade inválida/i);
  });

  it('rejects malformed YouTube video IDs in catalog cards', () => {
    expect(() =>
      new LocalCatalogRepository([
        { ...pack, cards: [{ ...pack.cards[0], youtubeVideoId: 'not-a-video-id' }] },
      ]),
    ).toThrow(/identificador do youtube inválido/i);
  });
});

import { describe, expect, it } from 'vitest';
import { LocalCatalogRepository } from './LocalCatalogRepository';
import type { SongPack } from '../../domain/types';
import { isYouTubeVideoId } from '../../domain/youtube';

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
    expect(
      result.every(({ cards }) =>
        cards.every(
          ({ composer, youtubeVideoId }) =>
            composer.length > 0 &&
            isYouTubeVideoId(youtubeVideoId),
        ),
      ),
    ).toBe(true);
  });

  it('keeps canonical composer credits and playable YouTube videos for every bundled song', async () => {
    const packs = await new LocalCatalogRepository().getPacks();
    const cardsById = new Map(packs.flatMap(({ cards }) => cards.map((card) => [card.id, card])));
    const expectedCards = {
      'da-lama-ao-caos': ['Chico Science', 'I4XBs99nQCc'],
      'a-praieira': ['Chico Science', 'cR15I9LX5vM'],
      manguetown: ['Chico Science', 'BOU1x6JT13U'],
      'maracatu-atomico': ['Jorge Mautner e Nelson Jacobina', 'KgH6dd7yKKo'],
      'a-cidade': ['Chico Science', 'Dee4oB1nZng'],
      'samba-makossa': ['Chico Science', '8kT3yZAQS-o'],
      'rios-pontes-overdrives': ['Chico Science e Fred 04', 'X-agHJe1hAU'],
      risoflora: ['Chico Science', 'XLSYc5IsgQc'],
      'computadores-fazem-arte': ['Fred 04', 'P0NKNNutcVs'],
      'meu-esquema': ['Fred 04', 'G6IRIg21iXI'],
      'ode-a-alegria': ['Ludwig van Beethoven', 'fzyO3fLV5O0'],
      'para-elise': ['Ludwig van Beethoven', 'yAsDLGjMhFI'],
      'primavera-quatro-estacoes': ['Antonio Vivaldi', '3LiztfE1X7E'],
      'canon-em-re': ['Johann Pachelbel', 'JvNQLJ1_HQ0'],
      'pequena-serenata-noturna': ['Wolfgang Amadeus Mozart', 'QZWKUszkbXU'],
      'toccata-fugue-re-menor': ['Johann Sebastian Bach', 'Pi0IuyTS_ic'],
      'lago-dos-cisnes': ['Piotr Ilitch Tchaikovsky', 'b4zkDz6CIQA'],
      'marcha-turca': ['Wolfgang Amadeus Mozart', 'qsoBpBuhb5o'],
      'danubio-azul': ['Johann Strauss II', 'IDaJ7rFg66A'],
      'voo-besouro': ['Nikolai Rimsky-Korsakov', '6TIHBa17bTk'],
    };

    expect(Object.keys(expectedCards)).toHaveLength(20);
    for (const [cardId, [composer, videoId]] of Object.entries(expectedCards)) {
      expect(cardsById.get(cardId)).toMatchObject({
        composer,
        youtubeVideoId: videoId,
      });
    }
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

  it('rejects invalid YouTube start times in catalog cards', () => {
    expect(() =>
      new LocalCatalogRepository([
        {
          ...pack,
          cards: [
            {
              ...pack.cards[0],
              youtubeVideoId: 'dQw4w9WgXcQ',
              youtubeStartSeconds: -1,
            },
          ],
        },
      ]),
    ).toThrow(/tempo de início do trecho do youtube inválido/i);
  });
});

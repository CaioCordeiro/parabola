import type { CatalogRepository } from '../../application/ports/CatalogRepository';
import { bundledSongPacks } from '../../data/packs';
import type { Difficulty, SongCard, SongPack } from '../../domain/types';
import { isValidYouTubeStartSeconds, isYouTubeVideoId } from '../../domain/youtube';

const isDifficulty = (value: unknown): value is Difficulty =>
  value === 'EASY' || value === 'MEDIUM' || value === 'HARD';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hasText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

function validateCard(value: unknown, packIndex: number, cardIndex: number): SongCard {
  const location = `Pacote ${packIndex + 1}, carta ${cardIndex + 1}`;
  if (!isRecord(value)) {
    throw new Error(`${location} inválida: esperado um objeto.`);
  }
  if (
    !hasText(value.id) ||
    !hasText(value.title) ||
    !hasText(value.composer)
  ) {
    throw new Error(`${location} inválida: os dados obrigatórios estão incompletos.`);
  }
  if (!isDifficulty(value.difficulty)) {
    throw new Error(`${location} inválida: dificuldade inválida.`);
  }
  if (value.youtubeVideoId !== undefined && !isYouTubeVideoId(value.youtubeVideoId)) {
    throw new Error(`${location} inválida: identificador do YouTube inválido.`);
  }
  if (
    value.youtubeVideoId === undefined
      ? value.youtubeStartSeconds !== undefined
      : !isValidYouTubeStartSeconds(value.youtubeStartSeconds)
  ) {
    throw new Error(`${location} inválida: tempo de início do trecho do YouTube inválido.`);
  }
  return {
    id: value.id,
    title: value.title,
    composer: value.composer,
    difficulty: value.difficulty,
    ...(value.youtubeVideoId !== undefined ? { youtubeVideoId: value.youtubeVideoId } : {}),
    ...(typeof value.youtubeStartSeconds === 'number'
      ? { youtubeStartSeconds: value.youtubeStartSeconds }
      : {}),
  };
}

function validatePack(value: unknown, index: number): SongPack {
  const location = `Pacote ${index + 1}`;
  if (!isRecord(value)) {
    throw new Error(`${location} inválido: esperado um objeto.`);
  }
  if (
    !hasText(value.id) ||
    !hasText(value.name) ||
    !hasText(value.description) ||
    !hasText(value.themeColor)
  ) {
    throw new Error(`${location} inválido: os dados obrigatórios estão incompletos.`);
  }
  if (typeof value.isCustom !== 'boolean') {
    throw new Error(`${location} inválido: "isCustom" deve ser booleano.`);
  }
  if (!Array.isArray(value.cards) || value.cards.length === 0) {
    throw new Error(`${location} precisa ter uma lista de cartas não vazia.`);
  }
  return {
    id: value.id,
    name: value.name,
    description: value.description,
    themeColor: value.themeColor,
    isCustom: value.isCustom,
    cards: value.cards.map((card, cardIndex) => validateCard(card, index, cardIndex)),
  };
}

function copyPack(pack: SongPack): SongPack {
  return { ...pack, cards: pack.cards.map((card) => ({ ...card })) };
}

export class LocalCatalogRepository implements CatalogRepository {
  private readonly packs: SongPack[];

  constructor(data: unknown = bundledSongPacks) {
    if (!Array.isArray(data)) {
      throw new Error('O catálogo de músicas deve ser uma lista de pacotes.');
    }
    if (data.length === 0) {
      throw new Error('O catálogo de músicas não pode estar vazio.');
    }
    this.packs = data.map((pack, index) => validatePack(pack, index));
    const ids = new Set<string>();
    for (const pack of this.packs) {
      if (ids.has(pack.id)) {
        throw new Error(`O catálogo contém o ID de pacote duplicado "${pack.id}".`);
      }
      ids.add(pack.id);
    }
  }

  getPacksSync(): SongPack[] {
    return this.packs.map(copyPack);
  }

  async getPacks(): Promise<SongPack[]> {
    return this.getPacksSync();
  }

  async getPacksByIds(ids: string[]): Promise<SongPack[]> {
    const requestedIds = new Set(ids);
    return this.packs.filter((pack) => requestedIds.has(pack.id)).map(copyPack);
  }
}

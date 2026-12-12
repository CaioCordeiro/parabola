import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createGameStore, type StoragePort } from '../../application/store/gameStore';
import type { CustomSongPackRepository } from '../../application/ports/CustomSongPackRepository';
import type { SongPack } from '../../domain/types';
import LobbyScreen from './LobbyScreen';

class MemoryStorage implements StoragePort {
  getItem(): string | null {
    return null;
  }

  setItem(): void {}

  removeItem(): void {}
}

class MemorySongPackRepository implements CustomSongPackRepository {
  private packs: SongPack[] = [];

  async getPacks(): Promise<SongPack[]> {
    return this.packs.map((pack) => ({ ...pack, cards: pack.cards.map((card) => ({ ...card })) }));
  }

  async save(pack: SongPack): Promise<void> {
    this.packs = [...this.packs.filter(({ id }) => id !== pack.id), pack];
  }
}

describe('LobbyScreen', () => {
  it('shows local packs and prevents starting an incomplete setup', async () => {
    render(<LobbyScreen store={createGameStore(new MemoryStorage())} />);

    expect(await screen.findByRole('heading', { name: /configurar partida/i })).toBeVisible();
    const pack = screen.getByRole('checkbox', { name: /manguebeat & recife/i });
    const startButton = screen.getByRole('button', { name: /iniciar partida/i });
    expect(pack).toBeVisible();
    expect(screen.getByRole('spinbutton', { name: /pulos por rodada/i })).toHaveValue(4);
    expect(screen.getByRole('checkbox', { name: /samples do youtube/i })).not.toBeChecked();
    expect(startButton).toBeDisabled();

    fireEvent.click(pack);
    fireEvent.change(screen.getByRole('textbox', { name: /nome da equipe 1/i }), {
      target: { value: ' ' },
    });

    expect(startButton).toBeDisabled();
  });

  it('saves the optional YouTube sample setting into the game config', async () => {
    const store = createGameStore(new MemoryStorage());
    render(<LobbyScreen store={store} />);

    fireEvent.click(await screen.findByRole('checkbox', { name: /manguebeat & recife/i }));
    fireEvent.click(screen.getByRole('checkbox', { name: /samples do youtube/i }));
    fireEvent.change(screen.getByRole('textbox', { name: /nome da equipe 1/i }), {
      target: { value: 'Caranguejos' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /jogador 1 da equipe 1/i }), {
      target: { value: 'Ana' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /nome da equipe 2/i }), {
      target: { value: 'Siri' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /jogador 1 da equipe 2/i }), {
      target: { value: 'Bia' },
    });
    fireEvent.click(screen.getByRole('button', { name: /iniciar partida/i }));

    await waitFor(() => expect(store.getState().session?.status).toBe('READY'));
    expect(store.getState().session?.config.youtubeSamplesEnabled).toBe(true);
  });

  it('starts a configured game with selected teams, players, and pack', async () => {
    const store = createGameStore(new MemoryStorage());
    render(<LobbyScreen store={store} />);

    fireEvent.click(await screen.findByRole('checkbox', { name: /manguebeat & recife/i }));
    fireEvent.change(screen.getByRole('textbox', { name: /nome da equipe 1/i }), {
      target: { value: 'Caranguejos' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /jogador 1 da equipe 1/i }), {
      target: { value: 'Ana' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /nome da equipe 2/i }), {
      target: { value: 'Siri' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /jogador 1 da equipe 2/i }), {
      target: { value: 'Bia' },
    });

    fireEvent.click(screen.getByRole('button', { name: /iniciar partida/i }));

    await waitFor(() => expect(store.getState().session?.status).toBe('READY'));
    expect(store.getState().session?.teams.map(({ name }) => name)).toEqual([
      'Caranguejos',
      'Siri',
    ]);
    expect(store.getState().session?.teams[0].players[0].name).toBe('Ana');
    expect(store.getState().session?.config.selectedPackIds).toEqual(['manguebeat-recife']);
    expect(screen.getByRole('status')).toHaveTextContent(/partida pronta/i);
  });

  it('supports adding teams and additional players before starting', async () => {
    render(<LobbyScreen store={createGameStore(new MemoryStorage())} />);
    await screen.findByRole('heading', { name: /configurar partida/i });

    fireEvent.click(screen.getByRole('button', { name: /adicionar equipe/i }));
    expect(screen.getByRole('textbox', { name: /nome da equipe 3/i })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /adicionar jogador à equipe 1/i }));
    expect(screen.getByRole('textbox', { name: /jogador 2 da equipe 1/i })).toBeVisible();
  });

  it('adds a manually described YouTube video as a selectable song pool', async () => {
    const store = createGameStore(new MemoryStorage());
    render(<LobbyScreen store={store} />);
    await screen.findByRole('heading', { name: /configurar partida/i });

    expect(screen.getByRole('link', { name: /termos do youtube/i })).toHaveAttribute(
      'href',
      'https://www.youtube.com/t/terms',
    );
    expect(screen.getByRole('link', { name: /política de privacidade do google/i })).toHaveAttribute(
      'href',
      'https://policies.google.com/privacy',
    );

    fireEvent.change(screen.getByRole('textbox', { name: /título da música/i }), {
      target: { value: 'Canção teste' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /compositor/i }), {
      target: { value: 'Compositor teste' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /link do youtube/i }), {
      target: { value: 'https://youtu.be/dQw4w9WgXcQ' },
    });
    fireEvent.change(screen.getByRole('spinbutton', { name: /início do trecho/i }), {
      target: { value: '35' },
    });
    fireEvent.click(screen.getByRole('button', { name: /adicionar música ao pool/i }));

    expect(await screen.findByText('Canção teste')).toBeVisible();
    expect(screen.getByRole('checkbox', { name: /pool da festa \(youtube\)/i })).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: /iniciar partida/i }));

    await waitFor(() => expect(store.getState().session?.status).toBe('READY'));
    expect(store.getState().session?.config.selectedPackIds).toContain('youtube-party-pool');
    expect(
      store.getState().session?.deck.toSnapshot().drawPile.concat(
        store.getState().session?.deck.toSnapshot().discardPile ?? [],
      ).some((card) =>
        card.youtubeVideoId === 'dQw4w9WgXcQ' &&
        card.youtubeStartSeconds === 35,
      ),
    ).toBe(true);
  });

  it('shows the fixed sample length and rejects a negative YouTube start time', async () => {
    render(<LobbyScreen store={createGameStore(new MemoryStorage())} />);
    await screen.findByRole('heading', { name: /configurar partida/i });
    expect(screen.getByText(/todas as amostras têm 5 segundos/i)).toBeVisible();
    fireEvent.change(screen.getByRole('textbox', { name: /título da música/i }), {
      target: { value: 'Canção teste' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /compositor/i }), {
      target: { value: 'Compositor teste' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /link do youtube/i }), {
      target: { value: 'https://youtu.be/dQw4w9WgXcQ' },
    });
    fireEvent.change(screen.getByRole('spinbutton', { name: /início do trecho/i }), {
      target: { value: '-1' },
    });
    fireEvent.click(screen.getByRole('button', { name: /adicionar música ao pool/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/início deve ser um inteiro não negativo/i);
    expect(screen.queryByRole('checkbox', { name: /pool da festa \(youtube\)/i })).not.toBeInTheDocument();
  });

  it('saves YouTube songs as a reusable pack and restores the sample when reopened', async () => {
    const songPacks = new MemorySongPackRepository();
    const props = {
      store: createGameStore(new MemoryStorage()),
      songPacks,
    };
    const firstRender = render(<LobbyScreen {...props} />);
    await screen.findByRole('heading', { name: /configurar partida/i });

    fireEvent.change(screen.getByRole('textbox', { name: /nome do pacote personalizado/i }), {
      target: { value: 'Favoritas da turma' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /título da música/i }), {
      target: { value: 'Canção teste' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /compositor/i }), {
      target: { value: 'Compositor teste' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /link do youtube/i }), {
      target: { value: 'https://youtu.be/dQw4w9WgXcQ' },
    });
    fireEvent.change(screen.getByRole('spinbutton', { name: /início do trecho/i }), {
      target: { value: '35' },
    });
    fireEvent.click(screen.getByRole('button', { name: /adicionar música ao pool/i }));
    fireEvent.click(screen.getByRole('button', { name: /salvar pacote reutilizável/i }));

    expect(await screen.findByRole('checkbox', { name: /favoritas da turma/i })).toBeVisible();
    expect((await songPacks.getPacks())[0].cards[0]).toMatchObject({
      youtubeVideoId: 'dQw4w9WgXcQ',
      youtubeStartSeconds: 35,
    });
    firstRender.unmount();

    const reopenedStore = createGameStore(new MemoryStorage());
    render(<LobbyScreen store={reopenedStore} songPacks={props.songPacks} />);
    const savedPack = await screen.findByRole('checkbox', { name: /favoritas da turma/i });
    expect(savedPack).toBeVisible();
    fireEvent.click(savedPack);
    fireEvent.click(screen.getByRole('button', { name: /iniciar partida/i }));

    await waitFor(() => expect(reopenedStore.getState().session?.status).toBe('READY'));
    expect(
      reopenedStore.getState().session?.deck.toSnapshot().drawPile.some((card) =>
        card.youtubeVideoId === 'dQw4w9WgXcQ' && card.youtubeStartSeconds === 35,
      ),
    ).toBe(true);
  });

  it('rejects non-YouTube links without adding a card to the pool', async () => {
    render(<LobbyScreen store={createGameStore(new MemoryStorage())} />);
    await screen.findByRole('heading', { name: /configurar partida/i });
    fireEvent.change(screen.getByRole('textbox', { name: /título da música/i }), {
      target: { value: 'Canção teste' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /compositor/i }), {
      target: { value: 'Compositor teste' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /link do youtube/i }), {
      target: { value: 'https://example.com/video' },
    });
    fireEvent.click(screen.getByRole('button', { name: /adicionar música ao pool/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/link individual válido do youtube/i);
    expect(screen.queryByRole('checkbox', { name: /pool da festa \(youtube\)/i })).not.toBeInTheDocument();
  });
});

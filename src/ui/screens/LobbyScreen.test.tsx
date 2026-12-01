import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createGameStore, type StoragePort } from '../../application/store/gameStore';
import LobbyScreen from './LobbyScreen';

class MemoryStorage implements StoragePort {
  getItem(): string | null {
    return null;
  }

  setItem(): void {}

  removeItem(): void {}
}

describe('LobbyScreen', () => {
  it('shows local packs and prevents starting an incomplete setup', async () => {
    render(<LobbyScreen store={createGameStore(new MemoryStorage())} />);

    expect(await screen.findByRole('heading', { name: /configurar partida/i })).toBeVisible();
    const pack = screen.getByRole('checkbox', { name: /manguebeat & recife/i });
    const startButton = screen.getByRole('button', { name: /iniciar partida/i });
    expect(pack).toBeVisible();
    expect(startButton).toBeDisabled();

    fireEvent.click(pack);
    fireEvent.change(screen.getByRole('textbox', { name: /nome da equipe 1/i }), {
      target: { value: ' ' },
    });
    expect(startButton).toBeDisabled();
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
});

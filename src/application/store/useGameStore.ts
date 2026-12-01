import { useStore } from 'zustand';
import type { GameStoreState } from './gameStore';
import { createGameStore } from './gameStore';

const gameStore = createGameStore();

export function useGameStore<Selection>(
  selector: (state: GameStoreState) => Selection,
): Selection {
  return useStore(gameStore, selector);
}

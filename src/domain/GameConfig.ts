import type { Difficulty } from './types';

export interface GameConfigProps {
  roundDurationSec: number;
  targetScore: number;
  maxSkipsPerRound: number;
  selectedPackIds: string[];
  difficulty: Difficulty | 'ALL';
  youtubeSamplesEnabled?: boolean;
}

export class GameConfig {
  readonly roundDurationSec: number;
  readonly targetScore: number;
  readonly maxSkipsPerRound: number;
  readonly selectedPackIds: string[];
  readonly difficulty: Difficulty | 'ALL';
  readonly youtubeSamplesEnabled: boolean;

  constructor(props: Partial<GameConfigProps> = {}) {
    this.roundDurationSec = props.roundDurationSec ?? 60;
    this.targetScore = props.targetScore ?? 20;
    this.maxSkipsPerRound = props.maxSkipsPerRound ?? 4;
    this.selectedPackIds = [...(props.selectedPackIds ?? [])];
    this.difficulty = props.difficulty ?? 'ALL';
    this.youtubeSamplesEnabled = props.youtubeSamplesEnabled ?? false;
  }

  validate(): void {
    if (!Number.isInteger(this.roundDurationSec) || this.roundDurationSec < 15) {
      throw new Error('A duração da rodada deve ser de pelo menos 15 segundos.');
    }
    if (!Number.isInteger(this.targetScore) || this.targetScore < 1) {
      throw new Error('A pontuação alvo deve ser maior que zero.');
    }
    if (
      !Number.isInteger(this.maxSkipsPerRound) ||
      this.maxSkipsPerRound < -1
    ) {
      throw new Error('O limite de pulos deve ser zero ou maior, ou -1 para ilimitado.');
    }
    if (
      this.selectedPackIds.length === 0 ||
      this.selectedPackIds.some((id) => id.trim().length === 0)
    ) {
      throw new Error('Selecione pelo menos um pacote de músicas.');
    }
  }
}

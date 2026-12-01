# ParabóLá — Arquitetura e Contexto de Projeto

Documento de referência técnica para desenvolvimento do **ParabóLá** (use no Cursor via `@parabola-architecture.md` ou como base em `.cursor/rules/`).

## 1. Visão Geral do Produto

**ParabóLá** é um jogo festivo digital de adivinhação musical inspirado na dinâmica do *LaLaLa* e na estética cultural do **Manguebeat** e de **Recife/Pernambuco** (referência à parabólica fincada na lama do manifesto *Caranguejos com Cérebro* — sintonizando a melodia certa com a galera).

- **Mecânica central:** Em cada rodada, um jogador da equipe da vez (o *cantarolador*) sorteia cartas de músicas conhecidas e precisa cantarolar a melodia usando apenas **"lá-lá-lá"** (sem falar palavras da letra) para que sua equipe acerte o máximo de músicas antes do tempo acabar.
- **Tom e experiência:** Leve, rápido, bem-humorado e inclusivo. O foco é a risada e a tentativa, não a afinação.
- **Modos de jogo:**
  - **Passa-o-Celular (MVP / Offline-first):** Um único celular circula na roda (churrasco, festa, reunião). Todo o estado roda localmente e funciona sem internet.
  - **Sala Online (Fase 2 / Multiplayer):** Cada amigo entra pelo próprio celular usando um código de sala de 4 letras, com sincronização em tempo real.
- **Estratégia de plataforma:** Nasce como **WebApp responsivo (PWA)** para acesso instantâneo via link no navegador mobile, estruturado para empacotamento nativo em **Android e iOS via Capacitor** sem reescrever a base de código.

## 2. Stack Tecnológica

| Camada | Tecnologia | Responsabilidade |
| :--- | :--- | :--- |
| **Core & UI** | React 19 + TypeScript + Vite | Interface reativa, tipagem estrita e build rápido com suporte a PWA (`vite-plugin-pwa`). |
| **Portabilidade Mobile** | Capacitor (Ionic) | Empacotamento do WebApp para Android (`.aab`) e iOS (`.ipa`) com acesso a APIs nativas (`@capacitor/haptics`, `@capacitor-community/keep-awake`, `@capacitor/share`). |
| **Estilização & Motion** | Tailwind CSS + Framer Motion + Lucide Icons | Layout mobile-first, gestos de deslizar carta (acerto/pulo) e animações de cronômetro e placar. |
| **Estado da Aplicação** | Zustand | Gerenciamento da máquina de estados da sessão com persistência automática em `localStorage`. |
| **Backend & Realtime** | Supabase (PostgreSQL + Realtime) | Catálogo remoto de pacotes musicais e sincronização de salas multiplayer via WebSockets. |
| **Áudio & Previews** | Howler.js + Web Audio API | Efeitos sonoros de baixa latência (acerto, pulo, contagem regressiva, fim de tempo) e reprodução opcional de trecho curto (5–10s) de referência para o cantarolador. |
| **Testes** | Vitest + Playwright | Testes unitários das regras de domínio (Vitest) e testes ponta a ponta do fluxo de partida mobile (Playwright). |
| **Deploy & CI/CD** | Vercel + Codemagic | Hospedagem contínua do WebApp/PWA na Vercel e pipeline de builds nativos Android/iOS. |

## 3. Estrutura de Pastas Recomendada

```text
parabola/
├── capacitor.config.ts
├── public/
│   ├── sfx/                     # hit.mp3, skip.mp3, tick.mp3, buzzer.mp3
│   └── manifest.webmanifest
├── src/
│   ├── domain/                  # TypeScript PURO (zero imports de React, DOM ou Capacitor)
│   │   ├── types.ts             # Enums, Value Objects e tipos compartilhados
│   │   ├── GameConfig.ts
│   │   ├── Player.ts
│   │   ├── Team.ts
│   │   ├── SongCard.ts
│   │   ├── SongPack.ts
│   │   ├── SongDeck.ts
│   │   ├── TurnTimer.ts
│   │   ├── Round.ts
│   │   └── GameSession.ts
│   ├── application/             # Casos de uso, portas (interfaces) e store Zustand
│   │   ├── ports/
│   │   │   ├── AudioService.ts
│   │   │   ├── DeviceFeedbackService.ts
│   │   │   ├── RoomSyncService.ts
│   │   │   └── CatalogRepository.ts
│   │   └── store/
│   │       └── useGameStore.ts
│   ├── infrastructure/          # Adaptadores concretos (Web, Capacitor, Supabase)
│   │   ├── audio/HowlerAudioService.ts
│   │   ├── device/CapacitorFeedbackService.ts
│   │   ├── device/WebFeedbackService.ts
│   │   ├── sync/LocalSessionSync.ts
│   │   ├── sync/SupabaseSessionSync.ts
│   │   └── catalog/LocalCatalogRepository.ts
│   ├── data/
│   │   └── packs/               # Pacotes JSON embutidos (Manguebeat & MPB, Anos 90, Pop, etc.)
│   └── ui/                      # Componentes React, telas e tema visual
│       ├── screens/             # Home, Lobby, ReadyScreen, RoundScreen, RoundSummary, FinalPodium
│       ├── components/          # SongCardView, CountdownRing, ScoreHeader, SwipeControls
│       └── hooks/
└── tests/
    ├── domain/                  # Testes unitários Vitest
    └── e2e/                     # Fluxos Playwright
```

## 4. Máquina de Estados da Partida

A `GameSession` controla transições explícitas para evitar estados inválidos durante a partida:

1. **`LOBBY`:** Cadastro de equipes, jogadores, seleção de pacotes musicais e ajuste de regras (`GameConfig`).
2. **`READY`:** Tela de passagem de celular ("Passe para [Nome do Cantarolador] — Equipe [X]"). Opcionalmente permite ouvir um preview silencioso/rápido antes de iniciar o relógio.
3. **`IN_ROUND`:** Cronômetro ativo. Exibe `currentCard` apenas para o cantarolador. Ações disponíveis: **Acertou (+1)**, **Pular** (respeitando limite) e **Desfazer última ação**.
4. **`ROUND_SUMMARY`:** Tempo esgotado. Exibe lista das cartas acertadas e puladas para conferência rápida (permite corrigir acertos/erros acidentais antes de confirmar os pontos).
5. **`FINISHED`:** Disparado quando uma equipe atinge `targetScore` (após fechar o ciclo justo de rodadas para todas as equipes) ou quando o host encerra a partida. Exibe pódio e estatísticas.

## 5. Arquitetura de Classes e Contratos TypeScript

### 5.1 Tipos Base (`src/domain/types.ts`)

```ts
export type GameMode = 'PASS_AND_PLAY' | 'ONLINE_ROOM';

export type SessionStatus =
  | 'LOBBY'
  | 'READY'
  | 'IN_ROUND'
  | 'ROUND_SUMMARY'
  | 'FINISHED';

export type PlayerRole = 'HUMMER' | 'GUESSER';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export type SfxType = 'hit' | 'skip' | 'countdown' | 'buzzer' | 'victory';

export type HapticType = 'light' | 'success' | 'warning';
```

### 5.2 Entidades de Domínio (`src/domain/`)

```ts
export interface GameConfigProps {
  roundDurationSec: number;      // padrão: 60
  targetScore: number;           // padrão: 20
  maxSkipsPerRound: number;      // padrão: 3 (-1 para ilimitado)
  selectedPackIds: string[];
  difficulty: Difficulty | 'ALL';
  allowMelodyPreview: boolean;   // permite ouvir trecho curto antes/durante
}

export class GameConfig {
  readonly roundDurationSec: number;
  readonly targetScore: number;
  readonly maxSkipsPerRound: number;
  readonly selectedPackIds: string[];
  readonly difficulty: Difficulty | 'ALL';
  readonly allowMelodyPreview: boolean;

  constructor(props: Partial<GameConfigProps> = {}) {
    this.roundDurationSec = props.roundDurationSec ?? 60;
    this.targetScore = props.targetScore ?? 20;
    this.maxSkipsPerRound = props.maxSkipsPerRound ?? 3;
    this.selectedPackIds = props.selectedPackIds ?? [];
    this.difficulty = props.difficulty ?? 'ALL';
    this.allowMelodyPreview = props.allowMelodyPreview ?? true;
  }

  validate(): void {
    if (this.roundDurationSec < 15) {
      throw new Error('A duração da rodada deve ser de pelo menos 15 segundos.');
    }
    if (this.targetScore < 1) {
      throw new Error('A pontuação alvo deve ser maior que zero.');
    }
    if (this.selectedPackIds.length === 0) {
      throw new Error('Selecione pelo menos um pacote de músicas.');
    }
  }
}

export class Player {
  readonly id: string;
  name: string;
  avatar: string;
  role: PlayerRole;
  isHost: boolean;
  isConnected: boolean;

  constructor(params: {
    id: string;
    name: string;
    avatar?: string;
    isHost?: boolean;
  }) {
    this.id = params.id;
    this.name = params.name;
    this.avatar = params.avatar ?? 'crab';
    this.role = 'GUESSER';
    this.isHost = params.isHost ?? false;
    this.isConnected = true;
  }
}

export class Team {
  readonly id: string;
  name: string;
  color: string;
  players: Player[];
  score: number;
  private currentHummerIndex: number;

  constructor(params: { id: string; name: string; color: string; players?: Player[] }) {
    this.id = params.id;
    this.name = params.name;
    this.color = params.color;
    this.players = params.players ?? [];
    this.score = 0;
    this.currentHummerIndex = 0;
  }

  addPlayer(player: Player): void {
    this.players.push(player);
  }

  getCurrentHummer(): Player {
    if (this.players.length === 0) {
      throw new Error(`Equipe "${this.name}" não possui jogadores.`);
    }
    return this.players[this.currentHummerIndex % this.players.length];
  }

  advanceHummer(): Player {
    this.currentHummerIndex = (this.currentHummerIndex + 1) % Math.max(this.players.length, 1);
    return this.getCurrentHummer();
  }

  addPoints(points: number): void {
    this.score = Math.max(0, this.score + points);
  }
}

export interface SongCard {
  id: string;
  title: string;
  artist: string;
  decade: string;
  genre: string;
  difficulty: Difficulty;
  lyricsHint?: string;   // trecho curto do refrão só para lembrar o ritmo
  previewUrl?: string;   // URL de áudio curto (5-10s)
}

export interface SongPack {
  id: string;
  name: string;
  description: string;
  themeColor: string;
  isCustom: boolean;
  cards: SongCard[];
}

export class SongDeck {
  private drawPile: SongCard[] = [];
  private discardPile: SongCard[] = [];

  loadPacks(packs: SongPack[], difficulty: Difficulty | 'ALL' = 'ALL'): void {
    const allCards = packs.flatMap((pack) => pack.cards);
    const filtered =
      difficulty === 'ALL'
        ? allCards
        : allCards.filter((card) => card.difficulty === difficulty);

    const uniqueById = Array.from(new Map(filtered.map((c) => [c.id, c])).values());
    this.drawPile = uniqueById;
    this.discardPile = [];
    this.shuffle();
  }

  shuffle(): void {
    for (let i = this.drawPile.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.drawPile[i], this.drawPile[j]] = [this.drawPile[j], this.drawPile[i]];
    }
  }

  draw(): SongCard {
    if (this.drawPile.length === 0) {
      this.reshuffleDiscards();
    }
    const card = this.drawPile.pop();
    if (!card) {
      throw new Error('O baralho não possui cartas disponíveis.');
    }
    this.discardPile.push(card);
    return card;
  }

  reshuffleDiscards(): void {
    if (this.discardPile.length === 0) return;
    this.drawPile = [...this.discardPile];
    this.discardPile = [];
    this.shuffle();
  }

  remainingCount(): number {
    return this.drawPile.length;
  }
}

export class TurnTimer {
  readonly durationSec: number;
  remainingMs: number;
  isRunning: boolean;

  constructor(durationSec: number) {
    this.durationSec = durationSec;
    this.remainingMs = durationSec * 1000;
    this.isRunning = false;
  }

  start(): void {
    this.isRunning = true;
  }

  pause(): void {
    this.isRunning = false;
  }

  reset(): void {
    this.remainingMs = this.durationSec * 1000;
    this.isRunning = false;
  }

  tick(deltaMs: number): boolean {
    if (!this.isRunning) return false;
    this.remainingMs = Math.max(0, this.remainingMs - deltaMs);
    if (this.remainingMs === 0) {
      this.isRunning = false;
      return true; // expirou
    }
    return false;
  }
}

export type RoundActionRecord = {
  card: SongCard;
  outcome: 'GUESSED' | 'SKIPPED';
};

export class Round {
  readonly roundNumber: number;
  readonly activeTeamId: string;
  readonly hummerId: string;
  readonly maxSkips: number;
  readonly timer: TurnTimer;

  currentCard: SongCard | null = null;
  history: RoundActionRecord[] = [];

  constructor(params: {
    roundNumber: number;
    activeTeamId: string;
    hummerId: string;
    durationSec: number;
    maxSkips: number;
  }) {
    this.roundNumber = params.roundNumber;
    this.activeTeamId = params.activeTeamId;
    this.hummerId = params.hummerId;
    this.maxSkips = params.maxSkips;
    this.timer = new TurnTimer(params.durationSec);
  }

  get guessedCards(): SongCard[] {
    return this.history.filter((h) => h.outcome === 'GUESSED').map((h) => h.card);
  }

  get skippedCards(): SongCard[] {
    return this.history.filter((h) => h.outcome === 'SKIPPED').map((h) => h.card);
  }

  canSkip(): boolean {
    if (this.maxSkips < 0) return true;
    return this.skippedCards.length < this.maxSkips;
  }

  drawNextCard(deck: SongDeck): SongCard {
    this.currentCard = deck.draw();
    return this.currentCard;
  }

  markGuessed(deck: SongDeck): SongCard {
    if (!this.currentCard) throw new Error('Nenhuma carta ativa na rodada.');
    this.history.push({ card: this.currentCard, outcome: 'GUESSED' });
    return this.drawNextCard(deck);
  }

  markSkipped(deck: SongDeck): SongCard {
    if (!this.currentCard) throw new Error('Nenhuma carta ativa na rodada.');
    if (!this.canSkip()) throw new Error('Limite de pulos atingido nesta rodada.');
    this.history.push({ card: this.currentCard, outcome: 'SKIPPED' });
    return this.drawNextCard(deck);
  }

  toggleOutcome(cardId: string): void {
    const item = this.history.find((h) => h.card.id === cardId);
    if (!item) return;
    item.outcome = item.outcome === 'GUESSED' ? 'SKIPPED' : 'GUESSED';
  }

  calculateRoundPoints(): number {
    return this.guessedCards.length;
  }
}

export class GameSession {
  readonly id: string;
  readonly roomCode: string;
  readonly mode: GameMode;
  status: SessionStatus = 'LOBBY';
  config: GameConfig;
  teams: Team[] = [];
  deck: SongDeck = new SongDeck();
  rounds: Round[] = [];
  currentTeamIndex = 0;

  constructor(params: {
    id: string;
    roomCode: string;
    mode: GameMode;
    config?: GameConfig;
  }) {
    this.id = params.id;
    this.roomCode = params.roomCode;
    this.mode = params.mode;
    this.config = params.config ?? new GameConfig();
  }

  addTeam(team: Team): void {
    this.teams.push(team);
  }

  getActiveTeam(): Team {
    return this.teams[this.currentTeamIndex % this.teams.length];
  }

  getCurrentRound(): Round | null {
    return this.rounds.length > 0 ? this.rounds[this.rounds.length - 1] : null;
  }

  startSession(packs: SongPack[]): void {
    this.config.validate();
    if (this.teams.length < 2) {
      throw new Error('São necessárias pelo menos 2 equipes para iniciar.');
    }
    this.deck.loadPacks(packs, this.config.difficulty);
    this.status = 'READY';
  }

  startNextRound(): Round {
    const team = this.getActiveTeam();
    const hummer = team.getCurrentHummer();
    const round = new Round({
      roundNumber: this.rounds.length + 1,
      activeTeamId: team.id,
      hummerId: hummer.id,
      durationSec: this.config.roundDurationSec,
      maxSkips: this.config.maxSkipsPerRound,
    });
    round.drawNextCard(this.deck);
    round.timer.start();
    this.rounds.push(round);
    this.status = 'IN_ROUND';
    return round;
  }

  endActiveRound(): void {
    const round = this.getCurrentRound();
    if (!round) return;
    round.timer.pause();
    this.status = 'ROUND_SUMMARY';
  }

  commitRoundAndAdvance(): void {
    const round = this.getCurrentRound();
    if (!round) return;

    const team = this.teams.find((t) => t.id === round.activeTeamId);
    if (team) {
      team.addPoints(round.calculateRoundPoints());
      team.advanceHummer();
    }

    const completedFullCycle = (this.currentTeamIndex + 1) % this.teams.length === 0;
    const hasReachedTarget = this.teams.some((t) => t.score >= this.config.targetScore);

    if (completedFullCycle && hasReachedTarget) {
      this.status = 'FINISHED';
      return;
    }

    this.currentTeamIndex = (this.currentTeamIndex + 1) % this.teams.length;
    this.status = 'READY';
  }

  getLeaderboard(): Team[] {
    return [...this.teams].sort((a, b) => b.score - a.score);
  }
}
```

### 5.3 Portas de Serviços e Adaptadores (`src/application/ports/`)

```ts
export interface AudioService {
  playSfx(type: SfxType): void;
  playPreview(url: string, maxSeconds?: number): Promise<void>;
  stopPreview(): void;
  setMuted(muted: boolean): void;
}

export interface DeviceFeedbackService {
  vibrate(type: HapticType): Promise<void>;
  keepScreenAwake(enabled: boolean): Promise<void>;
}

export interface RoomSyncService {
  createRoom(sessionSnapshot: unknown): Promise<string>;
  joinRoom(roomCode: string, player: Player): Promise<void>;
  broadcastState(roomCode: string, sessionSnapshot: unknown): Promise<void>;
  subscribe(roomCode: string, onUpdate: (snapshot: unknown) => void): () => void;
}

export interface CatalogRepository {
  getPacks(): Promise<SongPack[]>;
  getPacksByIds(ids: string[]): Promise<SongPack[]>;
  saveCustomPack(pack: SongPack): Promise<void>;
}
```

## 6. Regras de Engenharia e Convenções para o Cursor

Siga estas diretrizes ao gerar ou refatorar código no repositório:

- **Domínio isolado:** Arquivos dentro de `src/domain/` devem conter apenas TypeScript puro. Nunca importe `react`, `zustand`, `window`, `localStorage`, `@capacitor/*` ou `@supabase/*` nessa pasta.
- **Portabilidade por abstração:** Sempre acesse áudio, vibração, wake-lock e persistência através das interfaces em `src/application/ports/`. Selecione o adaptador Web ou Capacitor em tempo de execução usando `Capacitor.isNativePlatform()`.
- **UX pensada para festa (Mobile-First):**
  - Priorize botões grandes na zona inferior da tela (alcançáveis com o polegar) para **Acertou** (verde/destaque) e **Pular** (neutro/laranja).
  - Suporte gestos de arrastar carta (direita = acertou, esquerda = pulou) além dos botões clicáveis.
  - Ative `keepScreenAwake(true)` ao entrar em `IN_ROUND` e desative em `ROUND_SUMMARY` / `FINISHED`.
  - Dispare feedback sonoro e tátil nos últimos 10 segundos do cronômetro e no encerramento da rodada.
- **Resiliência offline:** O modo `PASS_AND_PLAY` deve funcionar 100% sem rede, com pacotes JSON embutidos e estado salvo continuamente em `localStorage`.
- **Cobertura de testes:** Toda alteração de regra em `GameSession`, `Round` ou `SongDeck` deve vir acompanhada de testes unitários em `tests/domain/`.

## 7. Roadmap Sugerido de Implementação

- **Fase 1 — Núcleo e MVP Passa-o-Celular (WebApp/PWA):** Implementar `src/domain`, `useGameStore`, 3 a 4 pacotes musicais iniciais em JSON (incluindo *Manguebeat & Recife*), telas de Lobby, Ready, Round, Summary e Pódio, além de `HowlerAudioService` e PWA offline.
- **Fase 2 — Polimento de Experiência:** Gestos de swipe com Framer Motion, preview opcional de melodia (5–10s), criador de pacotes personalizados pelo usuário e identidade visual inspirada no Manguebeat.
- **Fase 3 — Empacotamento Nativo (Android & iOS):** Configurar Capacitor, conectar `CapacitorFeedbackService` (`Haptics` + `KeepAwake`), ícones, splash screen e builds de teste (TestFlight / Google Play Internal Testing).
- **Fase 4 — Multiplayer em Tempo Real:** Conectar `SupabaseSessionSync` para salas com código de 4 letras, permitindo jogar com cada amigo no seu próprio celular e sincronizar novos pacotes da nuvem.

export type ElementType = 'fuego' | 'agua' | 'tierra' | 'aire';
export type SealId = 1 | 2 | 3 | 4 | 5 | 6;
export type GameScreen = 'title' | 'lobby' | 'playing' | 'gameover';
export type GameMode = 'ai' | 'pvp_host' | 'pvp_guest';
export type RoomRole = 'host' | 'guest';

export interface RoomMember {
  id: string;
  name: string;
  role: RoomRole;
  ready: boolean;
  joinedAt: number;
}

export interface LobbySnapshot {
  roomCode: string;
  isHost: boolean;
  localId: string;
  members: RoomMember[];
  canStart: boolean;
}

export interface SealDef {
  id: SealId;
  name: string;
  glyph: string;
  color: string;
}

export interface TechniqueDef {
  id: string;
  name: string;
  element: ElementType;
  tier: 'basica' | 'definitiva';
  seals: SealId[];
  spiritCost: number;
  damage: number;
  description: string;
  color: string;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface FighterState {
  id: string;
  name: string;
  isLocal: boolean;
  pos: Vec3;
  vel: Vec3;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  spirit: number;
  maxSpirit: number;
  grounded: boolean;
  dashTimer: number;
  dashCooldown: number;
  dashDir: Vec3;
  shieldTimer: number;
  slowTimer: number;
  stunTimer: number;
  castAnimTimer: number;
  castElement: ElementType | null;
  hitFlash: number;
  alive: boolean;
  sealQueue: SealId[];
}

export interface MatchStats {
  damageDealt: number;
  techniquesCast: number;
  sealsWoven: number;
  wins: number;
  rivalWins: number;
}

export interface ObstacleBox {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  temporary?: boolean;
  expiresAt?: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    mode: GameMode;
    score: number;
    lives: number;
    roomCode: string | null;
    playerName: string;
    lobby: LobbySnapshot | null;
    player: {
      x: number;
      y: number;
      z: number;
      hp: number;
      spirit: number;
      seals: SealId[];
    };
    rival: {
      x: number;
      y: number;
      z: number;
      hp: number;
    };
    stats: MatchStats;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startAiMatch(): void;
  createPrivateRoom(): string;
  joinPrivateRoom(code: string): void;
  castTechniqueById(id: string): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        getItem(key: string): Promise<string | null>;
        setItem(key: string, value: string): Promise<void>;
      };
      gamepad?: any;
      multiplayer?: any;
    };
  }
}

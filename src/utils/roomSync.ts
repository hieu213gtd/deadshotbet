import { ItemInstance, ShellType, TurnOwner } from '../types/game';

const ROOM_STORAGE_PREFIX = 'van_cuoc_room_';

export interface SyncedMatchState {
  version: number;
  roomCode: string;
  hostJoined: boolean;
  guestJoined: boolean;
  p1Hp: number;
  p2Hp: number;
  maxHp: number;
  p1Items: ItemInstance[];
  p2Items: ItemInstance[];
  chamber: ShellType[];
  spentShells: ShellType[];
  turn: 'P1' | 'P2';
  overcharged: boolean;
  allInActive: boolean;
  p1AllInUsedRound: boolean;
  p2AllInUsedRound: boolean;
  p1Cuffed: boolean;
  p2Cuffed: boolean;
  p1Peeked: ShellType | null;
  p2Peeked: ShellType | null;
  lastActionText: string;
  lastBluff?: {
    id: number;
    sender: 'P1' | 'P2';
    text: string;
  };
  lastShot?: {
    id: number;
    shooter: 'P1' | 'P2';
    target: 'P1' | 'P2';
    shell: ShellType;
    damage: number;
  };
  winner: 'P1' | 'P2' | null;
  updatedAt: number;
}

export function generateRoomCode(): string {
  return String(1000 + Math.floor(Math.random() * 9000));
}

export function readRoomState(roomCode: string): SyncedMatchState | null {
  try {
    const raw = localStorage.getItem(`${ROOM_STORAGE_PREFIX}${roomCode}`);
    if (!raw) return null;
    return JSON.parse(raw) as SyncedMatchState;
  } catch {
    return null;
  }
}

export function writeRoomState(state: SyncedMatchState): void {
  try {
    localStorage.setItem(`${ROOM_STORAGE_PREFIX}${state.roomCode}`, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function createRoomBroadcastChannel(roomCode: string): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  return new BroadcastChannel(`van_cuoc_channel_${roomCode}`);
}

export function mapRoleToTurnOwner(myRole: 'P1' | 'P2', turn: 'P1' | 'P2'): TurnOwner {
  return turn === myRole ? 'PLAYER' : 'BOSS';
}

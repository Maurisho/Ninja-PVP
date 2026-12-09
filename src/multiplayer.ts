import { RoomMember, RoomRole, SealId, Vec3 } from './types';

export interface NetMessage {
  msgId: string;
  type:
    | 'hello'
    | 'presence'
    | 'start_match'
    | 'return_lobby'
    | 'state'
    | 'cast'
    | 'hit'
    | 'rematch'
    | 'leave';
  senderId: string;
  roomCode: string;
  payload?: any;
}

export interface NetCallbacks {
  onMembersChanged: (members: RoomMember[]) => void;
  onMatchStart: (members: RoomMember[]) => void;
  onReturnToLobby: () => void;
  onPeerDisconnected: (memberId: string, remaining: RoomMember[]) => void;
  onRemoteState: (data: {
    pos: Vec3;
    vel: Vec3;
    yaw: number;
    hp: number;
    spirit: number;
    seals: SealId[];
    shieldTimer: number;
    slowTimer: number;
    dashTimer: number;
  }) => void;
  onRemoteCast: (data: { techniqueId: string; origin: Vec3; dir: Vec3; targetPos: Vec3 }) => void;
  onRemoteDamage: (data: { amount: number; knockback: Vec3; slow?: number }) => void;
  onRemoteRematch: () => void;
}

interface TrackedMember extends RoomMember {
  lastSeen: number;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const HEARTBEAT_MS = 1400;
const STALE_TIMEOUT_MS = 7000;

export function generateRoomCode(length = 5): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export class PrivateRoomSession {
  public readonly roomCode: string;
  public readonly role: RoomRole;
  public readonly peerId: string;

  private playerName: string;
  private ready = false;
  private joinedAt: number;
  private members = new Map<string, TrackedMember>();
  private seenMsgIds: string[] = [];
  private seenMsgSet = new Set<string>();
  private lastMatchId: string | null = null;
  private msgSeq = 0;

  private channel: BroadcastChannel | null = null;
  private callbacks: NetCallbacks;
  private storageHandler: ((ev: StorageEvent) => void) | null = null;
  private unloadHandler: (() => void) | null = null;
  private storageKey: string;
  private heartbeatInterval: number | null = null;
  private disposed = false;

  constructor(roomCode: string, role: RoomRole, playerName: string, callbacks: NetCallbacks) {
    this.roomCode = roomCode.trim().toUpperCase();
    this.role = role;
    this.playerName = playerName;
    this.joinedAt = Date.now();
    this.peerId = `${role}_${Math.random().toString(36).slice(2, 8)}`;
    this.callbacks = callbacks;
    this.storageKey = `sombra_sellos_room_${this.roomCode}`;

    this.members.set(this.peerId, {
      id: this.peerId,
      name: this.playerName,
      role: this.role,
      ready: this.ready,
      joinedAt: this.joinedAt,
      lastSeen: Date.now(),
    });

    // Layer 1: BroadcastChannel (fast, zero-latency cross-tab same-origin PVP)
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(`sombra-sellos-${this.roomCode}`);
        this.channel.onmessage = (ev: MessageEvent) => {
          this.handleMessage(ev.data as NetMessage);
        };
      } catch {
        this.channel = null;
      }
    }

    // Layer 2: localStorage event relay fallback
    this.storageHandler = (ev: StorageEvent) => {
      if (ev.key !== this.storageKey || !ev.newValue) return;
      try {
        const msg = JSON.parse(ev.newValue) as NetMessage;
        this.handleMessage(msg);
      } catch {
        // Ignore malformed messages
      }
    };
    window.addEventListener('storage', this.storageHandler);

    this.unloadHandler = () => {
      this.send({ type: 'leave' });
    };
    window.addEventListener('beforeunload', this.unloadHandler);

    // Announce presence to existing members in the room
    this.send({ type: 'hello', payload: this.getSelfPresence() });

    // Periodic heartbeat + stale peer pruning
    this.heartbeatInterval = window.setInterval(() => {
      if (this.disposed) return;
      const now = Date.now();
      const self = this.members.get(this.peerId);
      if (self) self.lastSeen = now;

      this.send({ type: 'presence', payload: this.getSelfPresence() });

      let pruned = false;
      for (const [id, m] of this.members.entries()) {
        if (id !== this.peerId && now - m.lastSeen > STALE_TIMEOUT_MS) {
          this.members.delete(id);
          pruned = true;
          this.callbacks.onPeerDisconnected(id, this.getMembers());
        }
      }
      if (pruned) {
        this.emitMembersChanged();
      }
    }, HEARTBEAT_MS);
  }

  public get connected(): boolean {
    return this.members.size >= 2;
  }

  public get isReady(): boolean {
    return this.ready;
  }

  public getMembers(): RoomMember[] {
    return Array.from(this.members.values())
      .sort((a, b) => {
        if (a.role !== b.role) return a.role === 'host' ? -1 : 1;
        if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
        return a.id.localeCompare(b.id);
      })
      .map(({ id, name, role, ready, joinedAt }) => ({ id, name, role, ready, joinedAt }));
  }

  public canStartMatch(): boolean {
    if (this.role !== 'host') return false;
    if (this.members.size < 2) return false;
    for (const m of this.members.values()) {
      if (!m.ready) return false;
    }
    return true;
  }

  public setPlayerName(name: string): void {
    if (!name || name === this.playerName) return;
    this.playerName = name;
    const self = this.members.get(this.peerId);
    if (self) {
      self.name = name;
      self.lastSeen = Date.now();
    }
    this.emitMembersChanged();
    this.send({ type: 'presence', payload: this.getSelfPresence() });
  }

  public setReady(ready: boolean): void {
    if (this.ready === ready) return;
    this.ready = ready;
    const self = this.members.get(this.peerId);
    if (self) {
      self.ready = ready;
      self.lastSeen = Date.now();
    }
    this.emitMembersChanged();
    this.send({ type: 'presence', payload: this.getSelfPresence() });
  }

  public toggleReady(): boolean {
    this.setReady(!this.ready);
    return this.ready;
  }

  public startMatch(): boolean {
    if (!this.canStartMatch()) return false;
    const matchId = `${this.peerId}_${Date.now()}`;
    this.lastMatchId = matchId;
    const members = this.getMembers();
    this.send({
      type: 'start_match',
      payload: { matchId, members },
    });
    this.callbacks.onMatchStart(members);
    return true;
  }

  public returnToLobby(): void {
    this.ready = false;
    const self = this.members.get(this.peerId);
    if (self) {
      self.ready = false;
      self.lastSeen = Date.now();
    }
    this.send({ type: 'return_lobby', payload: this.getSelfPresence() });
    this.emitMembersChanged();
  }

  private getSelfPresence(): RoomMember {
    return {
      id: this.peerId,
      name: this.playerName,
      role: this.role,
      ready: this.ready,
      joinedAt: this.joinedAt,
    };
  }

  private emitMembersChanged(): void {
    this.callbacks.onMembersChanged(this.getMembers());
  }

  private rememberMsgId(msgId: string): boolean {
    if (!msgId) return true;
    if (this.seenMsgSet.has(msgId)) return false;
    this.seenMsgSet.add(msgId);
    this.seenMsgIds.push(msgId);
    if (this.seenMsgIds.length > 96) {
      const oldest = this.seenMsgIds.shift();
      if (oldest) this.seenMsgSet.delete(oldest);
    }
    return true;
  }

  private upsertRemoteMember(senderId: string, payload: any): boolean {
    if (!payload || typeof payload.name !== 'string') return false;
    const now = Date.now();
    const role: RoomRole = payload.role === 'host' ? 'host' : 'guest';
    const ready = Boolean(payload.ready);
    const joinedAt = typeof payload.joinedAt === 'number' ? payload.joinedAt : now;
    const existing = this.members.get(senderId);

    if (!existing) {
      this.members.set(senderId, {
        id: senderId,
        name: payload.name,
        role,
        ready,
        joinedAt,
        lastSeen: now,
      });
      return true;
    }

    const changed =
      existing.name !== payload.name ||
      existing.role !== role ||
      existing.ready !== ready;
    existing.name = payload.name;
    existing.role = role;
    existing.ready = ready;
    existing.lastSeen = now;
    return changed;
  }

  private handleMessage(msg: NetMessage): void {
    if (this.disposed) return;
    if (!msg || msg.senderId === this.peerId || msg.roomCode !== this.roomCode) return;
    if (!this.rememberMsgId(msg.msgId)) return;

    if (msg.type === 'hello') {
      const changed = this.upsertRemoteMember(msg.senderId, msg.payload);
      // Reply with our own presence so the newcomer learns about us immediately
      this.send({ type: 'presence', payload: this.getSelfPresence() });
      if (changed) {
        this.emitMembersChanged();
      }
    } else if (msg.type === 'presence') {
      const changed = this.upsertRemoteMember(msg.senderId, msg.payload);
      if (changed) {
        this.emitMembersChanged();
      }
    } else if (msg.type === 'start_match') {
      const matchId = msg.payload?.matchId ?? null;
      if (matchId && matchId === this.lastMatchId) return;
      this.lastMatchId = matchId;
      if (Array.isArray(msg.payload?.members)) {
        for (const m of msg.payload.members as RoomMember[]) {
          if (m.id && m.id !== this.peerId) {
            this.upsertRemoteMember(m.id, m);
          }
        }
      }
      this.callbacks.onMatchStart(this.getMembers());
    } else if (msg.type === 'return_lobby') {
      this.upsertRemoteMember(msg.senderId, { ...(msg.payload ?? {}), ready: false });
      this.ready = false;
      const self = this.members.get(this.peerId);
      if (self) self.ready = false;
      this.emitMembersChanged();
      this.callbacks.onReturnToLobby();
    } else if (msg.type === 'state' && msg.payload) {
      const m = this.members.get(msg.senderId);
      if (m) m.lastSeen = Date.now();
      this.callbacks.onRemoteState(msg.payload);
    } else if (msg.type === 'cast' && msg.payload) {
      this.callbacks.onRemoteCast(msg.payload);
    } else if (msg.type === 'hit' && msg.payload) {
      this.callbacks.onRemoteDamage(msg.payload);
    } else if (msg.type === 'rematch') {
      this.callbacks.onRemoteRematch();
    } else if (msg.type === 'leave') {
      if (this.members.delete(msg.senderId)) {
        const remaining = this.getMembers();
        this.emitMembersChanged();
        this.callbacks.onPeerDisconnected(msg.senderId, remaining);
      }
    }
  }

  public send(partial: Omit<NetMessage, 'senderId' | 'roomCode' | 'msgId'>): void {
    const msg: NetMessage = {
      ...partial,
      msgId: `${this.peerId}_${++this.msgSeq}_${Date.now()}`,
      senderId: this.peerId,
      roomCode: this.roomCode,
    };
    if (this.channel) {
      try {
        this.channel.postMessage(msg);
      } catch {
        // Ignore
      }
    }
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify({ ...msg, _t: Date.now() }));
    } catch {
      // Sandboxed iframe without localStorage
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.send({ type: 'leave' });
    if (this.heartbeatInterval !== null) {
      window.clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    if (this.storageHandler) {
      window.removeEventListener('storage', this.storageHandler);
      this.storageHandler = null;
    }
    if (this.unloadHandler) {
      window.removeEventListener('beforeunload', this.unloadHandler);
      this.unloadHandler = null;
    }
  }
}

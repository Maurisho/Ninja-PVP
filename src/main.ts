import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import {
  FighterState,
  GameMode,
  GameScreen,
  LobbySnapshot,
  MatchStats,
  ObstacleBox,
  RoomMember,
  SealId,
  TechniqueDef,
  Vec3,
} from './types';
import { ELEMENT_COLORS, findExactTechnique, SEALS, TECHNIQUES } from './seals';
import { buildRuinsArena, ArenaData } from './arena';
import {
  createFighterVisual,
  FighterVisual,
  preloadMonkModel,
  triggerSealPoseVisual,
  updateFighterVisual,
} from './fighter';
import { VfxManager } from './vfx';
import { AudioManager } from './audio';
import { generateRoomCode, PrivateRoomSession } from './multiplayer';
import { MartialAiController } from './ai';
import { GameUi } from './ui';
import {
  generateDefaultPlayerName,
  loadProfile,
  sanitizePlayerName,
  saveProfile,
} from './platform';

const FIXED_DT = 1 / 60;
const GRAVITY = 24;
const MOVE_SPEED = 8.4;
const DASH_SPEED = 20.5;
const DASH_DURATION = 0.22;
const DASH_COOLDOWN = 1.8;
const JUMP_SPEED = 9.8;
const SPIRIT_REGEN_PER_SEC = 11.5;
const PLAYER_RADIUS = 0.55;
const ROUND_DURATION = 180;

function createFighterState(id: string, name: string, isLocal: boolean, spawn: Vec3, yaw: number): FighterState {
  return {
    id,
    name,
    isLocal,
    pos: { ...spawn },
    vel: { x: 0, y: 0, z: 0 },
    yaw,
    pitch: 0.14,
    hp: 100,
    maxHp: 100,
    spirit: 100,
    maxSpirit: 100,
    grounded: true,
    dashTimer: 0,
    dashCooldown: 0,
    dashDir: { x: 0, y: 0, z: -1 },
    shieldTimer: 0,
    slowTimer: 0,
    stunTimer: 0,
    castAnimTimer: 0,
    castElement: null,
    hitFlash: 0,
    alive: true,
    sealQueue: [],
  };
}

class SombraSellosGame {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private timer = new THREE.Timer();
  private accumulator = 0;

  private rapierWorld!: RAPIER.World;
  private arena!: ArenaData;
  private vfx: VfxManager;
  private audio: AudioManager;
  private ui: GameUi;
  private ai = new MartialAiController();
  private roomSession: PrivateRoomSession | null = null;

  private screen: GameScreen = 'title';
  private mode: GameMode = 'ai';
  private paused = false;
  private roundTime = ROUND_DURATION;
  private titleOrbitAngle = 0.35;
  private netSyncAccum = 0;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private defaultPlayerName = generateDefaultPlayerName();
  private playerName = '';

  private player: FighterState;
  private rival: FighterState;
  private playerVis!: FighterVisual;
  private rivalVis!: FighterVisual;

  private stats: MatchStats = {
    damageDealt: 0,
    techniquesCast: 0,
    sealsWoven: 0,
    wins: 0,
    rivalWins: 0,
  };

  // Input state
  private keys = new Set<string>();
  private pointerLocked = false;
  private pointerLockIgnoreUntil = 0;
  private pointerLockSkipEvents = 0;
  private mouseDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private gamepadStickArmed = new Map<number, { left: boolean; right: boolean }>();
  private camYaw = Math.PI; // Facing -Z (north toward rival & temple archway)
  private camPitch = 0.24;
  private camPosSmooth = new THREE.Vector3(0, 4.2, 20.5);
  private camLookSmooth = new THREE.Vector3(0, 1.5, 0);

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1f1c2b);
    this.scene.fog = new THREE.FogExp2(0x282334, 0.0115);

    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 220);

    // Balanced golden-twilight lighting for crisp low-poly silhouettes
    const hemi = new THREE.HemisphereLight(0xffe1be, 0x303b59, 1.55);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffd09c, 2.9);
    sun.position.set(22, 34, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 95;
    sun.shadow.camera.left = -30;
    sun.shadow.camera.right = 30;
    sun.shadow.camera.top = 30;
    sun.shadow.camera.bottom = -30;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x7ca7e8, 0.85);
    rim.position.set(-20, 16, -24);
    this.scene.add(rim);

    this.vfx = new VfxManager(this.scene);
    this.audio = new AudioManager();

    this.player = createFighterState('local', this.getDisplayName(), true, { x: 0, y: 0, z: 13.5 }, Math.PI);
    this.rival = createFighterState('rival', 'Rival (IA)', false, { x: 0, y: 0, z: -13.5 }, 0);

    this.ui = new GameUi({
      onStartAi: () => {
        this.audio.unlockAndStartBgm();
        this.startAiMatch();
      },
      onCreateRoom: () => {
        this.audio.unlockAndStartBgm();
        this.createPrivateRoom();
      },
      onJoinRoom: (code) => {
        this.audio.unlockAndStartBgm();
        this.joinPrivateRoom(code);
      },
      onPlayerNameChange: (rawName) => {
        this.setPlayerName(rawName);
      },
      onToggleReady: () => {
        this.audio.unlockAndStartBgm();
        if (this.roomSession) {
          this.roomSession.toggleReady();
          this.refreshLobbyUi();
        }
      },
      onStartRoomMatch: () => {
        this.audio.unlockAndStartBgm();
        if (this.roomSession) {
          this.roomSession.startMatch();
        }
      },
      onReturnToLobby: () => {
        if (this.roomSession) {
          this.roomSession.returnToLobby();
          this.setScreen('lobby');
          this.refreshLobbyUi();
        } else {
          this.setScreen('title');
        }
      },
      onLobbyBack: () => {
        this.leaveRoom();
        this.setScreen('title');
      },
      onCopyCode: () => {
        if (this.roomSession) {
          this.copyText(this.roomSession.roomCode);
          this.ui.setCopyFeedback();
        }
      },
      onToggleMute: () => this.audio.toggleMute(),
      onExitToMenu: () => {
        this.leaveRoom();
        this.exitPointerLock();
        this.setScreen('title');
      },
      onRematch: () => {
        if (this.roomSession?.connected) {
          this.roomSession.send({ type: 'rematch' });
        }
        this.resetRound();
        this.setScreen('playing');
      },
      onSealClick: (id) => {
        if (this.screen === 'playing') {
          this.audio.unlockAndStartBgm();
          this.queueSeal(id);
        }
      },
    });
    this.ui.setPlayerNameInputs(this.defaultPlayerName);

    this.bindEvents();
    this.registerWindowHandle();
  }

  public async init(): Promise<void> {
    await RAPIER.init();
    this.rapierWorld = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });

    const [arenaData] = await Promise.all([
      buildRuinsArena(this.scene, RAPIER, this.rapierWorld),
      preloadMonkModel(),
      loadProfile().then((p) => {
        this.stats.wins = p.wins;
        if (p.playerName) {
          this.playerName = p.playerName;
          this.player.name = this.getDisplayName();
          this.ui.setPlayerNameInputs(this.playerName);
        }
      }),
    ]);
    this.arena = arenaData;

    this.playerVis = createFighterVisual(this.scene, true);
    this.rivalVis = createFighterVisual(this.scene, false);
    updateFighterVisual(this.playerVis, this.player, this.camera, 0);
    updateFighterVisual(this.rivalVis, this.rival, this.camera, 0);

    this.setScreen('title');
    const title = document.getElementById('title-overlay')!;
    title.inert = false;
    title.removeAttribute('aria-busy');
    this.syncWindowState();
    this.animate(0);
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });

    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.paused = false;
    });

    window.addEventListener('keydown', (e) => {
      // Allow typing room code cleanly
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;

      if (e.code === 'Tab' || e.code === 'KeyH') {
        if (this.screen === 'playing') {
          e.preventDefault();
          const open = this.ui.toggleGuide();
          if (open) this.exitPointerLock();
        }
        return;
      }

      if (this.screen !== 'playing' || this.ui.isGuideOpen()) return;
      this.audio.unlockAndStartBgm();
      this.keys.add(e.code);

      if (e.code === 'Space') {
        e.preventDefault();
        if (this.player.grounded && this.player.alive && this.player.stunTimer <= 0) {
          this.player.vel.y = JUMP_SPEED;
          this.player.grounded = false;
        }
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.triggerDash(this.player);
      } else if (e.code.startsWith('Digit')) {
        const n = Number(e.code.replace('Digit', ''));
        if (n >= 1 && n <= 6) {
          this.queueSeal(n as SealId);
        }
      } else if (e.code === 'KeyE' || e.code === 'Enter') {
        this.tryCastQueuedSeal();
      } else if (e.code === 'KeyQ' || e.code === 'Backspace') {
        if (this.player.sealQueue.length > 0) {
          this.player.sealQueue = [];
          this.audio.play('cancel');
        }
      } else if (e.code === 'KeyM') {
        this.audio.toggleMute();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.screen !== 'playing' || this.ui.isGuideOpen()) return;
      this.audio.unlockAndStartBgm();
      if (e.button === 2) {
        this.tryCastQueuedSeal();
      } else if (e.button === 0) {
        this.mouseDragging = !this.pointerLocked;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        if (!this.pointerLocked && this.canvas.requestPointerLock) {
          try {
            const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch {
            // Pointer lock optional
          }
        }
      }
    });

    window.addEventListener('mouseup', () => {
      this.mouseDragging = false;
    });

    window.addEventListener('blur', () => {
      this.mouseDragging = false;
      this.keys.clear();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.mouseDragging = false;
        this.keys.clear();
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (this.screen !== 'playing' || this.ui.isGuideOpen()) return;
      const isLocked = this.pointerLocked && document.pointerLockElement === this.canvas;
      if (isLocked) {
        if (this.pointerLockSkipEvents > 0 || performance.now() < this.pointerLockIgnoreUntil) {
          if (this.pointerLockSkipEvents > 0) this.pointerLockSkipEvents -= 1;
          return;
        }
        const rawX = e.movementX;
        const rawY = e.movementY;
        if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) return;
        // Ignore browser pointer-lock recenter/warp spikes
        if (Math.abs(rawX) > 250 || Math.abs(rawY) > 250) return;
        const mx = THREE.MathUtils.clamp(rawX, -120, 120);
        const my = THREE.MathUtils.clamp(rawY, -120, 120);
        this.camYaw -= mx * 0.0028;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + my * 0.0024, -0.22, 0.72);
      } else if (this.mouseDragging) {
        if ((e.buttons & 1) === 0) {
          this.mouseDragging = false;
          return;
        }
        const dx = THREE.MathUtils.clamp(e.clientX - this.lastMouseX, -120, 120);
        const dy = THREE.MathUtils.clamp(e.clientY - this.lastMouseY, -120, 120);
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.camYaw -= dx * 0.0045;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0038, -0.22, 0.72);
      }
    });

    document.addEventListener('pointerlockchange', () => {
      const nowLocked = document.pointerLockElement === this.canvas;
      if (nowLocked && !this.pointerLocked) {
        this.pointerLockIgnoreUntil = performance.now() + 80;
        this.pointerLockSkipEvents = 2;
      }
      this.pointerLocked = nowLocked;
      this.mouseDragging = false;
    });
  }

  private exitPointerLock(): void {
    if (document.pointerLockElement && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore
      }
    }
    this.pointerLocked = false;
    this.mouseDragging = false;
  }

  private copyText(text: string): void {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
  }

  private setScreen(s: GameScreen): void {
    this.screen = s;
    this.ui.setScreen(s);
    this.syncWindowState();
  }

  private getDisplayName(): string {
    const clean = sanitizePlayerName(this.playerName);
    return clean || this.defaultPlayerName;
  }

  public setPlayerName(rawName: string): void {
    this.playerName = sanitizePlayerName(rawName);
    const display = this.getDisplayName();
    this.player.name = display;
    if (this.roomSession) {
      this.roomSession.setPlayerName(display);
      this.refreshLobbyUi();
    }
    saveProfile({
      wins: this.stats.wins,
      matches: this.stats.wins + this.stats.rivalWins,
      playerName: this.playerName || undefined,
    }).catch(() => {});
    this.syncWindowState();
  }

  private getLobbySnapshot(): LobbySnapshot | null {
    if (!this.roomSession) return null;
    return {
      roomCode: this.roomSession.roomCode,
      isHost: this.roomSession.role === 'host',
      localId: this.roomSession.peerId,
      members: this.roomSession.getMembers(),
      canStart: this.roomSession.canStartMatch(),
    };
  }

  private refreshLobbyUi(): void {
    const snap = this.getLobbySnapshot();
    if (snap) {
      this.ui.updateLobby(snap);
    }
    this.syncWindowState();
  }

  public startAiMatch(): void {
    this.leaveRoom();
    this.mode = 'ai';
    this.rival.name = 'Rival (IA)';
    this.resetRound();
    this.setScreen('playing');
    this.ui.showCallout('¡DUELO INICIADO — TEJE TUS SELLOS!', '#f8d483');
  }

  public createPrivateRoom(): string {
    this.leaveRoom();
    const code = generateRoomCode(5);
    this.mode = 'pvp_host';
    this.setupRoomSession(code, 'host');
    this.setScreen('lobby');
    this.refreshLobbyUi();
    return code;
  }

  public joinPrivateRoom(code: string): void {
    this.leaveRoom();
    const clean = code.trim().toUpperCase();
    this.mode = 'pvp_guest';
    this.setupRoomSession(clean, 'guest');
    this.setScreen('lobby');
    this.refreshLobbyUi();
  }

  private setupRoomSession(code: string, role: 'host' | 'guest'): void {
    this.roomSession = new PrivateRoomSession(code, role, this.getDisplayName(), {
      onMembersChanged: () => {
        if (this.screen === 'lobby') {
          this.refreshLobbyUi();
        } else {
          this.syncWindowState();
        }
      },
      onMatchStart: (members: RoomMember[]) => {
        const localId = this.roomSession?.peerId;
        const rivalMember = members.find((m) => m.id !== localId);
        this.rival.name =
          rivalMember?.name || (role === 'host' ? 'Rival (Invitado)' : 'Rival (Anfitrión)');
        this.resetRound();
        this.setScreen('playing');
        this.ui.showCallout(`¡DUELO PVP INICIADO — SALA ${code}!`, '#34d399');
      },
      onReturnToLobby: () => {
        this.exitPointerLock();
        this.setScreen('lobby');
        this.refreshLobbyUi();
      },
      onPeerDisconnected: (_memberId, remaining) => {
        if (this.screen === 'lobby') {
          this.refreshLobbyUi();
        } else if (this.screen === 'playing' && remaining.length < 2) {
          this.ui.showCallout('Rival desconectado — IA toma el control', '#fbbf24');
          this.mode = 'ai';
          this.rival.name = 'Rival (IA)';
        }
      },
      onRemoteState: (data) => {
        this.rival.pos.x += (data.pos.x - this.rival.pos.x) * 0.45;
        this.rival.pos.y += (data.pos.y - this.rival.pos.y) * 0.45;
        this.rival.pos.z += (data.pos.z - this.rival.pos.z) * 0.45;
        this.rival.vel = { ...data.vel };
        this.rival.yaw = data.yaw;
        this.rival.hp = data.hp;
        this.rival.spirit = data.spirit;
        this.rival.sealQueue = [...data.seals];
        this.rival.shieldTimer = data.shieldTimer;
        this.rival.slowTimer = data.slowTimer;
        this.rival.dashTimer = data.dashTimer;
      },
      onRemoteCast: (data) => {
        const tech = TECHNIQUES.find((t) => t.id === data.techniqueId);
        if (tech) {
          this.executeTechnique(this.rival, tech, data.origin, data.dir, data.targetPos, false);
        }
      },
      onRemoteDamage: (data) => {
        this.applyDamage(this.player, data.amount, data.knockback, data.slow ?? 0, false);
      },
      onRemoteRematch: () => {
        this.resetRound();
        this.setScreen('playing');
      },
    });
  }

  private leaveRoom(): void {
    if (this.roomSession) {
      this.roomSession.dispose();
      this.roomSession = null;
    }
  }

  private resetRound(): void {
    this.vfx.clearAll();
    this.ai.reset();
    this.roundTime = ROUND_DURATION;

    const isGuest = this.mode === 'pvp_guest';
    const localSpawn: Vec3 = isGuest ? { x: 0, y: 0, z: -13.5 } : { x: 0, y: 0, z: 13.5 };
    const rivalSpawn: Vec3 = isGuest ? { x: 0, y: 0, z: 13.5 } : { x: 0, y: 0, z: -13.5 };
    const localYaw = isGuest ? 0 : Math.PI;
    const rivalYaw = isGuest ? Math.PI : 0;

    this.player = createFighterState('local', this.getDisplayName(), true, localSpawn, localYaw);
    this.rival = createFighterState('rival', this.rival.name, false, rivalSpawn, rivalYaw);

    this.camYaw = localYaw;
    this.camPitch = 0.22;
    this.camPosSmooth.set(localSpawn.x, 4.2, localSpawn.z + (isGuest ? -6.5 : 6.5));
    this.camLookSmooth.set(0, 1.5, 0);
    this.mouseDragging = false;
    this.gamepadStickArmed.clear();
    this.keys.clear();
  }

  private queueSeal(id: SealId): void {
    if (!this.player.alive || this.player.stunTimer > 0) return;
    if (this.player.sealQueue.length >= 4) {
      this.player.sealQueue = [];
    }
    this.player.sealQueue.push(id);
    this.stats.sealsWoven += 1;
    this.audio.playSeal(id);
    triggerSealPoseVisual(this.playerVis, SEALS[id].color);
    this.vfx.spawnBurst(
      { x: this.player.pos.x, y: this.player.pos.y + 1.25, z: this.player.pos.z },
      SEALS[id].color,
      5,
      3.5,
      0.7,
      1.5
    );
  }

  private tryCastQueuedSeal(): boolean {
    if (!this.player.alive || this.player.stunTimer > 0) return false;
    const tech = findExactTechnique(this.player.sealQueue);
    if (!tech) {
      if (this.player.sealQueue.length > 0) {
        this.audio.play('cancel');
        this.ui.showCallout('Secuencia inválida — Consulta la Guía [H]', '#fca5a5');
        this.player.sealQueue = [];
      }
      return false;
    }
    return this.castLocalTechnique(tech);
  }

  public castLocalTechnique(tech: TechniqueDef): boolean {
    if (this.player.spirit < tech.spiritCost) {
      this.audio.play('cancel');
      this.ui.showCallout('Espíritu insuficiente', '#7dd3fc');
      return false;
    }

    this.player.spirit -= tech.spiritCost;
    this.player.sealQueue = [];
    this.stats.techniquesCast += 1;

    // Aim direction from camera forward (with mild vertical assist toward rival when close to crosshair)
    const dir = new THREE.Vector3(
      Math.sin(this.camYaw) * Math.cos(this.camPitch * 0.65),
      -Math.sin(this.camPitch * 0.55) + 0.04,
      Math.cos(this.camYaw) * Math.cos(this.camPitch * 0.65)
    ).normalize();

    this.player.yaw = Math.atan2(dir.x, dir.z);

    const origin: Vec3 = {
      x: this.player.pos.x + dir.x * 1.1,
      y: this.player.pos.y + 1.32,
      z: this.player.pos.z + dir.z * 1.1,
    };

    const targetPos: Vec3 = {
      x: this.rival.pos.x,
      y: this.rival.pos.y,
      z: this.rival.pos.z,
    };

    this.executeTechnique(this.player, tech, origin, { x: dir.x, y: dir.y, z: dir.z }, targetPos, true);

    if (this.roomSession?.connected) {
      this.roomSession.send({
        type: 'cast',
        payload: {
          techniqueId: tech.id,
          origin,
          dir: { x: dir.x, y: dir.y, z: dir.z },
          targetPos,
        },
      });
    }
    return true;
  }

  private executeTechnique(
    caster: FighterState,
    tech: TechniqueDef,
    origin: Vec3,
    dir: Vec3,
    targetPos: Vec3,
    isLocalCaster: boolean
  ): void {
    caster.castAnimTimer = 0.42;
    caster.castElement = tech.element;
    this.audio.playCast(tech.element, tech.tier === 'definitiva');
    if (isLocalCaster || tech.tier === 'definitiva') {
      this.ui.showCallout(
        `${tech.tier === 'definitiva' ? '★ ' : ''}${tech.name.toUpperCase()}`,
        ELEMENT_COLORS[tech.element]
      );
    }
    if (tech.tier === 'definitiva') {
      this.addCameraShake(0.35, 0.35);
    }

    const opponent = caster.isLocal ? this.rival : this.player;

    switch (tech.id) {
      case 'bola_ignea':
        this.vfx.spawnProjectile(caster.id, tech.id, 'fuego', origin, dir, 26, 0.52, tech.damage, 9, false);
        break;
      case 'onda_cortante':
        this.vfx.spawnProjectile(caster.id, tech.id, 'agua', origin, dir, 21, 0.95, tech.damage, 15, false);
        break;
      case 'muro_petreo': {
        const wallPos: Vec3 = {
          x: caster.pos.x + Math.sin(caster.yaw) * 2.5,
          y: 0,
          z: caster.pos.z + Math.cos(caster.yaw) * 2.5,
        };
        this.vfx.spawnStoneWall(caster.id, wallPos, caster.yaw, this.arena.stoneMaterial);
        caster.shieldTimer = 2.4;
        break;
      }
      case 'rafaga_veloz': {
        // Evasive air dash + radial pushback shockwave
        caster.dashTimer = 0.28;
        caster.dashDir = { x: dir.x, y: 0, z: dir.z };
        this.vfx.spawnAreaEffect(caster.id, tech.id, 'aire', caster.pos, 4.6, tech.damage, 0.55);
        const dist = Math.hypot(opponent.pos.x - caster.pos.x, opponent.pos.z - caster.pos.z);
        if (dist <= 4.8 && isLocalCaster) {
          const nx = (opponent.pos.x - caster.pos.x) / (dist || 1);
          const nz = (opponent.pos.z - caster.pos.z) / (dist || 1);
          this.inflictDamageOnTarget(opponent, tech.damage, { x: nx * 16, y: 5, z: nz * 16 }, 0);
        }
        break;
      }
      case 'tormenta_fuego': {
        // Place fiery storm pillar at aimed point / rival vicinity
        const distToRival = Math.hypot(targetPos.x - caster.pos.x, targetPos.z - caster.pos.z);
        const castDist = Math.min(18, Math.max(5, distToRival));
        const stormPos: Vec3 =
          distToRival < 20
            ? { x: targetPos.x, y: 0, z: targetPos.z }
            : { x: caster.pos.x + dir.x * castDist, y: 0, z: caster.pos.z + dir.z * castDist };
        this.vfx.spawnAreaEffect(caster.id, tech.id, 'fuego', stormPos, 4.4, tech.damage, 1.5);
        break;
      }
      case 'prision_acuatica': {
        const trapPos: Vec3 = { x: targetPos.x, y: 0, z: targetPos.z };
        this.vfx.spawnAreaEffect(caster.id, tech.id, 'agua', trapPos, 4.0, tech.damage, 1.6);
        break;
      }
      case 'terremoto_ruinas': {
        this.vfx.spawnAreaEffect(caster.id, tech.id, 'tierra', caster.pos, 7.2, tech.damage, 1.35);
        break;
      }
      case 'tifon_cortante': {
        this.vfx.spawnProjectile(caster.id, tech.id, 'aire', origin, { x: dir.x, y: 0, z: dir.z }, 19, 1.45, tech.damage, 20, true);
        break;
      }
    }
  }

  private triggerDash(f: FighterState): void {
    if (!f.alive || f.dashCooldown > 0 || f.stunTimer > 0) return;
    const moveDir = this.getLocalMoveVector();
    let dx = moveDir.x;
    let dz = moveDir.z;
    if (Math.hypot(dx, dz) < 0.1) {
      dx = Math.sin(this.camYaw);
      dz = Math.cos(this.camYaw);
    }
    const len = Math.hypot(dx, dz) || 1;
    f.dashDir = { x: dx / len, y: 0, z: dz / len };
    f.dashTimer = DASH_DURATION;
    f.dashCooldown = DASH_COOLDOWN;
    this.audio.play('dash');
    this.vfx.spawnBurst({ x: f.pos.x, y: f.pos.y + 0.9, z: f.pos.z }, '#a5f3fc', 10, 5.5, 0.9, 2);
  }

  private getStandardGamepad(): Gamepad | null {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    for (let i = 0; i < pads.length; i++) {
      const pad = pads[i];
      if (pad && pad.connected && pad.mapping === 'standard') {
        return pad;
      }
    }
    return null;
  }

  private getGamepadArmedState(padIndex: number): { left: boolean; right: boolean } {
    let state = this.gamepadStickArmed.get(padIndex);
    if (!state) {
      state = { left: false, right: false };
      this.gamepadStickArmed.set(padIndex, state);
    }
    return state;
  }

  private updateGamepadCamera(dt: number): void {
    const pad = this.getStandardGamepad();
    if (!pad || pad.axes.length < 4) return;
    const rawRx = pad.axes[2] ?? 0;
    const rawRy = pad.axes[3] ?? 0;
    if (!Number.isFinite(rawRx) || !Number.isFinite(rawRy)) return;

    const mag = Math.hypot(rawRx, rawRy);
    const armed = this.getGamepadArmedState(pad.index);
    // Require the right stick to be seen centered at least once so stuck/non-centered axes never spin the camera
    if (!armed.right) {
      if (mag < 0.2) armed.right = true;
      return;
    }

    const deadzone = 0.25;
    if (mag <= deadzone) return;
    const scale = (mag - deadzone) / (1 - deadzone);
    const rx = (rawRx / mag) * scale;
    const ry = (rawRy / mag) * scale;
    this.camYaw -= rx * 2.2 * dt;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + ry * 1.5 * dt, -0.22, 0.72);
  }

  private getLocalMoveVector(): Vec3 {
    let fwd = 0;
    let right = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;

    // Hardware gamepad support (standard mapping + neutral arming to prevent phantom drift)
    const pad = this.getStandardGamepad();
    if (pad && pad.axes.length >= 2) {
      const rawLx = pad.axes[0] ?? 0;
      const rawLy = pad.axes[1] ?? 0;
      if (Number.isFinite(rawLx) && Number.isFinite(rawLy)) {
        const mag = Math.hypot(rawLx, rawLy);
        const armed = this.getGamepadArmedState(pad.index);
        if (!armed.left) {
          if (mag < 0.2) armed.left = true;
        } else if (mag > 0.25) {
          const scale = (mag - 0.25) / 0.75;
          right += (rawLx / mag) * scale;
          fwd -= (rawLy / mag) * scale;
        }
      }
    }

    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    // Forward is (+sinY, +cosY), Right is (-cosY, +sinY)
    const mx = sinY * fwd - cosY * right;
    const mz = cosY * fwd + sinY * right;
    const len = Math.hypot(mx, mz);
    if (len > 1) return { x: mx / len, y: 0, z: mz / len };
    return { x: mx, y: 0, z: mz };
  }

  private getAllObstacles(): ObstacleBox[] {
    const list: ObstacleBox[] = [...this.arena.obstacles];
    for (const b of this.vfx.barriers) {
      list.push(b.obstacle);
    }
    return list;
  }

  private stepFighterPhysics(f: FighterState, moveX: number, moveZ: number, dt: number): void {
    // Passive Espíritu regeneration
    f.spirit = Math.min(f.maxSpirit, f.spirit + SPIRIT_REGEN_PER_SEC * dt);

    // Cooldowns & timers
    if (f.dashTimer > 0) f.dashTimer = Math.max(0, f.dashTimer - dt);
    if (f.dashCooldown > 0) f.dashCooldown = Math.max(0, f.dashCooldown - dt);
    if (f.shieldTimer > 0) f.shieldTimer = Math.max(0, f.shieldTimer - dt);
    if (f.slowTimer > 0) f.slowTimer = Math.max(0, f.slowTimer - dt);
    if (f.stunTimer > 0) f.stunTimer = Math.max(0, f.stunTimer - dt);
    if (f.castAnimTimer > 0) f.castAnimTimer = Math.max(0, f.castAnimTimer - dt);
    if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);

    const speedMult = f.slowTimer > 0 ? 0.42 : 1.0;

    if (f.dashTimer > 0) {
      f.vel.x = f.dashDir.x * DASH_SPEED;
      f.vel.z = f.dashDir.z * DASH_SPEED;
    } else if (f.stunTimer <= 0 && f.alive) {
      const targetVx = moveX * MOVE_SPEED * speedMult;
      const targetVz = moveZ * MOVE_SPEED * speedMult;
      const blend = f.grounded ? Math.min(1, dt * 14) : Math.min(1, dt * 4.5);
      f.vel.x += (targetVx - f.vel.x) * blend;
      f.vel.z += (targetVz - f.vel.z) * blend;

      if (f.isLocal && Math.hypot(moveX, moveZ) > 0.15 && f.castAnimTimer <= 0) {
        const desiredYaw = Math.atan2(moveX, moveZ);
        let diff = desiredYaw - f.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        f.yaw += diff * Math.min(1, dt * 12);
      }
    } else {
      f.vel.x *= Math.max(0, 1 - dt * 6);
      f.vel.z *= Math.max(0, 1 - dt * 6);
    }

    // Gravity
    f.vel.y -= GRAVITY * dt;

    // Integrate position
    f.pos.x += f.vel.x * dt;
    f.pos.y += f.vel.y * dt;
    f.pos.z += f.vel.z * dt;

    if (f.pos.y <= 0) {
      f.pos.y = 0;
      f.vel.y = 0;
      f.grounded = true;
    }

    // Resolve horizontal collision against ruin walls, pillars, and temporary stone barriers
    const obstacles = this.getAllObstacles();
    for (const ob of obstacles) {
      if (f.pos.y > ob.maxY) continue;
      const closestX = THREE.MathUtils.clamp(f.pos.x, ob.minX, ob.maxX);
      const closestZ = THREE.MathUtils.clamp(f.pos.z, ob.minZ, ob.maxZ);
      const dx = f.pos.x - closestX;
      const dz = f.pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
        const dist = Math.sqrt(distSq) || 0.0001;
        const push = PLAYER_RADIUS - dist;
        f.pos.x += (dx / dist) * push;
        f.pos.z += (dz / dist) * push;
      }
    }

    // Keep inside circular stone courtyard
    const r = Math.hypot(f.pos.x, f.pos.z);
    const maxR = this.arena.radius - 1.2;
    if (r > maxR) {
      f.pos.x = (f.pos.x / r) * maxR;
      f.pos.z = (f.pos.z / r) * maxR;
    }
  }

  private inflictDamageOnTarget(target: FighterState, rawDamage: number, knockback: Vec3, slowDuration: number): void {
    if (this.mode !== 'ai' && !target.isLocal && this.roomSession?.connected) {
      this.roomSession.send({
        type: 'hit',
        payload: { amount: rawDamage, knockback, slow: slowDuration },
      });
    }
    this.applyDamage(target, rawDamage, knockback, slowDuration, true);
  }

  private applyDamage(
    target: FighterState,
    rawDamage: number,
    knockback: Vec3,
    slowDuration: number,
    trackLocalStat: boolean
  ): void {
    if (!target.alive) return;
    // Dash grants brief evasion i-frames against basic hits
    if (target.dashTimer > 0.08 && rawDamage < 30) {
      this.vfx.spawnBurst({ x: target.pos.x, y: target.pos.y + 1.1, z: target.pos.z }, '#a5f3fc', 8, 5, 0.8, 2);
      return;
    }

    let dmg = rawDamage;
    if (target.shieldTimer > 0) {
      dmg = Math.round(rawDamage * 0.35);
      this.audio.play('shield');
    } else {
      this.audio.play('hit');
    }

    target.hp = Math.max(0, target.hp - dmg);
    target.hitFlash = 0.22;
    target.vel.x += knockback.x;
    target.vel.y += Math.max(knockback.y, 2.5);
    target.vel.z += knockback.z;
    if (slowDuration > 0) {
      target.slowTimer = Math.max(target.slowTimer, slowDuration);
    }

    if (trackLocalStat && !target.isLocal) {
      this.stats.damageDealt += dmg;
    }
    if (target.isLocal) {
      this.addCameraShake(0.24, 0.22);
    }

    this.vfx.spawnBurst({ x: target.pos.x, y: target.pos.y + 1.2, z: target.pos.z }, '#fb923c', 12, 6.5, 1.0, 8);

    if (target.hp <= 0) {
      target.alive = false;
      this.finishMatch(!target.isLocal);
    }
  }

  private finishMatch(playerWon: boolean): void {
    if (this.screen === 'gameover') return;
    if (playerWon) {
      this.stats.wins += 1;
      this.audio.play('victory');
    } else {
      this.stats.rivalWins += 1;
      this.audio.play('defeat');
    }
    saveProfile({
      wins: this.stats.wins,
      matches: this.stats.wins + this.stats.rivalWins,
      playerName: this.playerName || undefined,
    }).catch(() => {});
    this.exitPointerLock();
    this.ui.showGameOver(playerWon, this.stats, Boolean(this.roomSession));
    this.screen = 'gameover';
    this.syncWindowState();
  }

  private addCameraShake(duration: number, intensity: number): void {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private stepSimulation(dt: number): void {
    // Animate perimeter brazier flames
    const nowSec = performance.now() * 0.004;
    for (let i = 0; i < this.arena.brazierFlames.length; i++) {
      const f = this.arena.brazierFlames[i];
      const s = 0.85 + Math.sin(nowSec * 2.1 + i * 1.4) * 0.22;
      f.scale.set(s, s * 1.35, s);
      f.rotation.y += dt * 2.5;
    }

    if (this.screen !== 'playing' || this.paused) {
      this.titleOrbitAngle += dt * 0.16;
      return;
    }

    this.roundTime = Math.max(0, this.roundTime - dt);
    if (this.roundTime <= 0) {
      this.finishMatch(this.player.hp >= this.rival.hp);
      return;
    }

    // Step Rapier world (keeps static arena world active)
    this.rapierWorld.step();

    // 1. Local player camera & movement
    this.updateGamepadCamera(dt);
    const move = this.getLocalMoveVector();
    this.stepFighterPhysics(this.player, move.x, move.z, dt);

    // 2. Rival update (AI in practice mode, network synced in PVP)
    if (this.mode === 'ai') {
      const aiAct = this.ai.update(this.rival, this.player, dt, (sealNum) => {
        const s = SEALS[sealNum as SealId];
        if (s) triggerSealPoseVisual(this.rivalVis, s.color);
      });
      if (aiAct.dash) {
        const dlen = Math.hypot(aiAct.moveX, aiAct.moveZ) || 1;
        this.rival.dashDir = { x: aiAct.moveX / dlen, y: 0, z: aiAct.moveZ / dlen };
        this.rival.dashTimer = DASH_DURATION;
        this.rival.dashCooldown = DASH_COOLDOWN + 0.4;
      }
      if (aiAct.castTechnique) {
        this.rival.spirit -= aiAct.castTechnique.spiritCost;
        const dx = this.player.pos.x - this.rival.pos.x;
        const dz = this.player.pos.z - this.rival.pos.z;
        const dist = Math.hypot(dx, dz) || 1;
        const dir: Vec3 = { x: dx / dist, y: 0.02, z: dz / dist };
        const origin: Vec3 = {
          x: this.rival.pos.x + dir.x * 1.1,
          y: this.rival.pos.y + 1.3,
          z: this.rival.pos.z + dir.z * 1.1,
        };
        this.executeTechnique(this.rival, aiAct.castTechnique, origin, dir, this.player.pos, false);
      }
      this.stepFighterPhysics(this.rival, aiAct.moveX, aiAct.moveZ, dt);
    } else {
      // Smoothly decay rival timers & broadcast local state at ~25Hz
      if (this.rival.castAnimTimer > 0) this.rival.castAnimTimer = Math.max(0, this.rival.castAnimTimer - dt);
      if (this.rival.hitFlash > 0) this.rival.hitFlash = Math.max(0, this.rival.hitFlash - dt);
      this.netSyncAccum += dt;
      if (this.netSyncAccum >= 0.04 && this.roomSession?.connected) {
        this.netSyncAccum = 0;
        this.roomSession.send({
          type: 'state',
          payload: {
            pos: this.player.pos,
            vel: this.player.vel,
            yaw: this.player.yaw,
            hp: this.player.hp,
            spirit: this.player.spirit,
            seals: this.player.sealQueue,
            shieldTimer: this.player.shieldTimer,
            slowTimer: this.player.slowTimer,
            dashTimer: this.player.dashTimer,
          },
        });
      }
    }

    // 3. Step projectiles & collision against cover obstacles and fighters
    const obstacles = this.getAllObstacles();
    for (let i = this.vfx.projectiles.length - 1; i >= 0; i--) {
      const p = this.vfx.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.y += dt * (p.isUltimate ? 14 : 6);

      if (Math.random() < 0.45) {
        this.vfx.spawnBurst(
          { x: p.pos.x, y: p.pos.y, z: p.pos.z },
          ELEMENT_COLORS[p.element],
          1,
          2.2,
          0.65,
          0.8
        );
      }

      let hit = p.life <= 0 || p.pos.y < 0.1 || Math.hypot(p.pos.x, p.pos.z) > this.arena.radius + 2;

      // Obstacle cover blocking (Tifón Cortante passes over low cover, basic projectiles stop on cover!)
      if (!hit && !p.isUltimate) {
        for (const ob of obstacles) {
          if (
            p.pos.x + p.radius > ob.minX &&
            p.pos.x - p.radius < ob.maxX &&
            p.pos.y + p.radius > ob.minY &&
            p.pos.y - p.radius < ob.maxY &&
            p.pos.z + p.radius > ob.minZ &&
            p.pos.z - p.radius < ob.maxZ
          ) {
            hit = true;
            this.audio.play('shield');
            break;
          }
        }
      }

      // Fighter collision
      if (!hit) {
        const target = p.ownerId === this.player.id ? this.rival : this.player;
        const dx = p.pos.x - target.pos.x;
        const dy = p.pos.y - (target.pos.y + 1.05);
        const dz = p.pos.z - target.pos.z;
        const hitDist = p.radius + 0.72;
        if (dx * dx + dy * dy + dz * dz <= hitDist * hitDist) {
          hit = true;
          const vlen = Math.hypot(p.vel.x, p.vel.z) || 1;
          const kb: Vec3 = {
            x: (p.vel.x / vlen) * p.knockback,
            y: p.isUltimate ? 7.5 : 3.5,
            z: (p.vel.z / vlen) * p.knockback,
          };
          if (p.ownerId === this.player.id || this.mode === 'ai') {
            this.inflictDamageOnTarget(target, p.damage, kb, 0);
          }
        }
      }

      if (hit) {
        this.vfx.spawnBurst({ x: p.pos.x, y: p.pos.y, z: p.pos.z }, ELEMENT_COLORS[p.element], 14, 7.5, 1.1, 6);
        this.scene.remove(p.mesh);
        this.vfx.projectiles.splice(i, 1);
      }
    }

    // 4. Step area effects (Tormenta de Fuego, Prisión Acuática, Terremoto de Ruinas)
    for (const a of this.vfx.areas) {
      if (!a.appliedHit && a.life < a.maxLife - 0.18 && a.techniqueId !== 'rafaga_veloz') {
        a.appliedHit = true;
        const target = a.ownerId === this.player.id ? this.rival : this.player;
        const dist = Math.hypot(target.pos.x - a.pos.x, target.pos.z - a.pos.z);
        if (dist <= a.radius + 0.6) {
          const nx = (target.pos.x - a.pos.x) / (dist || 1);
          const nz = (target.pos.z - a.pos.z) / (dist || 1);
          const slow = a.techniqueId === 'prision_acuatica' ? 2.4 : 0;
          const kb: Vec3 = { x: nx * 13, y: a.techniqueId === 'terremoto_ruinas' ? 8.5 : 4.5, z: nz * 13 };
          if (a.ownerId === this.player.id || this.mode === 'ai') {
            this.inflictDamageOnTarget(target, a.damage, kb, slow);
          }
        }
      }
    }

    this.vfx.update(dt);
    this.syncWindowState();
  }

  private updateCamera(dt: number): void {
    if (this.screen === 'title' || this.screen === 'lobby' || this.screen === 'gameover') {
      const r = 21.5;
      this.camera.position.set(
        Math.sin(this.titleOrbitAngle) * r,
        9.2,
        Math.cos(this.titleOrbitAngle) * r
      );
      this.camera.lookAt(0, 1.8, 0);
      return;
    }

    // Third-person over-the-shoulder agile camera
    const camDist = 6.2;
    const shoulderOffset = 0.72;
    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    const rightX = -cosY;
    const rightZ = sinY;

    const desiredPos = new THREE.Vector3(
      this.player.pos.x - sinY * camDist * Math.cos(this.camPitch) + rightX * shoulderOffset,
      this.player.pos.y + 2.35 + Math.sin(this.camPitch) * camDist,
      this.player.pos.z - cosY * camDist * Math.cos(this.camPitch) + rightZ * shoulderOffset
    );
    desiredPos.y = Math.max(1.0, desiredPos.y);

    const desiredLook = new THREE.Vector3(
      this.player.pos.x + sinY * 14,
      this.player.pos.y + 1.55 - Math.sin(this.camPitch) * 6.5,
      this.player.pos.z + cosY * 14
    );

    this.camPosSmooth.lerp(desiredPos, Math.min(1, dt * 14));
    this.camLookSmooth.lerp(desiredLook, Math.min(1, dt * 16));

    this.camera.position.copy(this.camPosSmooth);
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const s = this.shakeIntensity * (this.shakeTime / 0.35);
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
    }
    this.camera.lookAt(this.camLookSmooth);
  }

  private isCrosshairOnRival(): boolean {
    const toRival = new THREE.Vector3(
      this.rival.pos.x - this.camera.position.x,
      this.rival.pos.y + 1.1 - this.camera.position.y,
      this.rival.pos.z - this.camera.position.z
    ).normalize();
    const camFwd = new THREE.Vector3();
    this.camera.getWorldDirection(camFwd);
    return camFwd.dot(toRival) > 0.965;
  }

  private animate = (time: number): void => {
    requestAnimationFrame(this.animate);
    this.timer.update(time);
    const dt = Math.min(this.timer.getDelta(), 0.05);

    this.accumulator += dt;
    while (this.accumulator >= FIXED_DT) {
      this.stepSimulation(FIXED_DT);
      this.accumulator -= FIXED_DT;
    }

    updateFighterVisual(this.playerVis, this.player, this.camera, dt);
    updateFighterVisual(this.rivalVis, this.rival, this.camera, dt);
    this.updateCamera(dt);

    if (this.screen === 'playing') {
      this.ui.updateHud(
        this.player,
        this.rival,
        this.mode,
        this.roomSession?.roomCode ?? null,
        this.roundTime,
        this.stats,
        this.pointerLocked,
        this.isCrosshairOnRival()
      );
    }

    this.renderer.render(this.scene, this.camera);
  };

  private syncWindowState(): void {
    if (!window.game) return;
    window.game.state = {
      screen: this.screen,
      mode: this.mode,
      score: Math.round(this.stats.damageDealt),
      lives: this.player.alive ? 1 : 0,
      roomCode: this.roomSession?.roomCode ?? null,
      playerName: this.getDisplayName(),
      lobby: this.getLobbySnapshot(),
      player: {
        x: Number(this.player.pos.x.toFixed(2)),
        y: Number(this.player.pos.y.toFixed(2)),
        z: Number(this.player.pos.z.toFixed(2)),
        hp: Math.round(this.player.hp),
        spirit: Math.round(this.player.spirit),
        seals: [...this.player.sealQueue],
      },
      rival: {
        x: Number(this.rival.pos.x.toFixed(2)),
        y: Number(this.rival.pos.y.toFixed(2)),
        z: Number(this.rival.pos.z.toFixed(2)),
        hp: Math.round(this.rival.hp),
      },
      stats: { ...this.stats },
    };
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: this.screen,
        mode: this.mode,
        score: 0,
        lives: 1,
        roomCode: null,
        playerName: this.getDisplayName(),
        lobby: null,
        player: { x: 0, y: 0, z: 13.5, hp: 100, spirit: 100, seals: [] },
        rival: { x: 0, y: 0, z: -13.5, hp: 100 },
        stats: { ...this.stats },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds / FIXED_DT));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(FIXED_DT);
        }
        updateFighterVisual(this.playerVis, this.player, this.camera, FIXED_DT);
        updateFighterVisual(this.rivalVis, this.rival, this.camera, FIXED_DT);
        this.updateCamera(FIXED_DT);
        this.syncWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startAiMatch: () => this.startAiMatch(),
      createPrivateRoom: () => this.createPrivateRoom(),
      joinPrivateRoom: (code: string) => this.joinPrivateRoom(code),
      castTechniqueById: (id: string) => {
        const tech = TECHNIQUES.find((t) => t.id === id);
        if (!tech) return false;
        return this.castLocalTechnique(tech);
      },
    };
  }
}

const game = new SombraSellosGame();
game.init().catch((err) => {
  console.error('Error iniciando Sombra y Sellos:', err);
});

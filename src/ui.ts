import { FighterState, GameMode, GameScreen, LobbySnapshot, MatchStats, SealId } from './types';
import {
  ELEMENT_COLORS,
  ELEMENT_LABELS,
  findExactTechnique,
  findPrefixTechniques,
  formatSealCombo,
  SEAL_LIST,
  SEALS,
  TECHNIQUES,
} from './seals';

export interface UiHandlers {
  onStartAi: () => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onPlayerNameChange: (name: string) => void;
  onToggleReady: () => void;
  onStartRoomMatch: () => void;
  onReturnToLobby: () => void;
  onLobbyBack: () => void;
  onCopyCode: () => void;
  onToggleMute: () => boolean;
  onExitToMenu: () => void;
  onRematch: () => void;
  onSealClick: (id: SealId) => void;
}

export class GameUi {
  private titleOverlay = document.getElementById('title-overlay')!;
  private lobbyOverlay = document.getElementById('lobby-overlay')!;
  private hudLayer = document.getElementById('hud-layer')!;
  private guideModal = document.getElementById('guide-modal')!;
  private gameoverOverlay = document.getElementById('gameover-overlay')!;
  private crosshair = document.getElementById('crosshair')!;

  private playerNameInput = document.getElementById('input-player-name') as HTMLInputElement;
  private lobbyNameInput = document.getElementById('input-lobby-name') as HTMLInputElement;
  private roomCodeInput = document.getElementById('input-room-code') as HTMLInputElement;
  private titleError = document.getElementById('title-error')!;

  private lobbyTitle = document.getElementById('lobby-title')!;
  private lobbyRoleBadge = document.getElementById('lobby-role-badge')!;
  private lobbyCodeText = document.getElementById('lobby-code-text')!;
  private lobbyReadyCount = document.getElementById('lobby-ready-count')!;
  private lobbyMemberList = document.getElementById('lobby-member-list')!;
  private lobbyStatus = document.getElementById('lobby-status')!;
  private btnCopyCode = document.getElementById('btn-copy-code')!;
  private btnLobbyReady = document.getElementById('btn-lobby-ready') as HTMLButtonElement;
  private btnLobbyStart = document.getElementById('btn-lobby-start') as HTMLButtonElement;

  private playerNameEl = document.getElementById('hud-player-name')!;
  private hpText = document.getElementById('hud-hp-text')!;
  private hpBar = document.getElementById('hud-hp-bar')!;
  private spiritText = document.getElementById('hud-spirit-text')!;
  private spiritBar = document.getElementById('hud-spirit-bar')!;
  private dashStatus = document.getElementById('hud-dash-status')!;
  private camHint = document.getElementById('hud-cam-hint')!;

  private modeLabel = document.getElementById('hud-mode-label')!;
  private scorePlayer = document.getElementById('hud-score-player')!;
  private scoreRival = document.getElementById('hud-score-rival')!;
  private timerEl = document.getElementById('hud-timer')!;
  private calloutBanner = document.getElementById('callout-banner')!;

  private rivalName = document.getElementById('hud-rival-name')!;
  private rivalHpText = document.getElementById('hud-rival-hp-text')!;
  private rivalHpBar = document.getElementById('hud-rival-hp-bar')!;
  private rivalStatus = document.getElementById('hud-rival-status')!;

  private sealSlots = Array.from(document.querySelectorAll<HTMLElement>('.seal-slot'));
  private sealPreviewName = document.getElementById('seal-preview-name')!;
  private sealPreviewHint = document.getElementById('seal-preview-hint')!;
  private sealKeysRow = document.getElementById('seal-keys-row')!;

  private btnMute = document.getElementById('btn-toggle-mute')!;
  private gameoverTitle = document.getElementById('gameover-title')!;
  private gameoverSubtitle = document.getElementById('gameover-subtitle')!;
  private gameoverStats = document.getElementById('gameover-stats')!;
  private btnGameoverLobby = document.getElementById('btn-gameover-lobby')!;

  private guideOpen = false;
  private calloutTimeout: number | null = null;

  constructor(handlers: UiHandlers) {
    document.getElementById('btn-play-ai')!.addEventListener('click', () => handlers.onStartAi());
    document.getElementById('btn-create-room')!.addEventListener('click', () => handlers.onCreateRoom());
    document.getElementById('btn-join-room')!.addEventListener('click', () => {
      const code = this.roomCodeInput.value.trim().toUpperCase();
      if (code.length < 4) {
        this.titleError.textContent = 'Introduce un código de sala válido (4–6 caracteres).';
        return;
      }
      this.titleError.textContent = '';
      handlers.onJoinRoom(code);
    });
    this.roomCodeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        document.getElementById('btn-join-room')!.click();
      }
    });

    this.playerNameInput.addEventListener('input', () => {
      const val = this.playerNameInput.value;
      if (this.lobbyNameInput.value !== val) {
        this.lobbyNameInput.value = val;
      }
      handlers.onPlayerNameChange(val);
    });
    this.lobbyNameInput.addEventListener('input', () => {
      const val = this.lobbyNameInput.value;
      if (this.playerNameInput.value !== val) {
        this.playerNameInput.value = val;
      }
      handlers.onPlayerNameChange(val);
    });

    document.getElementById('btn-lobby-back')!.addEventListener('click', () => handlers.onLobbyBack());
    this.btnCopyCode.addEventListener('click', () => handlers.onCopyCode());
    this.btnLobbyReady.addEventListener('click', () => handlers.onToggleReady());
    this.btnLobbyStart.addEventListener('click', () => handlers.onStartRoomMatch());

    document.getElementById('btn-toggle-guide')!.addEventListener('click', () => this.toggleGuide());
    document.getElementById('btn-close-guide')!.addEventListener('click', () => this.setGuideOpen(false));
    this.btnMute.addEventListener('click', () => {
      const muted = handlers.onToggleMute();
      this.btnMute.textContent = muted ? 'Audio: No' : 'Audio: Sí';
    });
    document.getElementById('btn-exit-menu')!.addEventListener('click', () => handlers.onExitToMenu());
    document.getElementById('btn-rematch')!.addEventListener('click', () => handlers.onRematch());
    this.btnGameoverLobby.addEventListener('click', () => handlers.onReturnToLobby());
    document.getElementById('btn-gameover-menu')!.addEventListener('click', () => handlers.onExitToMenu());

    this.populateSealButtons(handlers.onSealClick);
    this.populateGuideModal();
  }

  public setPlayerNameInputs(name: string): void {
    if (document.activeElement !== this.playerNameInput) {
      this.playerNameInput.value = name;
    }
    if (document.activeElement !== this.lobbyNameInput) {
      this.lobbyNameInput.value = name;
    }
  }

  private populateSealButtons(onClick: (id: SealId) => void): void {
    this.sealKeysRow.innerHTML = '';
    for (const s of SEAL_LIST) {
      const el = document.createElement('button');
      el.className = 'seal-key-badge';
      el.type = 'button';
      el.innerHTML = `<span class="key-cap">${s.id}</span><span class="seal-glyph" style="color:${s.color}">${s.glyph}</span><span>${s.name}</span>`;
      el.addEventListener('click', () => onClick(s.id));
      this.sealKeysRow.appendChild(el);
    }
  }

  private populateGuideModal(): void {
    const basics = document.getElementById('guide-basics')!;
    const ults = document.getElementById('guide-ultimates')!;
    basics.innerHTML = '';
    ults.innerHTML = '';

    for (const t of TECHNIQUES) {
      const card = document.createElement('div');
      card.className = 'tech-row';
      card.style.borderLeftColor = ELEMENT_COLORS[t.element];
      card.innerHTML = `
        <div class="tech-row-top">
          <span class="tech-name">${t.name} <span style="font-size:12px; color:${ELEMENT_COLORS[t.element]}">(${ELEMENT_LABELS[t.element]})</span></span>
          <span class="tech-cost">${t.spiritCost} ESP</span>
        </div>
        <div class="tech-combo">${formatSealCombo(t.seals)}</div>
        <div class="tech-desc">${t.description}</div>
      `;
      if (t.tier === 'basica') {
        basics.appendChild(card);
      } else {
        ults.appendChild(card);
      }
    }
  }

  public setScreen(screen: GameScreen): void {
    this.titleOverlay.style.display = screen === 'title' ? 'flex' : 'none';
    this.lobbyOverlay.style.display = screen === 'lobby' ? 'flex' : 'none';
    this.hudLayer.style.display = screen === 'playing' ? 'flex' : 'none';
    this.gameoverOverlay.style.display = screen === 'gameover' ? 'flex' : 'none';
    this.crosshair.style.display = screen === 'playing' ? 'block' : 'none';
    if (screen !== 'playing') {
      this.setGuideOpen(false);
    }
  }

  public updateLobby(snapshot: LobbySnapshot): void {
    const { roomCode, isHost, localId, members, canStart } = snapshot;

    this.lobbyTitle.textContent = 'Sala Privada PvP';
    this.lobbyRoleBadge.textContent = isHost ? 'ANFITRIÓN' : 'INVITADO';
    this.lobbyRoleBadge.classList.toggle('is-guest', !isHost);
    this.lobbyCodeText.textContent = roomCode;

    const total = members.length;
    const readyCount = members.filter((m) => m.ready).length;
    this.lobbyReadyCount.textContent = `${readyCount}/${total} Listos`;

    // Render full room member list safely with DOM nodes
    this.lobbyMemberList.innerHTML = '';
    for (const member of members) {
      const isLocal = member.id === localId;
      const row = document.createElement('div');
      row.className = 'member-row';
      if (isLocal) row.classList.add('is-local');
      if (member.ready) row.classList.add('is-ready');

      const left = document.createElement('div');
      left.className = 'member-left';

      const dot = document.createElement('span');
      dot.className = 'member-dot';
      left.appendChild(dot);

      const nameEl = document.createElement('span');
      nameEl.className = 'member-name';
      nameEl.textContent = member.name;
      left.appendChild(nameEl);

      if (isLocal) {
        const selfTag = document.createElement('span');
        selfTag.className = 'badge-self';
        selfTag.textContent = '(Tú)';
        left.appendChild(selfTag);
      }

      if (member.role === 'host') {
        const hostBadge = document.createElement('span');
        hostBadge.className = 'badge-host';
        hostBadge.textContent = '★ Anfitrión';
        left.appendChild(hostBadge);
      }

      const statusPill = document.createElement('span');
      statusPill.className = `status-pill ${member.ready ? 'ready' : 'waiting'}`;
      statusPill.textContent = member.ready ? '✓ Listo' : 'Esperando';

      row.appendChild(left);
      row.appendChild(statusPill);
      this.lobbyMemberList.appendChild(row);
    }

    // Update local ready button
    const localMember = members.find((m) => m.id === localId);
    const localReady = Boolean(localMember?.ready);
    this.btnLobbyReady.classList.toggle('is-ready', localReady);
    this.btnLobbyReady.textContent = localReady ? '✓ Listo' : 'Marcar Listo';

    // Update Host Start button
    this.btnLobbyStart.style.display = isHost ? 'inline-block' : 'none';
    this.btnLobbyStart.disabled = !canStart;

    // Contextual Spanish status message
    const allReady = total >= 2 && readyCount === total;
    this.lobbyStatus.classList.toggle('all-ready', allReady);
    if (total < 2) {
      this.lobbyStatus.textContent = isHost
        ? 'Comparte el código de sala con tus amigos. Se necesitan al menos 2 integrantes para iniciar la partida.'
        : `Conectando a la sala ${roomCode}... Esperando respuesta del anfitrión.`;
    } else if (!allReady) {
      if (isHost) {
        this.lobbyStatus.textContent = `Esperando a que todos marquen «Listo» (${readyCount}/${total}) para habilitar «Iniciar Partida».`;
      } else if (!localReady) {
        this.lobbyStatus.textContent = 'Pulsa «Marcar Listo» cuando estés preparado para comenzar el duelo.';
      } else {
        this.lobbyStatus.textContent = `Estás listo. Esperando a los demás integrantes (${readyCount}/${total})...`;
      }
    } else {
      this.lobbyStatus.textContent = isHost
        ? '¡Todos los integrantes están listos! Pulsa «Iniciar Partida» para comenzar.'
        : '¡Todos están listos! Esperando a que el anfitrión inicie la partida...';
    }
  }

  public setCopyFeedback(): void {
    this.btnCopyCode.textContent = '¡Copiado!';
    window.setTimeout(() => {
      this.btnCopyCode.textContent = 'Copiar Código';
    }, 1500);
  }

  public isGuideOpen(): boolean {
    return this.guideOpen;
  }

  public setGuideOpen(open: boolean): void {
    this.guideOpen = open;
    this.guideModal.style.display = open ? 'flex' : 'none';
  }

  public toggleGuide(): boolean {
    this.setGuideOpen(!this.guideOpen);
    return this.guideOpen;
  }

  public showCallout(text: string, colorHex = '#f8d483'): void {
    this.calloutBanner.textContent = text;
    this.calloutBanner.style.borderColor = colorHex;
    this.calloutBanner.style.color = colorHex;
    this.calloutBanner.classList.add('visible');
    if (this.calloutTimeout !== null) {
      window.clearTimeout(this.calloutTimeout);
    }
    this.calloutTimeout = window.setTimeout(() => {
      this.calloutBanner.classList.remove('visible');
    }, 1850);
  }

  public updateHud(
    player: FighterState,
    rival: FighterState,
    mode: GameMode,
    roomCode: string | null,
    roundTime: number,
    stats: MatchStats,
    pointerLocked: boolean,
    aimedAtRival: boolean
  ): void {
    this.playerNameEl.textContent = `${player.name} (Tú)`;
    this.hpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
    this.hpBar.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;

    this.spiritText.textContent = `${Math.floor(player.spirit)} / ${player.maxSpirit}`;
    this.spiritBar.style.width = `${Math.max(0, (player.spirit / player.maxSpirit) * 100)}%`;

    this.dashStatus.textContent =
      player.dashCooldown <= 0
        ? 'Evasión [Shift]: Lista'
        : `Evasión: ${player.dashCooldown.toFixed(1)}s`;
    this.camHint.textContent = pointerLocked ? 'Esc: soltar cámara' : 'Clic: girar cámara';

    this.modeLabel.textContent = mode === 'ai' ? 'PRÁCTICA' : `SALA ${roomCode ?? ''}`;
    this.scorePlayer.textContent = String(stats.wins);
    this.scoreRival.textContent = String(stats.rivalWins);

    const mins = Math.floor(Math.max(0, roundTime) / 60);
    const secs = Math.floor(Math.max(0, roundTime) % 60);
    this.timerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    this.rivalName.textContent = rival.name;
    this.rivalHpText.textContent = `${Math.ceil(rival.hp)} / ${rival.maxHp}`;
    this.rivalHpBar.style.width = `${Math.max(0, (rival.hp / rival.maxHp) * 100)}%`;

    if (rival.slowTimer > 0) {
      this.rivalStatus.textContent = 'Atrapado en Prisión Acuática';
    } else if (rival.shieldTimer > 0) {
      this.rivalStatus.textContent = 'Protegido por Muro Pétreo';
    } else if (rival.sealQueue.length > 0) {
      this.rivalStatus.textContent = `Tejiendo sellos (${rival.sealQueue.length})...`;
    } else {
      this.rivalStatus.textContent = 'En guardia';
    }

    this.crosshair.classList.toggle('locked', aimedAtRival);

    // Update hand seal slots
    for (let i = 0; i < 4; i++) {
      const slot = this.sealSlots[i];
      const sid = player.sealQueue[i];
      if (sid) {
        const def = SEALS[sid];
        slot.textContent = def.glyph;
        slot.style.borderColor = def.color;
        slot.style.color = def.color;
        slot.classList.add('filled');
      } else {
        slot.textContent = '·';
        slot.style.borderColor = 'rgba(212, 175, 106, 0.38)';
        slot.style.color = '#7e7360';
        slot.classList.remove('filled');
      }
    }

    // Live technique match preview
    const exact = findExactTechnique(player.sealQueue);
    const prefixes = findPrefixTechniques(player.sealQueue);

    if (exact) {
      const enough = player.spirit >= exact.spiritCost;
      this.sealPreviewName.textContent = `${exact.name} (${exact.spiritCost} ESP)`;
      this.sealPreviewName.style.color = enough ? exact.color : '#f87171';
      const hasLonger = prefixes.some((p) => p.seals.length > player.sealQueue.length);
      this.sealPreviewHint.textContent = enough
        ? hasLonger
          ? 'Clic Der / E para lanzar · o sigue tejiendo Definitiva'
          : '¡Lista! Pulsa Clic Der o E para lanzar'
        : 'Espíritu insuficiente — espera regeneración';
    } else if (player.sealQueue.length > 0 && prefixes.length > 0) {
      const nextNames = prefixes.map((p) => p.name).slice(0, 2).join(' / ');
      this.sealPreviewName.textContent = `Tejiendo: ${nextNames}`;
      this.sealPreviewName.style.color = '#f8d483';
      this.sealPreviewHint.textContent = 'Continúa la secuencia · Q para cancelar';
    } else if (player.sealQueue.length > 0) {
      this.sealPreviewName.textContent = 'Combinación sin arte conocida';
      this.sealPreviewName.style.color = '#fca5a5';
      this.sealPreviewHint.textContent = 'Pulsa Q para reiniciar los sellos · H ver Códice';
    } else {
      this.sealPreviewName.textContent = 'Teje 2 sellos (Básica) o 4 (Definitiva)';
      this.sealPreviewName.style.color = '#f4ead5';
      this.sealPreviewHint.textContent = 'Ej: 1→3 Bola Ígnea · 5→6 Muro Pétreo · H Guía';
    }
  }

  public showGameOver(playerWon: boolean, stats: MatchStats, inPvpRoom: boolean): void {
    this.gameoverTitle.textContent = playerWon ? '¡VICTORIA!' : 'DERROTA';
    this.gameoverTitle.style.color = playerWon ? '#f8d483' : '#f87171';
    this.gameoverSubtitle.textContent = playerWon
      ? 'Tu dominio de los sellos elementales ha prevalecido en las ruinas.'
      : 'Tu rival te ha superado en este duelo. ¡Prepárate para la revancha!';
    this.gameoverStats.innerHTML = `
      <div>Daño infligido</div><div class="mono" style="text-align:right; color:#fb923c;">${Math.round(stats.damageDealt)}</div>
      <div>Técnicas lanzadas</div><div class="mono" style="text-align:right; color:#38bdf8;">${stats.techniquesCast}</div>
      <div>Sellos tejidos</div><div class="mono" style="text-align:right; color:#f8d483;">${stats.sealsWoven}</div>
      <div>Marcador</div><div class="mono" style="text-align:right;">${stats.wins} — ${stats.rivalWins}</div>
    `;
    this.btnGameoverLobby.style.display = inPvpRoom ? 'inline-block' : 'none';
    this.setScreen('gameover');
  }
}

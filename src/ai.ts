import { FighterState, TechniqueDef } from './types';
import { TECHNIQUES } from './seals';

export interface AiAction {
  moveX: number;
  moveZ: number;
  jump: boolean;
  dash: boolean;
  castTechnique: TechniqueDef | null;
}

export class MartialAiController {
  private strafeDir = 1;
  private strafeTimer = 1.6;
  private castDecisionTimer = 1.4;
  private weavingTech: TechniqueDef | null = null;
  private weaveStepTimer = 0;

  public reset(): void {
    this.strafeDir = 1;
    this.strafeTimer = 1.6;
    this.castDecisionTimer = 1.4;
    this.weavingTech = null;
    this.weaveStepTimer = 0;
  }

  public update(
    ai: FighterState,
    target: FighterState,
    dt: number,
    onWeaveSeal: (seal: number) => void
  ): AiAction {
    const action: AiAction = {
      moveX: 0,
      moveZ: 0,
      jump: false,
      dash: false,
      castTechnique: null,
    };

    if (!ai.alive || !target.alive || ai.stunTimer > 0) return action;

    const dx = target.pos.x - ai.pos.x;
    const dz = target.pos.z - ai.pos.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const nx = dx / dist;
    const nz = dz / dist;

    // Face opponent
    ai.yaw = Math.atan2(dx, dz);

    // Strafe switching
    this.strafeTimer -= dt;
    if (this.strafeTimer <= 0) {
      this.strafeDir = Math.random() > 0.5 ? 1 : -1;
      this.strafeTimer = 1.2 + Math.random() * 1.4;
    }

    // Ideal combat range ~11-15m
    const forwardBias = dist > 15.5 ? 0.85 : dist < 7.5 ? -0.75 : 0.1;
    const perpX = -nz * this.strafeDir;
    const perpZ = nx * this.strafeDir;

    action.moveX = nx * forwardBias + perpX * 0.82;
    action.moveZ = nz * forwardBias + perpZ * 0.82;

    // Occasional agile evasion dash when player is weaving or close
    if (ai.dashCooldown <= 0 && (target.sealQueue.length >= 2 || dist < 6.5) && Math.random() < dt * 0.85) {
      action.dash = true;
    }

    // Hand-seal weaving & casting
    if (this.weavingTech) {
      this.weaveStepTimer -= dt;
      if (this.weaveStepTimer <= 0) {
        const nextIdx = ai.sealQueue.length;
        if (nextIdx < this.weavingTech.seals.length) {
          const nextSeal = this.weavingTech.seals[nextIdx];
          ai.sealQueue.push(nextSeal);
          onWeaveSeal(nextSeal);
          this.weaveStepTimer = 0.28;
        } else {
          if (ai.spirit >= this.weavingTech.spiritCost) {
            action.castTechnique = this.weavingTech;
          }
          ai.sealQueue = [];
          this.weavingTech = null;
          this.castDecisionTimer = 1.5 + Math.random() * 1.2;
        }
      }
    } else {
      this.castDecisionTimer -= dt;
      if (this.castDecisionTimer <= 0 && ai.spirit >= 20) {
        // Choose a fitting technique based on Espíritu and distance
        const affordable = TECHNIQUES.filter((t) => {
          if (ai.spirit < t.spiritCost + 4) return false;
          if (t.tier === 'definitiva' && Math.random() > 0.35) return false;
          if (t.id === 'terremoto_ruinas' && dist > 10) return false;
          if (t.id === 'muro_petreo' && ai.hp > 65 && Math.random() > 0.3) return false;
          return true;
        });
        if (affordable.length > 0) {
          this.weavingTech = affordable[Math.floor(Math.random() * affordable.length)];
          ai.sealQueue = [];
          this.weaveStepTimer = 0.22;
        } else {
          this.castDecisionTimer = 0.8;
        }
      }
    }

    return action;
  }
}
